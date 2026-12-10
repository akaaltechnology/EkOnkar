/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Choose how to pay: Stripe (card, Apple Pay, Google Pay) or PayPal, using the
 * providers and test/live mode set in the admin portal.
 */
import React, { useEffect, useRef, useState } from "react";
import { CreditCard, FlaskConical, Loader2, X } from "lucide-react";
import { SubscriptionPlanDef } from "../types";
import { BillingCycle, formatPrice } from "../data/subscriptionPlans";
import { CheckoutOption, checkoutOptions, usePaymentsConfig } from "../utils/paymentsConfig";

interface Props {
  plan: SubscriptionPlanDef;
  cycle: BillingCycle;
  userId?: string | null;
  userEmail?: string | null;
  isSignedIn: boolean;
  busy: boolean;
  onClose: () => void;
  onSignIn: () => void;
  /** Used for Free, and in preview mode when no way to pay is set up. */
  onActivateWithoutPayment: () => void;
}

declare global {
  interface Window {
    paypal?: {
      Buttons: (opts: Record<string, unknown>) => { render: (el: HTMLElement) => Promise<void>; close?: () => void };
    };
  }
}

let paypalLoaded: { clientId: string; promise: Promise<void> } | null = null;
function loadPayPal(clientId: string): Promise<void> {
  if (paypalLoaded?.clientId === clientId) return paypalLoaded.promise;
  document.querySelectorAll("script[data-paypal-sdk]").forEach((s) => s.remove());
  delete window.paypal;
  const promise = new Promise<void>((resolve, reject) => {
    const s = document.createElement("script");
    s.src = `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(clientId)}&vault=true&intent=subscription&components=buttons`;
    s.dataset.paypalSdk = "1";
    s.onload = () => resolve();
    s.onerror = () => reject(new Error("PayPal could not load"));
    document.head.appendChild(s);
  });
  paypalLoaded = { clientId, promise };
  return promise;
}

const PayPalButtons: React.FC<{ option: CheckoutOption; userId?: string | null; onApproved: () => void }> = ({
  option,
  userId,
  onApproved,
}) => {
  const box = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  useEffect(() => {
    let cancelled = false;
    const pp = option.paypal!;
    loadPayPal(pp.clientId)
      .then(() => {
        if (cancelled || !box.current || !window.paypal) return;
        box.current.innerHTML = "";
        return window.paypal
          .Buttons({
            style: { shape: "pill", color: "gold", label: "subscribe", height: 44 },
            createSubscription: (_d: unknown, actions: { subscription: { create: (o: unknown) => Promise<string> } }) =>
              actions.subscription.create({ plan_id: pp.planId, custom_id: userId || undefined }),
            onApprove: () => onApproved(),
            onError: () => setState("error"),
          })
          .render(box.current)
          .then(() => !cancelled && setState("ready"));
      })
      .catch(() => !cancelled && setState("error"));
    return () => {
      cancelled = true;
    };
  }, [option, userId, onApproved]);
  return (
    <div className="rounded-xl border border-slate-700/80 p-3">
      <div className="text-sm font-semibold text-white mb-2">{option.label}</div>
      {state === "loading" && (
        <div className="flex items-center gap-2 text-xs text-slate-400 py-2">
          <Loader2 className="w-4 h-4 animate-spin" /> Loading PayPal…
        </div>
      )}
      {state === "error" && <p className="text-xs text-rose-300 py-2">PayPal didn't load. Check your connection or pay by card.</p>}
      <div ref={box} />
    </div>
  );
};

const CheckoutDialog: React.FC<Props> = ({
  plan,
  cycle,
  userId,
  userEmail,
  isSignedIn,
  busy,
  onClose,
  onSignIn,
  onActivateWithoutPayment,
}) => {
  const cfg = usePaymentsConfig();
  const [approved, setApproved] = useState(false);
  const free = plan.monthlyUsd === 0;
  const options = free ? [] : checkoutOptions(cfg, plan.id, cycle, userId, userEmail);
  const price = `${formatPrice(plan, cycle)} ${cycle === "monthly" ? "per month" : "per year"}`;
  const testMode = cfg.mode === "test" && options.length > 0;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="checkout-title"
        onClick={(e) => e.stopPropagation()}
        className="ek-solid-panel bg-[#12151C] border border-slate-700/80 rounded-t-3xl sm:rounded-2xl max-w-[460px] w-full p-6 space-y-4 shadow-2xl max-h-[92dvh] overflow-y-auto"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 id="checkout-title" className="text-lg font-bold text-white">
              {free ? "Switch to Free" : `Get ${plan.name}`}
            </h3>
            {!free && <p className="text-sm text-slate-300">{price} · cancel anytime</p>}
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="ek-tap p-2 -m-2 rounded-lg text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        {testMode && (
          <div className="ek-warn flex gap-2 rounded-xl border p-3 text-xs">
            <FlaskConical className="w-4 h-4 shrink-0 mt-0.5" />
            <span>
              <b>Test mode.</b> No real money is taken.{" "}
              {cfg.testNote || "Use Stripe test card 4242 4242 4242 4242 (any future date, any CVC) or a PayPal sandbox account."}
            </span>
          </div>
        )}

        {approved ? (
          <p className="text-sm text-emerald-300">
            Thank you! Your plan switches on within a minute. You can close this window.
          </p>
        ) : free ? (
          <>
            <p className="text-sm text-slate-300">You keep the daily puzzle, streaks, review and your progress.</p>
            <button type="button" disabled={busy} onClick={onActivateWithoutPayment} className="ek-tap w-full py-3 rounded-xl bg-amber-400 font-semibold text-sm">
              {busy ? "Updating…" : "Switch to Free"}
            </button>
          </>
        ) : !isSignedIn && options.length > 0 ? (
          <>
            <p className="text-sm text-slate-300">Sign in first, so your plan is saved to your account on every device.</p>
            <button type="button" onClick={onSignIn} className="ek-tap w-full py-3 rounded-xl bg-amber-400 font-semibold text-sm">
              Sign in to continue
            </button>
          </>
        ) : options.length === 0 ? (
          <>
            <p className="text-sm text-slate-300">
              Preview mode: payments aren't switched on yet, so no card is charged. This turns {plan.name} on for testing.
            </p>
            <button type="button" disabled={busy} onClick={onActivateWithoutPayment} className="ek-tap w-full py-3 rounded-xl bg-amber-400 font-semibold text-sm">
              {busy ? "Updating…" : `Try ${plan.name}`}
            </button>
          </>
        ) : (
          <div className="space-y-3">
            <p className="text-xs uppercase tracking-wider font-semibold text-slate-400">Choose how to pay</p>
            {options.map((o) =>
              o.provider === "stripe" ? (
                <a
                  key="stripe"
                  href={o.url}
                  className="ek-tap flex items-center gap-3 rounded-xl border border-slate-700/80 p-3 hover:border-white/40"
                >
                  <span className="w-10 h-10 rounded-lg bg-amber-400 grid place-items-center shrink-0">
                    <CreditCard className="w-5 h-5" />
                  </span>
                  <span className="flex-1">
                    <span className="block text-sm font-semibold text-white">{o.label}</span>
                    <span className="block text-xs text-slate-400">{o.detail}</span>
                  </span>
                  <span className="text-slate-400" aria-hidden="true">›</span>
                </a>
              ) : (
                <PayPalButtons key="paypal" option={o} userId={userId} onApproved={() => setApproved(true)} />
              )
            )}
            <p className="text-[11px] text-slate-500">
              Payments are handled by Stripe and PayPal; we never see your card details. Renews automatically until you cancel.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default CheckoutDialog;
