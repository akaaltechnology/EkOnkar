/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Payment providers and test/live mode, set from the admin portal and stored in
 * Firestore config/payments (public, holds no secrets). The VITE_CHECKOUT_* build
 * settings still work as a fallback for Stripe links.
 *
 *   Stripe  – Payment Links. Stripe Checkout also shows Apple Pay and Google Pay
 *             on supported devices once they are switched on in Stripe.
 *   PayPal  – subscription plans paid with PayPal buttons (sandbox in test mode).
 */
import { useEffect, useState } from "react";
import { doc, onSnapshot } from "firebase/firestore";
import { db } from "../services/firebase";

export type PayMode = "test" | "live";
export type PlanKey = "premiumMonthly" | "premiumYearly" | "familyMonthly" | "familyYearly";
export const PLAN_KEYS: PlanKey[] = ["premiumMonthly", "premiumYearly", "familyMonthly", "familyYearly"];

export interface StripeLinks extends Partial<Record<PlanKey, string>> {}
export interface PayPalSetup extends Partial<Record<PlanKey, string>> {
  clientId?: string;
}

export interface PaymentsConfig {
  mode: PayMode;
  stripe: { enabled: boolean; test: StripeLinks; live: StripeLinks };
  paypal: { enabled: boolean; test: PayPalSetup; live: PayPalSetup };
  /** Shown on the plans page in test mode. */
  testNote?: string;
}

const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env || {};
const envLinks: StripeLinks = {
  premiumMonthly: env.VITE_CHECKOUT_PREMIUM_MONTHLY,
  premiumYearly: env.VITE_CHECKOUT_PREMIUM_YEARLY,
  familyMonthly: env.VITE_CHECKOUT_FAMILY_MONTHLY,
  familyYearly: env.VITE_CHECKOUT_FAMILY_YEARLY,
};

export const EMPTY_CONFIG: PaymentsConfig = {
  mode: "live",
  stripe: { enabled: false, test: {}, live: {} },
  paypal: { enabled: false, test: {}, live: {} },
};

const CACHE_KEY = "glyphi_payments_config_v1";
let current: PaymentsConfig = readCache();
const listeners = new Set<(c: PaymentsConfig) => void>();
let started = false;

function readCache(): PaymentsConfig {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    return raw ? normalise(JSON.parse(raw)) : EMPTY_CONFIG;
  } catch {
    return EMPTY_CONFIG;
  }
}

export function normalise(raw: Partial<PaymentsConfig> | undefined | null): PaymentsConfig {
  const r = raw || {};
  return {
    mode: r.mode === "test" ? "test" : "live",
    stripe: {
      enabled: !!r.stripe?.enabled,
      test: { ...(r.stripe?.test || {}) },
      live: { ...(r.stripe?.live || {}) },
    },
    paypal: {
      enabled: !!r.paypal?.enabled,
      test: { ...(r.paypal?.test || {}) },
      live: { ...(r.paypal?.live || {}) },
    },
    testNote: typeof r.testNote === "string" ? r.testNote : undefined,
  };
}

/** Starts listening to config/payments. Safe to call many times. */
export function startPaymentsConfig(): void {
  if (started || typeof window === "undefined") return;
  started = true;
  try {
    onSnapshot(
      doc(db, "config", "payments"),
      (snap) => {
        // Offline with nothing cached yet: keep the last copy we saved.
        const fromCache = snap.metadata.fromCache;
        const exists = snap.exists();
        if (!exists && fromCache) return;
        current = normalise(exists ? (snap.data() as PaymentsConfig) : null);
        try {
          localStorage.setItem(CACHE_KEY, JSON.stringify(current));
        } catch {
          /* ignore */
        }
        listeners.forEach((l) => l(current));
      },
      () => {
        /* offline or not allowed: keep the cached copy */
      }
    );
  } catch {
    /* Firebase not available */
  }
}

export function getPaymentsConfig(): PaymentsConfig {
  return current;
}

/** React hook: re-renders when the admin changes payment settings. */
export function usePaymentsConfig(): PaymentsConfig {
  const [cfg, setCfg] = useState(current);
  useEffect(() => {
    startPaymentsConfig();
    listeners.add(setCfg);
    setCfg(current);
    return () => {
      listeners.delete(setCfg);
    };
  }, []);
  return cfg;
}

export function planKey(tier: string, cycle: "monthly" | "yearly"): PlanKey | null {
  if (tier === "daily_1") return cycle === "monthly" ? "premiumMonthly" : "premiumYearly";
  if (tier === "studio_3") return cycle === "monthly" ? "familyMonthly" : "familyYearly";
  return null;
}

export function stripeLink(cfg: PaymentsConfig, key: PlanKey): string | null {
  if (cfg.stripe.enabled) {
    const v = cfg.stripe[cfg.mode][key];
    if (v) return v;
  }
  // Build-time links (older setup) count as live Stripe links.
  return cfg.mode === "live" ? envLinks[key] || null : null;
}

export function paypalPlan(cfg: PaymentsConfig, key: PlanKey): { clientId: string; planId: string } | null {
  if (!cfg.paypal.enabled) return null;
  const set = cfg.paypal[cfg.mode];
  return set.clientId && set[key] ? { clientId: set.clientId, planId: set[key]! } : null;
}

/** True once at least one way to pay is set up, which also switches on the Free limits. */
export function anyCheckout(cfg: PaymentsConfig = current): boolean {
  return PLAN_KEYS.some((k) => !!stripeLink(cfg, k) || !!paypalPlan(cfg, k));
}

export interface CheckoutOption {
  provider: "stripe" | "paypal";
  label: string;
  detail: string;
  url?: string;
  paypal?: { clientId: string; planId: string };
}

export function checkoutOptions(
  cfg: PaymentsConfig,
  tier: string,
  cycle: "monthly" | "yearly",
  userId?: string | null,
  email?: string | null
): CheckoutOption[] {
  const key = planKey(tier, cycle);
  if (!key) return [];
  const out: CheckoutOption[] = [];
  const link = stripeLink(cfg, key);
  if (link) {
    try {
      const url = new URL(link);
      if (userId) url.searchParams.set("client_reference_id", userId);
      if (email) url.searchParams.set("prefilled_email", email);
      out.push({
        provider: "stripe",
        label: "Card, Apple Pay or Google Pay",
        detail: "Secure checkout by Stripe",
        url: url.toString(),
      });
    } catch {
      /* bad link */
    }
  }
  const pp = paypalPlan(cfg, key);
  if (pp) out.push({ provider: "paypal", label: "PayPal", detail: "Pay with your PayPal account", paypal: pp });
  return out;
}
