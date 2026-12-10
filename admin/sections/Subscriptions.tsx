/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * The subscriptions database: every account and its plan, with filters,
 * sorting, CSV export and manual plan changes.
 */
import React, { useEffect, useMemo, useState } from "react";
import { Download, Filter, Search, X } from "lucide-react";
import { Badge, Button, Card, Drawer, Empty, Field, cx, dateStr, dateTimeStr, money, useToast } from "../ui";
import {
  AdminData, HistoryRow, PLAN_LABEL, PROVIDER_LABEL, Plan, Provider, SubStatus, SubscriptionRow, TIER_OF_PLAN,
} from "../types";

export interface Filters {
  q: string;
  plan: "" | Plan;
  status: "" | SubStatus;
  provider: "" | Provider;
  mode: "" | "test" | "live";
  interval: "" | "month" | "year";
  country: string;
  from: string;
  to: string;
  dateField: "startedAt" | "updatedAt" | "createdAt" | "currentPeriodEnd";
}
export const EMPTY_FILTERS: Filters = { q: "", plan: "", status: "", provider: "", mode: "", interval: "", country: "", from: "", to: "", dateField: "updatedAt" };

const STATUS_TONE: Record<SubStatus, "green" | "blue" | "yellow" | "red"> = { active: "green", trialing: "blue", paused: "yellow", cancelled: "red" };
const STATUS_LABEL: Record<SubStatus, string> = { active: "Active", trialing: "Trial", paused: "Paused", cancelled: "Cancelled" };
const PLAN_TONE: Record<Plan, "grey" | "orange" | "yellow"> = { free: "grey", premium: "orange", family: "yellow" };

type SortKey = "name" | "plan" | "status" | "amount" | "startedAt" | "updatedAt" | "currentPeriodEnd";

export function applyFilters(rows: SubscriptionRow[], f: Filters): SubscriptionRow[] {
  const q = f.q.trim().toLowerCase();
  const from = f.from ? Date.parse(f.from) : null;
  const to = f.to ? Date.parse(f.to) + 86400000 : null;
  return rows.filter((r) => {
    if (q && !`${r.email || ""} ${r.displayName || ""} ${r.uid} ${r.providerRef || ""}`.toLowerCase().includes(q)) return false;
    if (f.plan && r.plan !== f.plan) return false;
    if (f.status && r.status !== f.status) return false;
    if (f.provider && r.provider !== f.provider) return false;
    if (f.mode && r.mode !== f.mode) return false;
    if (f.interval && r.interval !== f.interval) return false;
    if (f.country && (r.country || "").toUpperCase() !== f.country.toUpperCase()) return false;
    const d = r[f.dateField];
    if (from && (!d || d < from)) return false;
    if (to && (!d || d >= to)) return false;
    return true;
  });
}

