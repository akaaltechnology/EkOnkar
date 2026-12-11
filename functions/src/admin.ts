/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Admin actions that need server rights. Each one checks that the caller has a
 * document in admins/{uid}. The first admin is added by hand in the Firebase
 * console (see ADMIN.md); after that, an admin with role "owner" can add others.
 */
import { HttpsError, onCall, CallableRequest } from "firebase-functions/v2/https";
import { onDocumentCreated } from "firebase-functions/v2/firestore";
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { getAuth } from "firebase-admin/auth";
import { Status, Tier, ensureFreeRecord, setPlan } from "./plans";

const db = () => getFirestore();

async function requireAdmin(req: CallableRequest, owner = false) {
  const uid = req.auth?.uid;
  if (!uid) throw new HttpsError("unauthenticated", "Sign in first.");
  const doc = await db().collection("admins").doc(uid).get();
  if (!doc.exists || doc.data()?.role === "recorder") throw new HttpsError("permission-denied", "Admins only.");
  if (owner && doc.data()?.role !== "owner") throw new HttpsError("permission-denied", "Owners only.");
  return { uid, email: req.auth?.token.email ?? null };
}

async function log(by: string, action: string, details: Record<string, unknown>) {
  await db().collection("adminLog").add({ by, action, details, at: FieldValue.serverTimestamp() });
}

/** Give, change or remove a plan by hand (gifts, schools, refunds). */
export const adminSetPlan = onCall(async (req) => {
  const me = await requireAdmin(req);
  const { uid, tier, status, note, until } = req.data as {
    uid: string; tier: Tier; status: Status; note?: string; until?: string;
  };
  if (!uid || !["free", "daily_1", "studio_3"].includes(tier)) throw new HttpsError("invalid-argument", "Pick a plan.");
  if (!["active", "trialing", "paused", "cancelled"].includes(status)) throw new HttpsError("invalid-argument", "Pick a status.");
  await setPlan(uid, tier, status, {
    provider: "manual", mode: "live", note: (note || "").slice(0, 200) || null,
    currentPeriodEnd: until ? new Date(until) : null,
  });
  await log(me.uid, "setPlan", { uid, tier, status, note: note ?? null });
  return { ok: true };
});

/** Adds or removes an admin by email. Owners only. */
export const adminSetAdmin = onCall(async (req) => {
  const me = await requireAdmin(req, true);
  const { email, role } = req.data as { email: string; role: "owner" | "editor" | "recorder" | "none" };
  if (!["owner", "editor", "recorder", "none"].includes(role)) throw new HttpsError("invalid-argument", "Pick a role.");
  const user = await getAuth().getUserByEmail(String(email || "").trim()).catch(() => null);
  if (!user) throw new HttpsError("not-found", "No account uses that email. Ask them to sign in to the app once first.");
  if (role === "none") {
    if (user.uid === me.uid) throw new HttpsError("failed-precondition", "You can't remove yourself.");
    await db().collection("admins").doc(user.uid).delete();
  } else {
    await db().collection("admins").doc(user.uid).set({ email: user.email, role, addedBy: me.email, addedAt: FieldValue.serverTimestamp() });
  }
  await log(me.uid, "setAdmin", { email: user.email, role });
  return { ok: true };
});

/** Fills the subscriptions database with every existing account (run once after deploying). */
export const adminSyncUsers = onCall({ timeoutSeconds: 540 }, async (req) => {
  const me = await requireAdmin(req, true);
  let added = 0;
  let pageToken: string | undefined;
  do {
    const page = await getAuth().listUsers(1000, pageToken);
    for (const u of page.users) {
      const ref = db().collection("subscriptions").doc(u.uid);
      if (!(await ref.get()).exists) {
        await ensureFreeRecord(u.uid, u.email ?? null, u.displayName ?? null);
        added++;
      }
    }
    pageToken = page.pageToken;
  } while (pageToken);
  await log(me.uid, "syncUsers", { added });
  return { added };
});

/** New accounts appear in the subscriptions database straight away, on the Free plan. */
export const onUserCreated = onDocumentCreated("users/{uid}", async (event) => {
  const data = event.data?.data() || {};
  await ensureFreeRecord(event.params.uid, (data.email as string) ?? null, (data.displayName as string) ?? null);
});
