/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Admin portal data, read and written in Firestore. Plan changes and team
 * changes go through server functions, which check the caller is an admin.
 */
import {
  addDoc, collection, deleteDoc, doc, getDoc, getDocs, limit, orderBy, query, serverTimestamp, setDoc, Timestamp, where, writeBatch,
} from "firebase/firestore";
import { getFunctions, httpsCallable } from "firebase/functions";
import { app, auth, db } from "../services/firebase";
import { normalise } from "../utils/paymentsConfig";
import type { PaymentsConfig } from "../utils/paymentsConfig";
import type {
  AdminData, AdminRow, AnnouncementRow, ContentWord, HistoryRow, LogRow, Role, SubStatus, SubscriptionRow, Tier, VoiceRow,
} from "./types";

const ms = (v: unknown): number | null =>
  v instanceof Timestamp ? v.toMillis() : typeof v === "number" ? v : v && typeof (v as Timestamp).toMillis === "function" ? (v as Timestamp).toMillis() : null;

const fns = () => getFunctions(app);
const me = () => auth.currentUser?.uid || "";

export function firebaseData(): AdminData {
  const projectId = (app.options.projectId as string) || "your-project";
  const data: AdminData = {
    demo: false,
    projectId,
    async listSubscriptions() {
      const snap = await getDocs(query(collection(db, "subscriptions"), orderBy("updatedAt", "desc"), limit(5000)));
      return snap.docs.map((d) => {
        const v = d.data();
        return {
          uid: d.id,
          email: v.email ?? null,
          displayName: v.displayName ?? null,
          plan: v.plan || "free",
          tier: v.tier || "free",
          status: v.status || "active",
          provider: v.provider || "none",
          mode: v.mode || "live",
          interval: v.interval ?? null,
          amount: v.amount ?? null,
          currency: v.currency ?? null,
          country: v.country ?? null,
          providerRef: v.providerRef ?? null,
          note: v.note ?? null,
          cancelAtPeriodEnd: !!v.cancelAtPeriodEnd,
          startedAt: ms(v.startedAt),
          updatedAt: ms(v.updatedAt),
          currentPeriodEnd: ms(v.currentPeriodEnd),
          createdAt: ms(v.createdAt),
        } as SubscriptionRow;
      });
    },
    async history(uid) {
      const snap = await getDocs(query(collection(db, "subscriptions", uid, "history"), orderBy("at", "desc"), limit(50)));
      return snap.docs.map((d) => {
        const v = d.data();
        return { ...v, at: ms(v.at) } as HistoryRow;
      });
    },
    async setPlan(uid: string, tier: Tier, status: SubStatus, note: string, until: string | null) {
      await httpsCallable(fns(), "adminSetPlan")({ uid, tier, status, note, until });
    },
    async syncUsers() {
      const r = await httpsCallable(fns(), "adminSyncUsers")({});
      return (r.data as { added: number }).added;
    },
    async listWords() {
      const snap = await getDocs(query(collection(db, "contentWords"), orderBy("updatedAt", "desc"), limit(2000)));
      return snap.docs.map((d) => {
        const v = d.data();
        return {
          id: d.id, lang: v.lang, word: v.word, translit: v.translit || "", meaningEn: v.meaningEn || "",
          category: v.category || "", emoji: v.emoji || "", image: v.image || "", status: v.status || "draft",
          updatedAt: ms(v.updatedAt),
        } as ContentWord;
      });
    },
    async saveWord(w: ContentWord) {
      await setDoc(doc(db, "contentWords", w.id), {
        lang: w.lang, word: w.word.normalize("NFC").trim(), translit: w.translit || null, meaningEn: w.meaningEn || null,
        category: w.category || null, emoji: w.emoji || null, image: w.image || null, status: w.status,
        updatedBy: me(), updatedAt: serverTimestamp(),
      });
      await data.log("saveWord", { id: w.id, word: w.word, lang: w.lang, status: w.status });
    },
    async deleteWord(id: string) {
      await deleteDoc(doc(db, "contentWords", id));
      await data.log("deleteWord", { id });
    },
    async listAnnouncements() {
      const snap = await getDocs(query(collection(db, "announcements"), orderBy("updatedAt", "desc"), limit(200)));
      return snap.docs.map((d) => {
        const v = d.data();
        return { id: d.id, title: v.title, body: v.body || "", audience: v.audience || "all", link: v.link || "", live: !!v.live, updatedAt: ms(v.updatedAt) };
      });
    },
    async saveAnnouncement(a: AnnouncementRow) {
      await setDoc(doc(db, "announcements", a.id), {
        title: a.title, body: a.body, audience: a.audience, link: a.link || null, live: a.live,
        updatedBy: me(), updatedAt: serverTimestamp(),
      });
      await data.log("saveAnnouncement", { id: a.id, title: a.title, live: a.live });
    },
    async deleteAnnouncement(id: string) {
      await deleteDoc(doc(db, "announcements", id));
      await data.log("deleteAnnouncement", { id });
    },
    async getPayments() {
      const snap = await getDoc(doc(db, "config", "payments"));
      return normalise(snap.exists() ? (snap.data() as PaymentsConfig) : null);
    },
    async savePayments(c: PaymentsConfig) {
      await setDoc(doc(db, "config", "payments"), { ...c, testNote: c.testNote || null, updatedBy: me(), updatedAt: serverTimestamp() });
      await data.log("savePayments", { mode: c.mode, stripe: c.stripe.enabled, paypal: c.paypal.enabled });
    },
    async listAdmins() {
      const snap = await getDocs(collection(db, "admins"));
      return snap.docs.map((d) => ({ uid: d.id, email: d.data().email ?? null, role: roleOf(d.data().role) } as AdminRow));
    },
    async setAdmin(email, role) {
      await httpsCallable(fns(), "adminSetAdmin")({ email, role });
    },
    async listVoice(lang) {
      const snap = await getDocs(query(collection(db, "voiceClipsMeta"), where("lang", "==", lang)));
      return snap.docs.map((d) => {
        const v = d.data();
        return { id: d.id, lang: v.lang, word: v.word, start: v.start, end: v.end, gain: v.gain, live: !!v.live, by: v.by ?? null, at: ms(v.at) } as VoiceRow;
      });
    },
    async getVoiceAudio(id) {
      const snap = await getDoc(doc(db, "voiceClips", id));
      return snap.exists() ? (snap.data().audio as string) : null;
    },
    async saveVoice(v, audio) {
      const b = writeBatch(db);
      b.set(doc(db, "voiceClipsMeta", v.id), {
        lang: v.lang, word: v.word.normalize("NFC").trim(), start: v.start, end: v.end, gain: v.gain, live: v.live, by: me(), at: serverTimestamp(),
      });
      if (audio) b.set(doc(db, "voiceClips", v.id), { lang: v.lang, audio, by: me(), at: serverTimestamp() });
      await b.commit();
    },
    async deleteVoice(id) {
      const b = writeBatch(db);
      b.delete(doc(db, "voiceClipsMeta", id));
      b.delete(doc(db, "voiceClips", id));
      await b.commit();
    },
    async listLog() {
      const snap = await getDocs(query(collection(db, "adminLog"), orderBy("at", "desc"), limit(100)));
      return snap.docs.map((d) => {
        const v = d.data();
        return { id: d.id, by: v.by, action: v.action, details: v.details || {}, at: ms(v.at) } as LogRow;
      });
    },
    async log(action, details) {
      try {
        await addDoc(collection(db, "adminLog"), { by: me(), action, details, at: serverTimestamp() });
      } catch {
        /* the log is best effort */
      }
    },
  };
  return data;
}

const roleOf = (r: unknown): Role => (r === "owner" ? "owner" : r === "recorder" ? "recorder" : "editor");

export async function adminRoleFor(uid: string): Promise<Role | null> {
  const snap = await getDoc(doc(db, "admins", uid));
  if (!snap.exists()) return null;
  return roleOf(snap.data().role);
}