function toCsv(rows: SubscriptionRow[]): string {
  const cols: (keyof SubscriptionRow)[] = ["uid", "email", "displayName", "plan", "status", "provider", "mode", "interval", "amount", "currency", "country", "providerRef", "startedAt", "currentPeriodEnd", "updatedAt", "createdAt", "note"];
  const esc = (v: unknown) => {
    let s = v == null ? "" : String(v);
    if (/^[=+\-@]/.test(s)) s = "'" + s; // stop spreadsheet formulas
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const fmt = (k: keyof SubscriptionRow, v: unknown) =>
    k === "amount" && typeof v === "number" ? (v / 100).toFixed(2) : ["startedAt", "currentPeriodEnd", "updatedAt", "createdAt"].includes(k) && v ? new Date(v as number).toISOString() : v;
  return [cols.join(","), ...rows.map((r) => cols.map((c) => esc(fmt(c, r[c]))).join(","))].join("\n");
}

const SubscriptionDetail: React.FC<{ row: SubscriptionRow; data: AdminData; onClose: () => void; onChanged: () => void }> = ({ row, data, onClose, onChanged }) => {
  const toast = useToast();
  const [history, setHistory] = useState<HistoryRow[] | null>(null);
  const [plan, setPlan] = useState<Plan>(row.plan);
  const [status, setStatus] = useState<SubStatus>(row.status);
  const [until, setUntil] = useState("");
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    data.history(row.uid).then(setHistory, () => setHistory([]));
  }, [data, row.uid]);

  const save = async () => {
    if (row.provider === "stripe" || row.provider === "paypal") {
      if (!confirm(`${row.displayName || row.email} pays through ${PROVIDER_LABEL[row.provider]}. Changing the plan here does not change or cancel their ${PROVIDER_LABEL[row.provider]} billing. Continue?`)) return;
    }
    setBusy(true);
    try {
      await data.setPlan(row.uid, TIER_OF_PLAN[plan], status, note.trim(), until || null);
      toast("Plan updated");
      onChanged();
      onClose();
    } catch (e) {
      toast((e as Error).message || "Couldn't update the plan", "err");
    } finally {
      setBusy(false);
    }
  };

  const facts: [string, React.ReactNode][] = [
    ["Email", row.email || "—"],
    ["Plan", <Badge tone={PLAN_TONE[row.plan]}>{PLAN_LABEL[row.plan]}</Badge>],
    ["Status", <span className="flex flex-wrap gap-1"><Badge tone={STATUS_TONE[row.status]}>{STATUS_LABEL[row.status]}</Badge>{row.cancelAtPeriodEnd && <Badge tone="red">Cancels at period end</Badge>}</span>],
    ["Paid with", `${PROVIDER_LABEL[row.provider]}${row.mode === "test" ? " (test mode)" : ""}`],
    ["Price", row.amount != null ? `${money(row.amount, row.currency || "USD")} / ${row.interval === "year" ? "year" : row.interval === "month" ? "month" : "—"}` : "—"],
    ["Country", row.country || "—"],
    ["Started", dateStr(row.startedAt)],
    ["Renews / ends", dateStr(row.currentPeriodEnd)],
    ["Account created", dateStr(row.createdAt)],
    ["Provider ID", <code className="text-xs break-all">{row.providerRef || "—"}</code>],
    ["User ID", <code className="text-xs break-all">{row.uid}</code>],
  ];
  if (row.note) facts.push(["Note", row.note]);

  return (
    <Drawer title={row.displayName || row.email || row.uid} onClose={onClose}>
      <dl className="grid grid-cols-[120px_1fr] gap-x-3 gap-y-2 text-sm">
        {facts.map(([k, v]) => (
          <React.Fragment key={k}>
            <dt className="text-[#ADA5D6]">{k}</dt>
            <dd className="text-white min-w-0">{v}</dd>
          </React.Fragment>
        ))}
      </dl>

      <Card title="Change plan by hand" desc="For gifts, school pilots, refunds or fixing a mistake. Recorded in the activity log.">
        <div className="grid sm:grid-cols-2 gap-3">
          <Field label="Plan">
            <select className="adm-input" value={plan} onChange={(e) => setPlan(e.target.value as Plan)}>
              <option value="free">Free</option>
              <option value="premium">Premium</option>
              <option value="family">Family</option>
            </select>
          </Field>
          <Field label="Status">
            <select className="adm-input" value={status} onChange={(e) => setStatus(e.target.value as SubStatus)}>
              <option value="active">Active</option>
              <option value="trialing">Trial</option>
              <option value="paused">Paused</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </Field>
          <Field label="Until (optional)" hint="Shown as the end date. It doesn't switch off by itself.">
            <input type="date" className="adm-input" value={until} onChange={(e) => setUntil(e.target.value)} />
          </Field>
          <Field label="Reason">
            <input className="adm-input" maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. School pilot, term 1" />
          </Field>
        </div>
        <div className="mt-3 flex justify-end">
          <Button kind="primary" disabled={busy || (plan === row.plan && status === row.status && !note && !until)} onClick={save}>
            {busy ? "Saving…" : "Save plan"}
          </Button>
        </div>
      </Card>

      <div>
        <h3 className="text-sm font-bold text-white mb-2">History</h3>
        {history === null ? (
          <p className="text-sm text-[#ADA5D6]">Loading…</p>
        ) : history.length === 0 ? (
          <p className="text-sm text-[#ADA5D6]">No plan changes yet.</p>
        ) : (
          <ol className="space-y-2">
            {history.map((h, i) => (
              <li key={i} className="flex flex-wrap items-center gap-2 text-sm">
                <span className="text-[#ADA5D6] w-32">{dateTimeStr(h.at)}</span>
                <Badge tone={h.tier === "free" ? "grey" : h.tier === "daily_1" ? "orange" : "yellow"}>{h.tier === "free" ? "Free" : h.tier === "daily_1" ? "Premium" : "Family"}</Badge>
                <Badge tone={STATUS_TONE[h.status] || "grey"}>{STATUS_LABEL[h.status] || h.status}</Badge>
                <span className="text-[#CFC9EE]">{PROVIDER_LABEL[h.provider] || h.provider}</span>
                {h.note && <span className="text-[#ADA5D6]">· {h.note}</span>}
              </li>
            ))}
          </ol>
        )}
      </div>
    </Drawer>
  );
};

