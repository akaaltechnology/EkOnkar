/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { SubscriptionPlanDef } from "../types";

/**
 * Pricing set from 2026 benchmarks: RevenueCat's median education app is
 * $9.99/mo or $44.99/yr and casual-game subscriptions sit at $4.99/mo, while
 * Punjabi learning apps charge $30–$170/yr. EkOnkar undercuts them, and the
 * family plan targets multi-generation Punjabi households.
 *
 * Plan ids are kept stable ("daily_1", "studio_3") because they are stored
 * in Firestore and validated by firestore.rules.
 */
export const SUBSCRIPTION_PLANS: SubscriptionPlanDef[] = [
  {
    id: "free",
    name: "Free",
    audience: "For everyone, forever",
    monthlyUsd: 0,
    yearlyUsd: 0,
    priceLabel: "Free",
    profiles: 1,
    tagline: "The daily puzzle, streaks, review and every language — no card needed.",
    highlights: [
      "Daily puzzle in all 11 languages + shareable results",
      "Streaks with streak freezes and daily review",
      "Core level packs and hints with earned points",
      "Up to 15 saved vocabulary words",
    ],
    limits: {
      languages: "All 11 languages · core packs",
      hintAccess: "Earned points (-10 / -15 / -30)",
      vocabularyBank: "Up to 15 saved words",
      tasksAndNotes: "Up to 25 active items",
      calendarSync: ".ICS export",
      analyticsExport: "7-day & 14-day view",
    },
  },
  {
    id: "daily_1",
    name: "Premium",
    audience: "For daily players & learners",
    monthlyUsd: 4.99,
    yearlyUsd: 34.99,
    priceLabel: "$4.99 / month",
    profiles: 1,
    tagline: "Every puzzle pack, unlimited review and vocabulary, offline play and no ads.",
    highlights: [
      "All puzzle packs (festival & culture packs coming soon)",
      "Unlimited vocabulary bank and spaced review",
      "2 free hints a day + streak repair (coming soon)",
      "Google Calendar study reminders and full stats history",
    ],
    limits: {
      languages: "All packs + early access",
      hintAccess: "2 free hints / day",
      vocabularyBank: "Unlimited",
      tasksAndNotes: "Unlimited",
      calendarSync: "Google Calendar + .ICS",
      analyticsExport: "Full history",
    },
  },
  {
    id: "studio_3",
    name: "Family",
    audience: "For the whole family — up to 6 players",
    monthlyUsd: 7.99,
    yearlyUsd: 59.99,
    priceLabel: "$59.99 / year",
    profiles: 6,
    tagline: "Premium for up to 6 family members, with a family leaderboard and kids' progress for parents.",
    highlights: [
      "Everything in Premium for up to 6 people",
      "Family leaderboard — beat Dadi's score (coming soon)",
      "Parent view of each child's progress (coming soon)",
      "CSV / Markdown export of vocabulary and progress",
    ],
    limits: {
      languages: "All packs + early access",
      hintAccess: "2 free hints / day each",
      vocabularyBank: "Unlimited + export",
      tasksAndNotes: "Unlimited + templates",
      calendarSync: "Google + Outlook + Apple .ICS",
      analyticsExport: "Full history + CSV",
    },
  },
];

export type BillingCycle = "monthly" | "yearly";

/**
 * Stripe Payment Links (or any hosted checkout) are configured with Vite env
 * vars so no secret keys ever ship to the browser, e.g. in `.env.local`:
 *   VITE_CHECKOUT_PREMIUM_MONTHLY=https://buy.stripe.com/...
 *   VITE_CHECKOUT_PREMIUM_YEARLY=...
 *   VITE_CHECKOUT_FAMILY_MONTHLY=...
 *   VITE_CHECKOUT_FAMILY_YEARLY=...
 * When unset, the app stays in preview mode and no card is charged.
 */
export function getCheckoutUrl(
  plan: SubscriptionPlanDef,
  cycle: BillingCycle,
  userId?: string | null,
  email?: string | null
): string | null {
  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env || {};
  const key =
    plan.id === "daily_1"
      ? cycle === "monthly"
        ? env.VITE_CHECKOUT_PREMIUM_MONTHLY
        : env.VITE_CHECKOUT_PREMIUM_YEARLY
      : plan.id === "studio_3"
      ? cycle === "monthly"
        ? env.VITE_CHECKOUT_FAMILY_MONTHLY
        : env.VITE_CHECKOUT_FAMILY_YEARLY
      : undefined;
  if (!key) return null;
  try {
    const url = new URL(key);
    // Stripe Payment Links accept these to tie the payment to the account.
    if (userId) url.searchParams.set("client_reference_id", userId);
    if (email) url.searchParams.set("prefilled_email", email);
    return url.toString();
  } catch {
    return null;
  }
}

export function formatPrice(plan: SubscriptionPlanDef, cycle: BillingCycle): string {
  if (plan.monthlyUsd === 0) return "$0";
  return cycle === "monthly" ? `$${plan.monthlyUsd.toFixed(2)}` : `$${plan.yearlyUsd.toFixed(2)}`;
}

export function yearlySavingsPct(plan: SubscriptionPlanDef): number {
  if (plan.monthlyUsd === 0) return 0;
  return Math.round((1 - plan.yearlyUsd / (plan.monthlyUsd * 12)) * 100);
}
