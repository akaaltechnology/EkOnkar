/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * One place that changes a user's plan. Every payment provider and the admin
 * portal go through setPlan(), which updates:
 *   users/{uid}/private/security  – what the app reads to unlock features
 *   users/{uid}/private/billing   – provider IDs (server only)
 *   subscriptions/{uid}           – the subscriptions database the admin portal filters
 */
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import { logger } from "firebase-functions";

export type Tier = "free" | "daily_1" | "studio_3";
export type Status = "active" | "trialing" | "paused" | "cancelled";
export type Provider = "stripe" | "paypal" | "apple" | "google" | "manual" | "none";
export type Mode = "test" | "live";

export const PLAN_NAME: Record<Tier, "free" | "premium" | "family"> = {
  free: "free",
  daily_1: "premium",
  studio_3: "family",
};

export interface SubscriptionInfo {
  provider: Provider;
  mode: Mode;
  interval?: "month" | "year" | null;
  amount?: number | null; // in cents
  currency?: string | null;
  country?: string | null;
  email?: string | null;
  providerRef?: string | null; // Stripe subscription ID, PayPal subscription ID…
  customerRef?: string | null;
  currentPeriodEnd?: Date | null;
  cancelAtPeriodEnd?: boolean;
  note?: string | null;
}

const db = () => getFirestore();

export async function setPlan(uid: string, tier: Tier, status: Status, info: SubscriptionInfo): Promise<void> {
  const userRef = db().collection("users").doc(uid);
  // The app only knows active / paused / cancelled.
  const appStatus = status === "trialing" ? "active" : status;
  await userRef.collection("private").doc("security").set(
    { subscriptionTier: tier, subscriptionStatus: appStatus, updatedAt: FieldValue.serverTimestamp() },
    { merge: true }
  );

  const billing: Record<string, unknown> = { tier, status, provider: info.provider, mode: info.mode, updatedAt: FieldValue.serverTimestamp() };
  if (info.provider === "stripe") {
    if (info.customerRef) billing.stripeCustomerId = info.customerRef;
    if (info.providerRef) billing.stripeSubscriptionId = info.providerRef;
  }
  if (info.provider === "paypal" && info.providerRef) billing.paypalSubscriptionId = info.providerRef;
  await userRef.collection("private").doc("billing").set(billing, { merge: true });

  const profile = (await userRef.get()).data() || {};
  const subRef = db().collection("subscriptions").doc(uid);
  const before = (await subRef.get()).data();
  const record: Record<string, unknown> = {
    uid,
    email: info.email ?? before?.email ?? profile.email ?? null,
    displayName: profile.displayName ?? before?.displayName ?? null,
    plan: PLAN_NAME[tier],
    tier,
    status,
    provider: info.provider,
    mode: info.mode,
    interval: info.interval ?? before?.interval ?? null,
    amount: info.amount ?? before?.amount ?? null,
    currency: (info.currency ?? before?.currency ?? null)?.toString().toUpperCase() ?? null,
    country: info.country ?? before?.country ?? null,
    providerRef: info.providerRef ?? before?.providerRef ?? null,
    currentPeriodEnd: info.currentPeriodEnd ?? before?.currentPeriodEnd ?? null,
    cancelAtPeriodEnd: info.cancelAtPeriodEnd ?? false,
    note: info.note ?? null,
    updatedAt: FieldValue.serverTimestamp(),
  };
  if (!before?.startedAt && tier !== "free") record.startedAt = FieldValue.serverTimestamp();
  if (status === "cancelled") record.cancelledAt = FieldValue.serverTimestamp();
  if (!before) record.createdAt = FieldValue.serverTimestamp();
  await subRef.set(record, { merge: true });

  await db().collection("subscriptions").doc(uid).collection("history").add({
    tier, status, provider: info.provider, mode: info.mode, amount: info.amount ?? null,
    currency: info.currency ?? null, note: info.note ?? null, at: FieldValue.serverTimestamp(),
  });
  logger.info("Plan updated", { uid, tier, status, provider: info.provider, mode: info.mode });
}

/** Creates the free entry for a new account so every user shows in the database. */
export async function ensureFreeRecord(uid: string, email: string | null, displayName: string | null): Promise<void> {
  const ref = db().collection("subscriptions").doc(uid);
  if ((await ref.get()).exists) return;
  await ref.set({
    uid, email, displayName, plan: "free", tier: "free", status: "active", provider: "none", mode: "live",
    interval: null, amount: null, currency: null, country: null, providerRef: null,
    createdAt: FieldValue.serverTimestamp(), updatedAt: FieldValue.serverTimestamp(),
  });
}