const Subscriptions: React.FC<{ rows: SubscriptionRow[]; data: AdminData; initial?: Partial<Filters>; onReload: () => void; loading: boolean }> = ({
  rows, data, initial, onReload, loading,
}) => {
  const [f, setF] = useState<Filters>({ ...EMPTY_FILTERS, ...initial });
  const [showMore, setShowMore] = useState(false);
  const [sort, setSort] = useState<{ key: SortKey; dir: 1 | -1 }>({ key: "updatedAt", dir: -1 });
  const [page, setPage] = useState(0);
  const [open, setOpen] = useState<SubscriptionRow | null>(null);
  const PER = 25;

  useEffect(() => setF({ ...EMPTY_FILTERS, ...initial }), [initial]);
  useEffect(() => setPage(0), [f, sort]);

  const countries = useMemo(() => [...new Set(rows.map((r) => r.country).filter(Boolean) as string[])].sort(), [rows]);
  const filtered = useMemo(() => {
    const out = applyFilters(rows, f);
    const val = (r: SubscriptionRow): string | number => {
      switch (sort.key) {
        case "name": return (r.displayName || r.email || "").toLowerCase();
        case "plan": return ["free", "premium", "family"].indexOf(r.plan);
        case "status": return r.status;
        case "amount": return r.amount || 0;
        default: return r[sort.key] || 0;
      }
    };
    return out.sort((a, b) => (val(a) > val(b) ? 1 : val(a) < val(b) ? -1 : 0) * sort.dir);
  }, [rows, f, sort]);
  const shown = filtered.slice(page * PER, page * PER + PER);
  const pages = Math.max(1, Math.ceil(filtered.length / PER));
  const active = (Object.keys(EMPTY_FILTERS) as (keyof Filters)[]).filter((k) => k !== "dateField" && f[k] !== EMPTY_FILTERS[k]).length;

  const set = <K extends keyof Filters>(k: K, v: Filters[K]) => setF((x) => ({ ...x, [k]: v }));
  const exportCsv = () => {
    const blob = new Blob(["﻿" + toCsv(filtered)], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `glyphi-subscriptions-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  };
  const Th: React.FC<{ k?: SortKey; children: React.ReactNode; right?: boolean }> = ({ k, children, right }) => (
    <th className={cx("px-3 py-2.5", right ? "text-right" : "text-left")}>
      {k ? (
        <button type="button" onClick={() => setSort((s) => ({ key: k, dir: s.key === k ? (s.dir === 1 ? -1 : 1) : -1 }))} className="inline-flex items-center gap-1 uppercase tracking-[0.04em] hover:text-white">
          {children}
          {sort.key === k && <span aria-hidden="true">{sort.dir === 1 ? "▲" : "▼"}</span>}
        </button>
      ) : (
        children
      )}
    </th>
  );

  return (
    <div className="space-y-4">
      <Card>
        <div className="flex flex-wrap gap-2 items-center">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#8F88BD]" />
            <input className="adm-input !pl-9" placeholder="Search name, email, user or payment ID" value={f.q} onChange={(e) => set("q", e.target.value)} aria-label="Search subscriptions" />
          </div>
          <select className="adm-input !w-auto" value={f.plan} onChange={(e) => set("plan", e.target.value as Filters["plan"])} aria-label="Plan">
            <option value="">All plans</option>
            <option value="free">Free</option>
            <option value="premium">Premium</option>
            <option value="family">Family</option>
          </select>
          <select className="adm-input !w-auto" value={f.status} onChange={(e) => set("status", e.target.value as Filters["status"])} aria-label="Status">
            <option value="">Any status</option>
            <option value="active">Active</option>
            <option value="trialing">Trial</option>
            <option value="paused">Paused</option>
            <option value="cancelled">Cancelled</option>
          </select>
          <Button kind="soft" icon={<Filter className="w-4 h-4" />} onClick={() => setShowMore((v) => !v)} aria-expanded={showMore}>
            More filters{active > 2 ? ` (${active})` : ""}
          </Button>
          {active > 0 && (
            <Button kind="ghost" icon={<X className="w-4 h-4" />} onClick={() => setF(EMPTY_FILTERS)}>
              Clear
            </Button>
          )}
        </div>
        {showMore && (
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3 mt-3">
            <Field label="Paid with">
              <select className="adm-input" value={f.provider} onChange={(e) => set("provider", e.target.value as Filters["provider"])}>
                <option value="">Any</option>
                {(["stripe", "paypal", "apple", "google", "manual", "none"] as Provider[]).map((p) => (
                  <option key={p} value={p}>{p === "none" ? "Nothing (Free)" : PROVIDER_LABEL[p]}</option>
                ))}
              </select>
            </Field>
            <Field label="Mode">
              <select className="adm-input" value={f.mode} onChange={(e) => set("mode", e.target.value as Filters["mode"])}>
                <option value="">Any</option>
                <option value="live">Live only</option>
                <option value="test">Test only</option>
              </select>
            </Field>
            <Field label="Billing">
              <select className="adm-input" value={f.interval} onChange={(e) => set("interval", e.target.value as Filters["interval"])}>
                <option value="">Any</option>
                <option value="month">Monthly</option>
                <option value="year">Yearly</option>
              </select>
            </Field>
            <Field label="Country">
              <select className="adm-input" value={f.country} onChange={(e) => set("country", e.target.value)}>
                <option value="">Any</option>
                {countries.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </Field>
            <Field label="Date">
              <select className="adm-input" value={f.dateField} onChange={(e) => set("dateField", e.target.value as Filters["dateField"])}>
                <option value="updatedAt">Last changed</option>
                <option value="startedAt">Started paying</option>
                <option value="createdAt">Account created</option>
                <option value="currentPeriodEnd">Renews / ends</option>
              </select>
            </Field>
            <Field label="From">
              <input type="date" className="adm-input" value={f.from} onChange={(e) => set("from", e.target.value)} />
            </Field>
            <Field label="To">
              <input type="date" className="adm-input" value={f.to} onChange={(e) => set("to", e.target.value)} />
            </Field>
          </div>
        )}
      </Card>

      <Card
        title={`${filtered.length} ${filtered.length === 1 ? "account" : "accounts"}`}
        desc={filtered.length !== rows.length ? `filtered from ${rows.length}` : undefined}
        actions={
          <>
            <Button kind="ghost" onClick={onReload} disabled={loading}>{loading ? "Loading…" : "Refresh"}</Button>
            <Button kind="soft" icon={<Download className="w-4 h-4" />} onClick={exportCsv} disabled={!filtered.length}>Export CSV</Button>
          </>
        }
      >
        {shown.length === 0 ? (
          <Empty>{loading ? "Loading subscriptions…" : "No accounts match these filters."}</Empty>
        ) : (
          <>
            {/* Table on wide screens */}
            <div className="hidden md:block overflow-x-auto adm-scroll -mx-2">
              <table className="adm-table w-full text-sm">
                <thead>
                  <tr>
                    <Th k="name">Name</Th>
                    <Th k="plan">Plan</Th>
                    <Th k="status">Status</Th>
                    <Th>Paid with</Th>
                    <Th k="amount" right>Price</Th>
                    <Th>Country</Th>
                    <Th k="startedAt">Started</Th>
                    <Th k="currentPeriodEnd">Renews</Th>
                  </tr>
                </thead>
                <tbody>
                  {shown.map((r) => (
                    <tr key={r.uid} className="cursor-pointer" onClick={() => setOpen(r)}>
                      <td className="px-3 py-2.5">
                        <button type="button" className="text-left" onClick={(e) => { e.stopPropagation(); setOpen(r); }}>
                          <span className="block font-semibold text-white">{r.displayName || "—"}</span>
                          <span className="block text-xs text-[#ADA5D6]">{r.email}</span>
                        </button>
                      </td>
                      <td className="px-3 py-2.5"><Badge tone={PLAN_TONE[r.plan]}>{PLAN_LABEL[r.plan]}</Badge></td>
                      <td className="px-3 py-2.5">
                        <span className="flex flex-wrap gap-1">
                          <Badge tone={STATUS_TONE[r.status]}>{STATUS_LABEL[r.status]}</Badge>
                          {r.mode === "test" && <Badge tone="yellow">Test</Badge>}
                        </span>
                      </td>
                      <td className="px-3 py-2.5 text-[#CFC9EE]">{PROVIDER_LABEL[r.provider]}</td>
                      <td className="px-3 py-2.5 text-right tabular-nums text-white">
                        {r.amount != null && r.plan !== "free" ? <>{money(r.amount, r.currency || "USD")}<span className="text-[#8F88BD]">/{r.interval === "year" ? "yr" : "mo"}</span></> : "—"}
                      </td>
                      <td className="px-3 py-2.5 text-[#CFC9EE]">{r.country || "—"}</td>
                      <td className="px-3 py-2.5 text-[#CFC9EE] whitespace-nowrap">{dateStr(r.startedAt)}</td>
                      <td className="px-3 py-2.5 text-[#CFC9EE] whitespace-nowrap">{dateStr(r.currentPeriodEnd)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {/* Cards on phones */}
            <ul className="md:hidden divide-y divide-white/5">
              {shown.map((r) => (
                <li key={r.uid}>
                  <button type="button" onClick={() => setOpen(r)} className="w-full text-left py-3 flex flex-col gap-1.5">
                    <span className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-white truncate">{r.displayName || r.email}</span>
                      <span className="text-sm tabular-nums text-white">{r.amount != null && r.plan !== "free" ? money(r.amount, r.currency || "USD") : ""}</span>
                    </span>
                    <span className="text-xs text-[#ADA5D6] truncate">{r.email}</span>
                    <span className="flex flex-wrap gap-1">
                      <Badge tone={PLAN_TONE[r.plan]}>{PLAN_LABEL[r.plan]}</Badge>
                      <Badge tone={STATUS_TONE[r.status]}>{STATUS_LABEL[r.status]}</Badge>
                      {r.provider !== "none" && <Badge>{PROVIDER_LABEL[r.provider]}</Badge>}
                      {r.mode === "test" && <Badge tone="yellow">Test</Badge>}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
            <div className="flex items-center justify-between gap-2 mt-3 text-sm text-[#ADA5D6]">
              <span>
                {page * PER + 1}–{Math.min(filtered.length, page * PER + PER)} of {filtered.length}
              </span>
              <span className="flex gap-2">
                <Button kind="soft" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>Previous</Button>
                <Button kind="soft" disabled={page >= pages - 1} onClick={() => setPage((p) => p + 1)}>Next</Button>
              </span>
            </div>
          </>
        )}
      </Card>
      {open && <SubscriptionDetail row={open} data={data} onClose={() => setOpen(null)} onChanged={onReload} />}
    </div>
  );
};

export default Subscriptions;
