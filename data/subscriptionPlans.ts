/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { SubscriptionPlanDef } from "../types";
import { FREE_LEVELS } from "../utils/entitlements";

/**
 * Pricing set from 2026 benchmarks: RevenueCat's median education app is
 * $9.99/mo or $44.99/yr and casual-game subscriptions sit at $4.99/mo, while
 * Punjabi learning apps charge $30–$170/yr. We undercut them, and the family
 * plan targets multi-generation households. Every line below is a feature the
 * app enforces (see utils/entitlements.ts), so the cards never over-promise.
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
    profiles: 2,
    tagline: "Play every day in all 12 languages. No card needed.",
    highlights: [
      "Daily puzzle in all 12 languages, with shareable results",
      `The first ${FREE_LEVELS} levels in every language`,
      "Kids corner ABC charts with pictures and sounds",
      "Picture Quest: Find the word (Easy)",
      "Course lesson 1, review and streaks",
      "You + 1 child profile",
    ],
    limits: {
      levels: `First ${FREE_LEVELS} in each language + daily puzzle`,
      kids: "ABC charts + Picture Quest (Find the word, Easy)",
      courses: "Lesson 1",
      players: "You + 1 child",
      daily: "Included",
      progress: "Saved on this device; sync when signed in",
    },
  },
  {
    id: "daily_1",
    name: "Premium",
    audience: "For one learner who plays every day",
    monthlyUsd: 4.99,
    yearlyUsd: 34.99,
    priceLabel: "$4.99 / month",
    profiles: 2,
    tagline: "Everything unlocked: every level, every lesson and certificates.",
    highlights: [
      "Every level in all 12 languages (1,100+)",
      "All course lessons, the final test and online certificates",
      "Every Picture Quest game, including listening games and Hard mode",
      "You + 1 child profile",
      "7-day free trial on the yearly plan",
    ],
    limits: {
      levels: "All levels (1,100+)",
      kids: "Everything, including listening games and Hard mode",
      courses: "All lessons + certificate",
      players: "You + 1 child",
      daily: "Included",
      progress: "Synced across devices",
    },
  },
  {
    id: "studio_3",
    name: "Family",
    audience: "Best for families: up to 6 players",
    monthlyUsd: 7.99,
    yearlyUsd: 59.99,
    priceLabel: "$59.99 / year",
    profiles: 6,
    tagline: "Premium for parents, kids and grandparents, each with their own progress.",
    highlights: [
      "Everything in Premium",
      "Up to 6 players, each with their own profile and progress",
      "Parent PIN protects settings and purchases",
      "One subscription for the whole household",
      "7-day free trial on the yearly plan",
    ],
    limits: {
      levels: "All levels (1,100+)",
      kids: "Everything, for every child",
      courses: "All lessons + certificates for everyone",
      players: "Up to 6",
      daily: "Included",
      progress: "Synced across devices",
    },
  },
];

/** Schools, gurdwara and weekend language classes: sold by quote, not self-serve checkout. */
export const SCHOOL_PLAN = {
  name: "Schools & classes",
  priceLabel: "From $3 per student / year",
  tagline: "For Punjabi schools, gurdwara classes and heritage-language programs.",
  highlights: [
    "Premium for every student in the class",
    "Share levels and courses through Google Classroom, Teams or ClassDojo",
    "Certificates for students who pass",
    "Minimum 15 students; invoices available",
  ],
  contactPhone: "+1 833 356 0911",
};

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
