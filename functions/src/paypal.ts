/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * PayPal subscriptions: one webhook for live, one for the sandbox (test mode).
 * The app passes the user's ID as custom_id when the subscription is created.
 *
 * Secret PAYPAL_CONFIG (JSON):
 * {
 *   "live":    { "clientId": "…", "secret": "…", "webhookId": "…" },
 *   "sandbox": { "clientId": "…", "secret": "…", "webhookId": "…" },
 *   "plans":   { "P-LIVEPREMIUMMONTH": "daily_1", "P-SANDBOXFAMILYYEAR": "studio_3", … }
 * }
 */
import { onRequest } from "firebase-functions/v2/https";
import { defineSecret } from "firebase-functions/params";
import { logger } from "firebase-functions";
import { getFirestore } from "firebase-admin/firestore";
import { Mode, Status, Tier, setPlan } from "./plans";

const PAYPAL_CONFIG = defineSecret("PAYPAL_CONFIG");

interface Creds { clientId: string; secret: string; webhookId: string }

const apiBase = (mode: Mode) => (mode === "live" ? "https://api-m.paypal.com" : "https://api-m.sandbox.paypal.com");

async function accessToken(mode: Mode, c: Creds): Promise<string> {
  const r = await fetch(`${apiBase(mode)}/v1/oauth2/token`, {
    method: "POST",
    headers: {
      Authorization: "Basic " + Buffer.from(`${c.clientId}:${c.secret}`).toString("base64"),
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: "grant_type=client_credentials",
  });
  if (!r.ok) throw new Error(`PayPal token ${r.status}`);
  return ((await r.json()) as { access_token: string }).access_token;
}

async function verify(mode: Mode, c: Creds, headers: Record<string, unknown>, event: unknown): Promise<boolean> {
  const token = await accessToken(mode, c);
  const h = (n: string) => headers[n] as string;
  const r = await fetch(`${apiBase(mode)}/v1/notifications/verify-webhook-signature`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      auth_algo: h("paypal-auth-algo"),
      cert_url: h("paypal-cert-url"),
      transmission_id: h("paypal-transmission-id"),
      transmission_sig: h("paypal-transmission-sig"),
      transmission_time: h("paypal-transmission-time"),
      webhook_id: c.webhookId,
      webhook_event: event,
    }),
  });
  if (!r.ok) return false;
  return ((await r.json()) as { verification_status: string }).verification_status === "SUCCESS";
}

async function planDetails(mode: Mode, c: Creds, planId: string) {
  try {
    const token = await accessToken(mode, c);
    const r = await fetch(`${apiBase(mode)}/v1/billing/plans/${planId}`, { headers: { Authorization: `Bearer ${token}` } });
    if (!r.ok) return {};
    const plan = (await r.json()) as {
      billing_cycles?: { tenure_type: string; frequency: { interval_unit: string }; pricing_scheme?: { fixed_price?: { value: string; currency_code: string } } }[];
    };
    const regular = plan.billing_cycles?.find((b) => b.tenure_type === "REGULAR");
    const price = regular?.pricing_scheme?.fixed_price;
    return {
      interval: (regular?.frequency.interval_unit === "YEAR" ? "year" : "month") as "month" | "year",
      amount: price ? Math.round(parseFloat(price.value) * 100) : null,
      currency: price?.currency_code ?? null,
    };
  } catch {
    return {};
  }
}

function makeWebhook(mode: Mode) {
  return onRequest({ secrets: [PAYPAL_CONFIG], cors: false }, async (req, res) => {
    if (req.method !== "POST") {
      res.status(405).send("Method not allowed");
      return;
    }
    const cfg = JSON.parse(PAYPAL_CONFIG.value() || "{}");
    const creds: Creds | undefined = cfg[mode === "live" ? "live" : "sandbox"];
    const plans = (cfg.plans || {}) as Record<string, Tier>;
    if (!creds) {
      res.status(500).send("PayPal not configured");
      return;
    }
    const event = req.body as { event_type: string; resource: Record<string, any> };
    try {
      if (!(await verify(mode, creds, req.headers as Record<string, unknown>, event))) {
        logger.warn("PayPal signature check failed", { mode });
        res.status(400).send("Invalid signature");
        return;
      }
      const r = event.resource || {};
      // Subscription events carry the subscription itself; payment events point to it.
      const subId: string | undefined = r.billing_agreement_id || (event.event_type.startsWith("BILLING.SUBSCRIPTION") ? r.id : undefined);
      let uid: string | undefined = r.custom_id;
      if (!uid && subId) {
        const snap = await getFirestore().collectionGroup("private").where("paypalSubscriptionId", "==", subId).limit(1).get();
        uid = snap.empty ? undefined : snap.docs[0].ref.parent.parent!.id;
      }
      if (!uid) {
        logger.warn("PayPal event without a user", { type: event.event_type });
        res.json({ received: true });
        return;
      }
      const tier: Tier = (r.plan_id && plans[r.plan_id]) || "free";
      const statusMap: Record<string, Status> = {
        "BILLING.SUBSCRIPTION.ACTIVATED": "active",
        "BILLING.SUBSCRIPTION.RE-ACTIVATED": "active",
        "BILLING.SUBSCRIPTION.UPDATED": "active",
        "BILLING.SUBSCRIPTION.SUSPENDED": "paused",
        "BILLING.SUBSCRIPTION.PAYMENT.FAILED": "paused",
        "BILLING.SUBSCRIPTION.CANCELLED": "cancelled",
        "BILLING.SUBSCRIPTION.EXPIRED": "cancelled",
      };
      const status = statusMap[event.event_type];
      if (status) {
        const details = r.plan_id ? await planDetails(mode, creds, r.plan_id) : {};
        await setPlan(uid, status === "cancelled" ? "free" : tier, status, {
          provider: "paypal", mode, ...details,
          email: r.subscriber?.email_address ?? null,
          country: r.subscriber?.shipping_address?.address?.country_code ?? null,
          providerRef: subId ?? null,
          currentPeriodEnd: r.billing_info?.next_billing_time ? new Date(r.billing_info.next_billing_time) : null,
        });
      }
      res.json({ received: true });
    } catch (err) {
      logger.error("PayPal webhook failed", { mode, err: String(err) });
      res.status(500).send("Webhook error");
    }
  });
}

export const paypalWebhook = makeWebhook("live");
export const paypalWebhookTest = makeWebhook("test");
