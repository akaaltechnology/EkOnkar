/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Payment providers and test/live mode. Saved to Firestore config/payments,
 * which the app reads. Secret keys never go here: they stay in Firebase secrets.
 */
import React, { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Copy, ExternalLink, FlaskConical, Radio } from "lucide-react";
import { AdminData } from "../types";
import { Badge, Button, Card, Field, Toggle, cx, useToast } from "../ui";
import { PLAN_KEYS, PaymentsConfig, PlanKey, anyCheckout } from "../../utils/paymentsConfig";

const PLAN_LABELS: Record<PlanKey, string> = {
  premiumMonthly: "Premium · monthly ($4.99)",
  premiumYearly: "Premium · yearly ($34.99, 7-day trial)",
  familyMonthly: "Family · monthly ($7.99)",
  familyYearly: "Family · yearly ($59.99, 7-day trial)",
};

const stripeOk = (v: string | undefined, mode: "test" | "live") =>
  !v || (/^https:\/\/(buy\.stripe\.com|checkout\.stripe\.com)\/\S+$/.test(v) && (mode === "test" ? v.includes("/test_") : !v.includes("/test_")));
const paypalPlanOk = (v: string | undefined) => !v || /^P-[A-Z0-9]{10,}$/.test(v);

const Copyable: React.FC<{ text: string }> = ({ text }) => {
  const toast = useToast();
  return (
    <div className="flex items-center gap-2 rounded-xl bg-black/25 border border-white/10 px-3 py-2">
      <code className="flex-1 text-xs text-[#CFC9EE] break-all">{text}</code>
      <button type="button" aria-label="Copy" onClick={() => { navigator.clipboard?.writeText(text); toast("Copied"); }} className="p-1.5 rounded-lg text-[#ADA5D6] hover:text-white hover:bg-white/10">
        <Copy className="w-4 h-4" />
      </button>
    </div>
  );
};

