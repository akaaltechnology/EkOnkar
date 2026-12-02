/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Check, PauseCircle, PlayCircle, ArrowRight } from "lucide-react";
import {
  BillingCycle,
  SCHOOL_PLAN,
  SUBSCRIPTION_PLANS,
  formatPrice,
  getCheckoutUrl,
  yearlySavingsPct,
} from "../data/subscriptionPlans";
import {
  SubscriptionPlanDef,
  SubscriptionStatus,
  SubscriptionTier,
} from "../types";

interface SubscriptionPlansViewProps {
  currentTier: SubscriptionTier;
  currentStatus: SubscriptionStatus;
  isSignedIn: boolean;
  onSelectPlan: (
    tier: SubscriptionTier,
    status: SubscriptionStatus
  ) => Promise<void>;
  onOpenAccount: () => void;
  userId?: string | null;
  userEmail?: string | null;
}

const SubscriptionPlansView: React.FC<SubscriptionPlansViewProps> = ({
  currentTier,
  currentStatus,
  isSignedIn,
  onSelectPlan,
  onOpenAccount,
  userId,
  userEmail,
}) => {
  const [cycle, setCycle] = useState<BillingCycle>("yearly");
  const [pendingTier, setPendingTier] = useState<SubscriptionTier | null>(null);
  const [confirmPlan, setConfirmPlan] = useState<SubscriptionPlanDef | null>(
    null
  );

  const activePlan =
    SUBSCRIPTION_PLANS.find((p) => p.id === currentTier) ||
    SUBSCRIPTION_PLANS[0];

  const handleConfirmSwitch = async () => {
    if (!confirmPlan) return;
    const checkoutUrl = getCheckoutUrl(confirmPlan, cycle, userId, userEmail);
    if (checkoutUrl) {
      // Real payment: hand off to the hosted checkout. The plan is switched on
      // by the payment webhook (see README), not by the browser.
      window.location.href = checkoutUrl;
      return;
    }
    setPendingTier(confirmPlan.id);
    try {
      await onSelectPlan(confirmPlan.id, "active");
      setConfirmPlan(null);
    } finally {
      setPendingTier(null);
    }
  };

  return (
    <div className="w-full max-w-[1200px] mx-auto px-4 sm:px-6 py-6 space-y-8">
      {/* Header & Billing Cadence Preview */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">
            Plans
          </h1>
          <p className="text-sm text-slate-400 mt-1 max-w-2xl">
            The daily puzzle, the first 30 levels and review are free forever. Premium unlocks every level, lesson and game; Family covers up to 6 players.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#12151C] border border-slate-800 rounded-lg self-start md:self-auto">
          {(["monthly", "yearly"] as const).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCycle(c)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                cycle === c
                  ? "bg-amber-400 text-slate-950 font-semibold"
                  : "text-slate-400 hover:text-white"
              }`}
            >
              {c === "monthly" ? "Monthly" : "Yearly · save up to 42%"}
            </button>
          ))}
        </div>
      </div>

      {/* Active Plan Banner */}
      <div className="bg-[#12151C] border border-slate-800 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs text-slate-400">
            Your plan ·{" "}
            <span
              className={
                currentStatus === "active"
                  ? "text-emerald-400 font-medium"
                  : "text-amber-400 font-medium"
              }
            >
              {currentStatus === "active"
                ? "Active"
                : currentStatus === "paused"
                ? "Paused"
                : "Cancelled"}
            </span>
          </p>
          <p className="text-lg font-bold text-white mt-0.5">
            {activePlan.monthlyUsd === 0 ? activePlan.name : `${activePlan.name} (${activePlan.priceLabel})`}
          </p>
          {!isSignedIn && (
            <p className="text-xs text-slate-400 mt-1">
              Sign in to sync your optional plan preference across devices.
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {currentTier !== "free" && (
            <button
              type="button"
              onClick={() =>
                onSelectPlan(
                  currentTier,
                  currentStatus === "paused" ? "active" : "paused"
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#1A1E29] hover:bg-slate-700 border border-slate-700 text-xs font-medium text-slate-200 transition-colors whitespace-nowrap"
            >
              {currentStatus === "paused" ? (
                <>
                  <PlayCircle className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Resume Pass</span>
                </>
              ) : (
                <>
                  <PauseCircle className="w-3.5 h-3.5 text-amber-400" />
                  <span>Pause Pass</span>
                </>
              )}
            </button>
          )}

          {!isSignedIn && (
            <button
              type="button"
              onClick={onOpenAccount}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-semibold transition-colors whitespace-nowrap"
            >
              <span>Sign In / Verify</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* 3 Plan Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
        {SUBSCRIPTION_PLANS.map((plan) => {
          const isCurrent = currentTier === plan.id;
          const savings = yearlySavingsPct(plan);

          return (
            <div
              key={plan.id}
              className={`rounded-2xl p-6 border flex flex-col justify-between gap-6 ${
                plan.id === "studio_3"
                  ? "bg-[#161B26] border-amber-400/50"
                  : "bg-[#12151C] border-slate-800"
              }`}
            >
              <div className="space-y-4">
                <div>
                  <p className="text-xs font-medium text-amber-400">
                    {plan.audience}
                  </p>
                  <div className="flex items-baseline justify-between gap-2 mt-1">
                    <h2 className="text-xl font-bold text-white">{plan.name}</h2>
                    {cycle === "yearly" && savings > 0 && (
                      <span className="text-[11px] font-semibold text-emerald-300 bg-emerald-500/10 border border-emerald-500/30 rounded-full px-2 py-0.5">
                        Save {savings}%
                      </span>
                    )}
                  </div>
                  <div className="mt-3 flex items-baseline gap-1.5">
                    <span className="text-3xl font-bold text-white tabular-nums">
                      {formatPrice(plan, cycle)}
                    </span>
                    <span className="text-sm text-slate-400">
                      {plan.monthlyUsd === 0 ? "forever" : cycle === "monthly" ? "/ month" : "/ year"}
                    </span>
                    {plan.profiles > 1 && (
                      <span className="text-xs text-amber-300 ml-1">· {plan.profiles} players</span>
                    )}
                  </div>
                  <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                    {plan.tagline}
                  </p>
                </div>

                <ul className="space-y-2.5 pt-4 border-t border-slate-800/80 text-xs text-slate-300">
                  {plan.highlights.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                disabled={isCurrent && currentStatus === "active"}
                onClick={() => setConfirmPlan(plan)}
                className={`w-full py-2.5 px-4 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap ${
                  isCurrent && currentStatus === "active"
                    ? "bg-[#1D2330] text-emerald-300 border border-emerald-500/30 cursor-default"
                    : plan.id === "studio_3"
                    ? "bg-amber-400 hover:bg-amber-300 text-slate-950"
                    : "bg-[#1E232F] hover:bg-slate-700 text-white border border-slate-700"
                }`}
              >
                {isCurrent && currentStatus === "active"
                  ? "Your current plan"
                  : plan.monthlyUsd === 0
                  ? "Switch to Free"
                  : `Choose ${plan.name}`}
              </button>
            </div>
          );
        })}
      </div>

      <p className="text-xs text-slate-400 text-center -mt-2">
        Prices in US dollars. Cancel anytime from your account; you keep access until the end of the period you paid for.
      </p>

      {/* Schools & classes: quote-based */}
      <section className="bg-[#12151C] border border-slate-800 rounded-2xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center gap-5">
        <div className="flex-1">
          <p className="text-xs font-semibold uppercase tracking-wider text-sky-400">For teachers</p>
          <h2 className="text-xl font-bold text-white mt-1">{SCHOOL_PLAN.name}</h2>
          <p className="text-sm text-slate-300 mt-1">{SCHOOL_PLAN.tagline}</p>
          <ul className="mt-3 grid sm:grid-cols-2 gap-x-6 gap-y-1.5 text-sm text-slate-300">
            {SCHOOL_PLAN.highlights.map((h) => (
              <li key={h} className="flex gap-2">
                <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                {h}
              </li>
            ))}
          </ul>
        </div>
        <div className="md:text-right shrink-0">
          <div className="text-2xl font-bold text-white">{SCHOOL_PLAN.priceLabel}</div>
          <a
            href={`tel:${SCHOOL_PLAN.contactPhone.replace(/\s/g, "")}`}
            className="ek-tap mt-3 inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-amber-400 text-slate-950 font-semibold text-sm"
          >
            Call {SCHOOL_PLAN.contactPhone}
          </a>
        </div>
      </section>

      {/* Concrete Comparison Matrix */}
      <section className="bg-[#12151C] border border-slate-800 rounded-2xl p-5 overflow-x-auto">
        <h2 className="text-base font-semibold text-white mb-4">
          Compare plans
        </h2>
        <table className="w-full text-left border-collapse text-xs sm:text-sm">
          <thead>
            <tr className="border-b border-slate-800 text-slate-400">
              <th className="py-2.5 pr-4 font-medium">What you get</th>
              <th className="py-2.5 pr-4 font-medium">Free</th>
              <th className="py-2.5 pr-4 font-medium">Premium (${SUBSCRIPTION_PLANS[1].monthlyUsd}/mo · ${SUBSCRIPTION_PLANS[1].yearlyUsd}/yr)</th>
              <th className="py-2.5 font-medium">Family (${SUBSCRIPTION_PLANS[2].monthlyUsd}/mo · ${SUBSCRIPTION_PLANS[2].yearlyUsd}/yr)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-800/70 text-slate-300">
            <tr>
              <td className="py-3 pr-4 font-medium text-white">Puzzle levels</td>
              <td className="py-3 pr-4">{SUBSCRIPTION_PLANS[0].limits.levels}</td>
              <td className="py-3 pr-4">{SUBSCRIPTION_PLANS[1].limits.levels}</td>
              <td className="py-3">{SUBSCRIPTION_PLANS[2].limits.levels}</td>
            </tr>
            <tr>
              <td className="py-3 pr-4 font-medium text-white">Kids corner</td>
              <td className="py-3 pr-4">{SUBSCRIPTION_PLANS[0].limits.kids}</td>
              <td className="py-3 pr-4">{SUBSCRIPTION_PLANS[1].limits.kids}</td>
              <td className="py-3">{SUBSCRIPTION_PLANS[2].limits.kids}</td>
            </tr>
            <tr>
              <td className="py-3 pr-4 font-medium text-white">Courses & certificates</td>
              <td className="py-3 pr-4">{SUBSCRIPTION_PLANS[0].limits.courses}</td>
              <td className="py-3 pr-4">{SUBSCRIPTION_PLANS[1].limits.courses}</td>
              <td className="py-3">{SUBSCRIPTION_PLANS[2].limits.courses}</td>
            </tr>
            <tr>
              <td className="py-3 pr-4 font-medium text-white">Players</td>
              <td className="py-3 pr-4">{SUBSCRIPTION_PLANS[0].limits.players}</td>
              <td className="py-3 pr-4">{SUBSCRIPTION_PLANS[1].limits.players}</td>
              <td className="py-3">{SUBSCRIPTION_PLANS[2].limits.players}</td>
            </tr>
            <tr>
              <td className="py-3 pr-4 font-medium text-white">Daily puzzle & review</td>
              <td className="py-3 pr-4">{SUBSCRIPTION_PLANS[0].limits.daily}</td>
              <td className="py-3 pr-4">{SUBSCRIPTION_PLANS[1].limits.daily}</td>
              <td className="py-3">{SUBSCRIPTION_PLANS[2].limits.daily}</td>
            </tr>
            <tr>
              <td className="py-3 pr-4 font-medium text-white">Progress & saved words</td>
              <td className="py-3 pr-4">{SUBSCRIPTION_PLANS[0].limits.progress}</td>
              <td className="py-3 pr-4">{SUBSCRIPTION_PLANS[1].limits.progress}</td>
              <td className="py-3">{SUBSCRIPTION_PLANS[2].limits.progress}</td>
            </tr>
          </tbody>
        </table>
      </section>

      {/* Confirmation Dialog */}
      {confirmPlan && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
          onClick={() => setConfirmPlan(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(e) => e.stopPropagation()}
            className="bg-[#12151C] border border-slate-700/80 rounded-2xl max-w-[440px] w-full p-6 space-y-4 shadow-2xl"
          >
            <h3 className="text-lg font-semibold text-white">
              Confirm Plan Selection: {confirmPlan.name}
            </h3>
            <p className="text-sm text-slate-300 leading-relaxed">
              {confirmPlan.monthlyUsd === 0
                ? "Switch back to Free. You keep the daily puzzle, streaks, review and your local progress."
                : getCheckoutUrl(confirmPlan, cycle, userId, userEmail)
                ? `You'll go to secure checkout for ${confirmPlan.name} at ${formatPrice(confirmPlan, cycle)} ${cycle === "monthly" ? "per month" : "per year"}. Cancel anytime.`
                : `Activate ${confirmPlan.name} at ${formatPrice(confirmPlan, cycle)} ${cycle === "monthly" ? "per month" : "per year"} (preview mode — checkout isn't connected yet, so no card is charged).`}
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setConfirmPlan(null)}
                className="px-4 py-2 rounded-lg bg-[#1A1E29] hover:bg-slate-700 text-xs font-medium text-slate-200 transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={pendingTier === confirmPlan.id}
                onClick={handleConfirmSwitch}
                className="px-4 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-semibold transition-colors disabled:opacity-50"
              >
                {pendingTier === confirmPlan.id ? "Updating..." : "Confirm Plan"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SubscriptionPlansView;
