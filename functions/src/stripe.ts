/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Stripe webhooks: one for live payments, one for test mode.
 * Apple Pay and Google Pay on the website go through Stripe Checkout, so they
 * arrive here too (turn them on in Stripe > Settings > Payment methods).
 *
 * Secrets:
 *   STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET            (live: sk_live_…, whsec_…)
 *   STRIPE_TEST_SECRET_KEY, STRIPE_TEST_WEBHOOK_SECRET  (test: sk_test_…, whsec_…)
 *   STRIPE_PRICE_PLANS  {"price_…":"daily_1", "price_…":"studio_3", …} test and live prices together
 */
import { onRequest } from "firebase-functions/v2/https";
import { defineSecret } from "firebase-functions/params";
import { logger } from "firebase-functions";
import { getFirestore } from "firebase-admin/firestore";
import Stripe from "stripe";
import { Mode, Status, Tier, setPlan } from "./plans";

const LIVE_KEY = defineSecret("STRIPE_SECRET_KEY");
const LIVE_HOOK = defineSecret("STRIPE_WEBHOOK_SECRET");
const TEST_KEY = defineSecret("STRIPE_TEST_SECRET_KEY");
const TEST_HOOK = defineSecret("STRIPE_TEST_WEBHOOK_SECRET");
const PRICE_PLANS = defineSecret("STRIPE_PRICE_PLANS");

async function uidForCustomer(customerId: string): Promise<string | null> {
  const snap = await getFirestore().collectionGroup("private").where("stripeCustomerId", "==", customerId).limit(1).get();
  return snap.empty ? null : snap.docs[0].ref.parent.parent!.id;
}

function statusOf(s: Stripe.Subscription.Status): Status {
  if (s === "active") return "active";
  if (s === "trialing") return "trialing";
  if (s === "past_due" || s === "unpaid" || s === "paused" || s === "incomplete") return "paused";
  return "cancelled";
}

/** Renewal date; newer Stripe API versions keep it on the subscription item. */
function periodEndOf(sub: Stripe.Subscription): number | undefined {
  const a = (sub as unknown as { current_period_end?: number }).current_period_end;
  const b = (sub.items.data[0] as unknown as { current_period_end?: number } | undefined)?.current_period_end;
  return a ?? b;
}

function priceInfo(price: Stripe.Price | null | undefined) {
  return {
    interval: (price?.recurring?.interval === "year" ? "year" : price?.recurring?.interval === "month" ? "month" : null) as
      | "month" | "year" | null,
    amount: price?.unit_amount ?? null,
    currency: price?.currency ?? null,
  };
}

function makeWebhook(mode: Mode) {
  const key = mode === "live" ? LIVE_KEY : TEST_KEY;
  const hook = mode === "live" ? LIVE_HOOK : TEST_HOOK;
  return onRequest({ secrets: [key, hook, PRICE_PLANS], cors: false }, async (req, res) => {
    if (req.method !== "POST") {
      res.status(405).send("Method not allowed");
      return;
    }
    const stripe = new Stripe(key.value());
    let event: Stripe.Event;
    try {
      event = stripe.webhooks.constructEvent(req.rawBody, req.headers["stripe-signature"] as string, hook.value());
    } catch (err) {
      logger.warn("Bad Stripe signature", { mode, err: String(err) });
      res.status(400).send("Invalid signature");
      return;
    }
    const plans = JSON.parse(PRICE_PLANS.value() || "{}") as Record<string, Tier>;
    const tierFor = (priceId?: string | null): Tier | null => (priceId && plans[priceId]) || null;

    try {
      switch (event.type) {
        case "checkout.session.completed": {
          const session = event.data.object as Stripe.Checkout.Session;
          const uid = session.client_reference_id;
          if (!uid) {
            logger.warn("Checkout without client_reference_id", { id: session.id });
            break;
          }
          const items = await stripe.checkout.sessions.listLineItems(session.id, { limit: 5 });
          const price = items.data[0]?.price;
          const tier = tierFor(price?.id);
          if (!tier) {
            logger.error("Unknown price, add it to STRIPE_PRICE_PLANS", { price: price?.id });
            break;
          }
          let status: Status = "active";
          let periodEnd: Date | null = null;
          if (session.subscription) {
            const sub = await stripe.subscriptions.retrieve(session.subscription as string);
            status = statusOf(sub.status);
            const end = periodEndOf(sub);
            periodEnd = end ? new Date(end * 1000) : null;
          }
          await setPlan(uid, tier, status, {
            provider: "stripe", mode, ...priceInfo(price),
            email: session.customer_details?.email ?? null,
            country: session.customer_details?.address?.country ?? null,
            customerRef: (session.customer as string) ?? null,
            providerRef: (session.subscription as string) ?? null,
            currentPeriodEnd: periodEnd,
          });
          break;
        }
        case "customer.subscription.updated":
        case "customer.subscription.deleted": {
          const sub = event.data.object as Stripe.Subscription;
          const uid = await uidForCustomer(sub.customer as string);
          if (!uid) break;
          const price = sub.items.data[0]?.price;
          const status: Status = event.type === "customer.subscription.deleted" ? "cancelled" : statusOf(sub.status);
          const tier = status === "cancelled" ? "free" : tierFor(price?.id) ?? "free";
          const end = periodEndOf(sub);
          await setPlan(uid, tier, status, {
            provider: "stripe", mode, ...priceInfo(price),
            providerRef: sub.id, customerRef: sub.customer as string,
            currentPeriodEnd: end ? new Date(end * 1000) : null,
            cancelAtPeriodEnd: sub.cancel_at_period_end,
          });
          break;
        }
        case "invoice.payment_failed": {
          const inv = event.data.object as Stripe.Invoice;
          const uid = inv.customer ? await uidForCustomer(inv.customer as string) : null;
          if (uid) {
            const cur = (await getFirestore().collection("subscriptions").doc(uid).get()).data();
            await setPlan(uid, (cur?.tier as Tier) || "free", "paused", { provider: "stripe", mode, note: "Payment failed" });
          }
          break;
        }
        default:
          break;
      }
      res.json({ received: true });
    } catch (err) {
      logger.error("Stripe webhook failed", { mode, err: String(err) });
      res.status(500).send("Webhook error");
    }
  });
}

/** Live payments: add https://<region>-<project>.cloudfunctions.net/stripeWebhook in Stripe (live mode). */
export const stripeWebhook = makeWebhook("live");
/** Test mode: add …/stripeWebhookTest in Stripe with "Test mode" switched on. */
export const stripeWebhookTest = makeWebhook("test");