const Payments: React.FC<{ data: AdminData }> = ({ data }) => {
  const toast = useToast();
  const [cfg, setCfg] = useState<PaymentsConfig | null>(null);
  const [saved, setSaved] = useState<string>("");
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<"test" | "live">("test");

  useEffect(() => {
    data.getPayments().then((c) => {
      setCfg(c);
      setSaved(JSON.stringify(c));
      setTab(c.mode);
    }, () => toast("Couldn't load payment settings", "err"));
  }, [data, toast]);

  if (!cfg) return <Card><p className="text-sm text-[#ADA5D6]">Loading payment settings…</p></Card>;

  const dirty = JSON.stringify(cfg) !== saved;
  const update = (fn: (c: PaymentsConfig) => void) => setCfg((c) => {
    const n: PaymentsConfig = JSON.parse(JSON.stringify(c));
    fn(n);
    return n;
  });
  const errors: string[] = [];
  (["test", "live"] as const).forEach((m) =>
    PLAN_KEYS.forEach((k) => {
      if (!stripeOk(cfg.stripe[m][k], m)) errors.push(`Stripe ${m} link for ${PLAN_LABELS[k].split(" (")[0]} doesn't look like a ${m === "test" ? "test (…/test_…)" : "live"} Stripe Payment Link.`);
      if (!paypalPlanOk(cfg.paypal[m][k])) errors.push(`PayPal ${m} plan ID for ${PLAN_LABELS[k].split(" (")[0]} should look like P-XXXXXXXXXXXX.`);
    })
  );
  const liveReady = anyCheckout({ ...cfg, mode: "live" });
  const testReady = anyCheckout({ ...cfg, mode: "test" });
  const hookBase = `https://us-central1-${data.projectId}.cloudfunctions.net`;

  const save = async () => {
    if (errors.length) {
      toast("Fix the highlighted fields first", "err");
      return;
    }
    if (JSON.parse(saved).mode !== cfg.mode && cfg.mode === "live") {
      if (!confirm("Switch to LIVE payments? Real cards and PayPal accounts will be charged, and the Free plan limits apply to everyone.")) return;
    }
    setBusy(true);
    try {
      await data.savePayments(cfg);
      setSaved(JSON.stringify(cfg));
      toast(`Saved. The app is now in ${cfg.mode === "live" ? "LIVE" : "TEST"} mode.`);
    } catch (e) {
      toast((e as Error).message || "Couldn't save", "err");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <Card title="Mode" desc="Test mode uses Stripe test cards and the PayPal sandbox, so nothing is charged. Switch to Live when you're ready to take real payments.">
        <div className="grid sm:grid-cols-2 gap-3">
          {(["test", "live"] as const).map((m) => (
            <button
              key={m}
              type="button"
              role="radio"
              aria-checked={cfg.mode === m}
              onClick={() => update((c) => { c.mode = m; })}
              className={cx(
                "text-left rounded-2xl border p-4 transition",
                cfg.mode === m ? (m === "live" ? "border-emerald-400 bg-emerald-500/10" : "border-amber-300 bg-amber-400/10") : "border-white/10 hover:border-white/25"
              )}
            >
              <span className="flex items-center gap-2 font-bold text-white">
                {m === "test" ? <FlaskConical className="w-5 h-5 text-amber-300" /> : <Radio className="w-5 h-5 text-emerald-300" />}
                {m === "test" ? "Test mode" : "Live mode"}
                {cfg.mode === m && <Badge tone={m === "live" ? "green" : "yellow"}>Selected</Badge>}
              </span>
              <span className="block text-sm text-[#ADA5D6] mt-1">
                {m === "test" ? (testReady ? "Ready: test links are set." : "Add test links below first.") : liveReady ? "Ready: live links are set." : "No live links yet. In live mode with no links, everything stays free."}
              </span>
            </button>
          ))}
        </div>
        {cfg.mode === "test" && (
          <Field label="Note for testers (optional)" className="mt-3" hint="Shown on the checkout screen in test mode.">
            <input className="adm-input" maxLength={200} value={cfg.testNote || ""} onChange={(e) => update((c) => { c.testNote = e.target.value; })} placeholder="Use card 4242 4242 4242 4242, any future date, any CVC." />
          </Field>
        )}
      </Card>

      <div className="flex items-center gap-2">
        <span className="text-sm font-semibold text-[#CFC9EE]">Editing settings for:</span>
        {(["test", "live"] as const).map((m) => (
          <button key={m} type="button" onClick={() => setTab(m)} className={cx("px-3 py-1.5 rounded-lg text-sm font-semibold", tab === m ? "bg-white/15 text-white" : "text-[#ADA5D6] hover:text-white")}>
            {m === "test" ? "Test" : "Live"}
          </button>
        ))}
      </div>

      <Card
        title={<span className="flex items-center gap-2">Stripe <span className="text-sm font-normal text-[#ADA5D6]">· cards, Apple Pay, Google Pay</span></span>}
        desc="Create a Payment Link for each price in Stripe (Product catalogue > Payment Links). Apple Pay and Google Pay appear on the Stripe checkout automatically once switched on in Stripe > Settings > Payment methods."
        actions={<Toggle on={cfg.stripe.enabled} onChange={(v) => update((c) => { c.stripe.enabled = v; })} label="Stripe on" />}
      >
        <div className="grid md:grid-cols-2 gap-3">
          {PLAN_KEYS.map((k) => {
            const v = cfg.stripe[tab][k] || "";
            const ok = stripeOk(v, tab);
            return (
              <Field key={k} label={PLAN_LABELS[k]} hint={!ok ? <span className="text-rose-300">{tab === "test" ? "Test links look like https://buy.stripe.com/test_…" : "Live links look like https://buy.stripe.com/… (without test_)"}</span> : undefined}>
                <div className="flex gap-2">
                  <input className={cx("adm-input", !ok && "!border-rose-400")} value={v} placeholder={tab === "test" ? "https://buy.stripe.com/test_…" : "https://buy.stripe.com/…"} onChange={(e) => update((c) => { c.stripe[tab][k] = e.target.value.trim(); })} />
                  {v && ok && (
                    <a href={v} target="_blank" rel="noopener noreferrer" className="shrink-0 grid place-items-center w-10 rounded-xl bg-white/8 border border-white/12 text-[#CFC9EE] hover:text-white" aria-label="Open checkout">
                      <ExternalLink className="w-4 h-4" />
                    </a>
                  )}
                </div>
              </Field>
            );
          })}
        </div>
        <div className="mt-4 space-y-1.5">
          <p className="text-xs font-semibold text-[#CFC9EE]">Webhook address to add in Stripe ({tab === "test" ? "with Test mode on" : "live mode"}):</p>
          <Copyable text={`${hookBase}/${tab === "test" ? "stripeWebhookTest" : "stripeWebhook"}`} />
          <p className="text-[11px] text-[#8F88BD]">Events: checkout.session.completed, customer.subscription.updated, customer.subscription.deleted, invoice.payment_failed.</p>
        </div>
      </Card>

      <Card
        title="PayPal"
        desc="Create a product and four subscription plans in PayPal (sandbox for test, your business account for live), then paste the client ID and plan IDs."
        actions={<Toggle on={cfg.paypal.enabled} onChange={(v) => update((c) => { c.paypal.enabled = v; })} label="PayPal on" />}
      >
        <Field label={tab === "test" ? "Sandbox client ID" : "Live client ID"} hint="From developer.paypal.com > Apps & Credentials. This ID is public; the secret goes in Firebase secrets only.">
          <input className="adm-input" value={cfg.paypal[tab].clientId || ""} onChange={(e) => update((c) => { c.paypal[tab].clientId = e.target.value.trim(); })} />
        </Field>
        <div className="grid md:grid-cols-2 gap-3 mt-3">
          {PLAN_KEYS.map((k) => {
            const v = cfg.paypal[tab][k] || "";
            const ok = paypalPlanOk(v);
            return (
              <Field key={k} label={PLAN_LABELS[k]} hint={!ok ? <span className="text-rose-300">Plan IDs look like P-1AB23456CD789012E</span> : undefined}>
                <input className={cx("adm-input", !ok && "!border-rose-400")} value={v} placeholder="P-…" onChange={(e) => update((c) => { c.paypal[tab][k] = e.target.value.trim(); })} />
              </Field>
            );
          })}
        </div>
        <div className="mt-4 space-y-1.5">
          <p className="text-xs font-semibold text-[#CFC9EE]">Webhook address to add in PayPal ({tab === "test" ? "sandbox app" : "live app"}):</p>
          <Copyable text={`${hookBase}/${tab === "test" ? "paypalWebhookTest" : "paypalWebhook"}`} />
          <p className="text-[11px] text-[#8F88BD]">Events: all BILLING.SUBSCRIPTION events and PAYMENT.SALE.COMPLETED.</p>
        </div>
      </Card>

      <Card title="Apple Pay and Google Pay" desc="On the website, both come through Stripe checkout; no extra setup in the app.">
        <ul className="text-sm text-[#CFC9EE] space-y-1.5 list-disc pl-5">
          <li>Stripe Dashboard &gt; Settings &gt; Payment methods: switch on Apple Pay and Google Pay.</li>
          <li>Apple Pay needs your domain verified in Stripe (Settings &gt; Payment method domains).</li>
          <li>In the App Store and Google Play versions, the stores require their own in-app purchases instead (see the store launch plan).</li>
        </ul>
      </Card>

      {errors.length > 0 && (
        <div className="rounded-2xl border border-rose-400/40 bg-rose-500/10 p-4 text-sm text-rose-100 space-y-1">
          <p className="flex items-center gap-2 font-semibold"><AlertTriangle className="w-4 h-4" /> Please check:</p>
          {errors.map((e) => <p key={e}>· {e}</p>)}
        </div>
      )}

      <div className="sticky bottom-3 z-10 flex justify-end">
        <div className="adm-glass rounded-2xl p-2 flex items-center gap-3">
          {!dirty ? (
            <span className="flex items-center gap-1.5 text-sm text-emerald-300 px-2"><CheckCircle2 className="w-4 h-4" /> All changes saved</span>
          ) : (
            <span className="text-sm text-amber-200 px-2">Unsaved changes</span>
          )}
          <Button kind="ghost" disabled={!dirty} onClick={() => setCfg(JSON.parse(saved))}>Undo</Button>
          <Button kind="primary" disabled={!dirty || busy} onClick={save}>{busy ? "Saving…" : "Save payment settings"}</Button>
        </div>
      </div>
    </div>
  );
};

export default Payments;
