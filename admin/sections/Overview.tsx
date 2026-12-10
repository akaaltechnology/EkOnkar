/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import React, { useMemo } from "react";
import { Card, Badge, money, dateStr } from "../ui";
import { PLAN_LABEL, PROVIDER_LABEL, Provider, SubscriptionRow } from "../types";

const DAY = 86400000;
export const isPaying = (r: SubscriptionRow) => r.plan !== "free" && (r.status === "active" || r.status === "trialing");
export const monthlyValue = (r: SubscriptionRow) =>
  !isPaying(r) || r.mode === "test" || !r.amount ? 0 : r.interval === "year" ? r.amount / 12 : r.amount;

const Tile: React.FC<{ label: string; value: React.ReactNode; sub?: React.ReactNode; accent?: boolean }> = ({ label, value, sub, accent }) => (
  <div className={"adm-glass rounded-2xl p-4 " + (accent ? "ring-1 ring-[#FF7A2F]/50" : "")}>
    <div className="text-xs font-semibold uppercase tracking-wide text-[#ADA5D6]">{label}</div>
    <div className="text-2xl sm:text-3xl font-extrabold text-white mt-1 tabular-nums">{value}</div>
    {sub && <div className="text-xs text-[#ADA5D6] mt-1">{sub}</div>}
  </div>
);

const Overview: React.FC<{ rows: SubscriptionRow[]; onOpen: (view: string, filter?: Record<string, string>) => void }> = ({ rows, onOpen }) => {
  const s = useMemo(() => {
    const now = Date.now();
    const paying = rows.filter(isPaying);
    const live = paying.filter((r) => r.mode === "live");
    const mrr = rows.reduce((t, r) => t + monthlyValue(r), 0);
    const byPlan = { free: 0, premium: 0, family: 0 } as Record<string, number>;
    rows.forEach((r) => (byPlan[r.plan] = (byPlan[r.plan] || 0) + 1));
    const byProvider: Record<string, number> = {} as Record<string, number>;
    live.forEach((r) => (byProvider[r.provider] = (byProvider[r.provider] || 0) + 1));
    return {
      total: rows.length,
      paying: live.length,
      trialing: paying.filter((r) => r.status === "trialing").length,
      test: paying.filter((r) => r.mode === "test").length,
      paused: rows.filter((r) => r.status === "paused").length,
      mrr,
      conv: rows.length ? Math.round((live.length / rows.length) * 1000) / 10 : 0,
      newPaid: live.filter((r) => (r.startedAt || 0) > now - 30 * DAY).length,
      cancelled: rows.filter((r) => r.status === "cancelled" && (r.updatedAt || 0) > now - 30 * DAY).length,
      byPlan,
      byProvider,
      renewing: paying
        .filter((r) => r.currentPeriodEnd && r.currentPeriodEnd < now + 7 * DAY && r.currentPeriodEnd > now)
        .sort((a, b) => (a.currentPeriodEnd || 0) - (b.currentPeriodEnd || 0))
        .slice(0, 8),
    };
  }, [rows]);

  const planColors: Record<string, string> = { free: "#5B5394", premium: "#FF7A2F", family: "#FFC83D" };

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Tile label="Monthly revenue" value={money(Math.round(s.mrr))} sub="Paying live plans, yearly ÷ 12" accent />
        <Tile label="Paying families" value={s.paying} sub={`${s.conv}% of all accounts · ${s.trialing} on trial`} />
        <Tile label="All accounts" value={s.total} sub={`${s.paused} paused (payment failed)`} />
        <Tile label="Last 30 days" value={<span>+{s.newPaid} <span className="text-base text-[#ADA5D6]">/ −{s.cancelled}</span></span>} sub="New paying / cancelled" />
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        <Card title="Accounts by plan" desc="Click a plan to see those accounts.">
          <div className="flex h-4 rounded-full overflow-hidden bg-white/5" aria-hidden="true">
            {(["free", "premium", "family"] as const).map((p) => (
              <div key={p} style={{ width: `${s.total ? (s.byPlan[p] / s.total) * 100 : 0}%`, background: planColors[p] }} />
            ))}
          </div>
          <ul className="mt-4 space-y-2">
            {(["free", "premium", "family"] as const).map((p) => (
              <li key={p}>
                <button type="button" onClick={() => onOpen("subscriptions", { plan: p })} className="w-full flex items-center gap-3 rounded-xl px-2 py-1.5 hover:bg-white/5 text-left">
                  <span className="w-3 h-3 rounded-full" style={{ background: planColors[p] }} />
                  <span className="flex-1 text-sm text-white font-semibold">{PLAN_LABEL[p]}</span>
                  <span className="text-sm tabular-nums text-white">{s.byPlan[p] || 0}</span>
                  <span className="text-xs tabular-nums text-[#ADA5D6] w-12 text-right">{s.total ? Math.round(((s.byPlan[p] || 0) / s.total) * 100) : 0}%</span>
                </button>
              </li>
            ))}
          </ul>
        </Card>

        <Card title="How families pay" desc="Live paying plans by payment provider.">
          {Object.keys(s.byProvider).length === 0 ? (
            <p className="text-sm text-[#ADA5D6]">No paying families yet.</p>
          ) : (
            <ul className="space-y-2.5">
              {(Object.entries(s.byProvider) as [string, number][])
                .sort((a, b) => b[1] - a[1])
                .map(([p, n]: [string, number]) => (
                  <li key={p} className="flex items-center gap-3">
                    <span className="w-24 text-sm text-white font-semibold">{PROVIDER_LABEL[p as Provider]}</span>
                    <span className="flex-1 h-2.5 rounded-full bg-white/5 overflow-hidden">
                      <span className="block h-full rounded-full bg-[#FF7A2F]" style={{ width: `${(n / s.paying) * 100}%` }} />
                    </span>
                    <span className="w-10 text-right text-sm tabular-nums text-white">{n}</span>
                  </li>
                ))}
            </ul>
          )}
          {s.test > 0 && (
            <p className="mt-4 text-xs text-[#ADA5D6]">
              <Badge tone="yellow">Test</Badge> {s.test} test-mode subscriptions are left out of these numbers.
            </p>
          )}
        </Card>
      </div>

      <Card title="Renewing in the next 7 days" actions={<button type="button" className="text-sm font-semibold text-[#FFAA70] hover:underline" onClick={() => onOpen("subscriptions", { status: "active" })}>See all subscriptions</button>}>
        {s.renewing.length === 0 ? (
          <p className="text-sm text-[#ADA5D6]">No renewals this week.</p>
        ) : (
          <ul className="divide-y divide-white/5">
            {s.renewing.map((r) => (
              <li key={r.uid} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
                <span className="flex-1 min-w-[160px] text-sm text-white">{r.displayName || r.email}</span>
                <Badge tone={r.plan === "family" ? "yellow" : "orange"}>{PLAN_LABEL[r.plan]}</Badge>
                <span className="text-sm text-[#CFC9EE] tabular-nums w-24 text-right">{money(r.amount, r.currency || "USD")}</span>
                <span className="text-sm text-[#ADA5D6] w-28 text-right">{dateStr(r.currentPeriodEnd)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  );
};

export default Overview;
