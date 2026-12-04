/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * What each plan unlocks. One place, so the plan cards and the app always agree.
 *
 * Free     – daily puzzle, the first 30 levels in every language, Kids corner ABC charts,
 *            Picture Quest "Find the word" (Easy), course lesson 1, review, parent + 1 child.
 * Premium  – everything: all levels, all Picture Quest games and Hard mode, every course
 *            lesson, the final test and certificates. Parent + 1 child.
 * Family   – everything in Premium for the parent plus up to 5 children (6 players).
 *
 * Until payments are switched on (any VITE_CHECKOUT_* link is set), everything is unlocked,
 * so previews and family testing are never blocked.
 */

import { SubscriptionTier } from "../types";

export const FREE_LEVELS = 30;
export const FREE_COURSE_LESSONS = 1;

export type Feature =
  | "levels"
  | "courses"
  | "certificate"
  | "pictureModes"
  | "pictureHard"
  | "profiles";

export function paymentsLive(): boolean {
  const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env || {};
  return Boolean(
    env.VITE_CHECKOUT_PREMIUM_MONTHLY ||
      env.VITE_CHECKOUT_PREMIUM_YEARLY ||
      env.VITE_CHECKOUT_FAMILY_MONTHLY ||
      env.VITE_CHECKOUT_FAMILY_YEARLY
  );
}

export function isPaid(tier: SubscriptionTier | undefined | null): boolean {
  return tier === "daily_1" || tier === "studio_3";
}

/** True when this tier may use Premium features (always true before payments go live). */
export function hasPremium(tier: SubscriptionTier | undefined | null): boolean {
  return !paymentsLive() || isPaid(tier);
}

/** Highest level a player on this tier can open. */
export function maxLevel(tier: SubscriptionTier | undefined | null, total: number): number {
  return hasPremium(tier) ? total : Math.min(FREE_LEVELS, total);
}

/** Total profiles (parent included) this tier allows. */
export function maxProfiles(tier: SubscriptionTier | undefined | null): number {
  if (!paymentsLive()) return 6;
  return tier === "studio_3" ? 6 : 2;
}

export const UPGRADE_COPY: Record<Feature, { title: string; body: string }> = {
  levels: {
    title: "More levels with Premium",
    body: `The first ${FREE_LEVELS} levels in every language are free. Premium opens every level, with bigger wheels and longer words.`,
  },
  courses: {
    title: "Keep learning with Premium",
    body: "Lesson 1 is free. Premium unlocks every lesson in all 12 languages.",
  },
  certificate: {
    title: "Earn a certificate with Premium",
    body: "Pass the final test to get a certificate with an ID and QR code anyone can check online.",
  },
  pictureModes: {
    title: "More picture games with Premium",
    body: "\"Find the picture\" and \"Mix it up\" read words aloud and build listening skills.",
  },
  pictureHard: {
    title: "Hard mode with Premium",
    body: "Four choices instead of three, for older kids who are ready for a challenge.",
  },
  profiles: {
    title: "More children with the Family plan",
    body: "Free and Premium include one child profile. The Family plan covers up to 6 players.",
  },
};
