/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Stripe → EkOnkar plan sync.
 *
 * Stripe calls this webhook after checkout and whenever a subscription
 * changes. It is the ONLY place that can switch an account to a paid plan
 * (Firestore rules stop the app from doing it), so nobody gets Premium or
 * Family without paying.
 *
 * Secrets (set once):
 *   firebase functions:secrets:set STRIPE_SECRET_KEY        (sk_live_… or sk_test_…)
 *   firebase functions:secrets:set STRIPE_WEBHOOK_SECRET    (whsec_… from the Stripe webhook page)
 * Price → plan mapping (Stripe price IDs of your 4 Payment Links):
 *   firebase functions:secrets:set STRIPE_PRICE_PLANS
 *   value e.g. {"price_123":"daily_1","price_456":"daily_1","price_789":"studio_3","price_abc":"studio_3"}
 */

import { onRequest } from "firebase-functions/v2/https";
import { defineSecret } from "firebase-functions/params";
import { logger } from "firebase-functions";
import { initializeApp } from "firebase-admin/app";
import { FieldValue, getFirestore } from "firebase-admin/firestore";
import Stripe from "stripe";

initializeApp();
const db = getFirestore();

const STRIPE_SECRET_KEY = defineSecret("STRIPE_SECRET_KEY");
const STRIPE_WEBHOOK_SECRET = defineSecret("STRIPE_WEBHOOK_SECRET");
const STRIPE_PRICE_PLANS = defineSecret("STRIPE_PRICE_PLANS");

type Tier = "free" | "daily_1" | "studio_3";
type Status = "active" | "paused" | "cancelled";

async function setPlan(uid: string, tier: Tier, status: Status, billing: Record<string, unknown>) {
  const userRef = db.collection("users").doc(uid);
  await userRef.collection("private").doc("security").set(
    { subscriptionTier: tier, subscriptionStatus: status, updatedAt: FieldValue.serverTimestamp() },
    { merge: true }
  );
  // Server-only billing record (clients cannot read or write it: no rule allows it).
  await userRef.collection("private").doc("billing").set(
    { ...billing, tier, status, updatedAt: FieldValue.serverTimestamp() },
    { merge: true }
  );
  logger.info("Plan updated", { uid, tier, status });
}

/** Finds our user from a Stripe customer (saved at checkout). */
async function uidForCustomer(customerId: string): Promise<string | null> {
  const snap = await db.collectionGroup("private").where("stripeCustomerId", "==", customerId).limit(1).get();
  return snap.empty ? null : snap.docs[0].ref.parent.parent!.id;
}

function tierForPrice(priceId: string | undefined, map: Record<string, Tier>): Tier | null {
  return priceId && map[priceId] ? map[priceId] : null;
}

export const stripeWebhook = onRequest(
  { secrets: [STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, STRIPE_PRICE_PLANS], cors: false },
  async (req, res) => {
    if (req.method !== "POST") {
      res.status(405).send("Method not allowed");
      return;
    }
    const stripe = new Stripe(STRIPE_SECRET_KEY.value());
    let event: Stripe.Event;
    try {
      event = stripe.webhooks.constructEvent(
        req.rawBody,
        req.headers["stripe-signature"] as string,
        STRIPE_WEBHOOK_SECRET.value()
      );
    } catch (err) {
      logger.warn("Bad Stripe signature", err);
      res.status(400).send("Invalid signature");
      return;
    }

    const priceMap = JSON.parse(STRIPE_PRICE_PLANS.value() || "{}") as Record<string, Tier>;

    try {
      switch (event.type) {
        case "checkout.session.completed": {
          const session = event.data.object as Stripe.Checkout.Session;
          const uid = session.client_reference_id; // set by the app on the Payment Link
          if (!uid) {
            logger.warn("Checkout without client_reference_id", { id: session.id });
            break;
          }
          const items = await stripe.checkout.sessions.listLineItems(session.id, { limit: 5 });
          const tier = tierForPrice(items.data[0]?.price?.id, priceMap);
          if (!tier) {
            logger.error("Unknown price — add it to STRIPE_PRICE_PLANS", { price: items.data[0]?.price?.id });
            break;
          }
          await setPlan(uid, tier, "active", {
            stripeCustomerId: session.customer,
            stripeSubscriptionId: session.subscription,
            email: session.customer_details?.email ?? null,
          });
          break;
        }
        case "customer.subscription.updated": {
          const sub = event.data.object as Stripe.Subscription;
          const uid = await uidForCustomer(sub.customer as string);
          if (!uid) break;
          const tier = tierForPrice(sub.items.data[0]?.price?.id, priceMap) ?? "free";
          const status: Status =
            sub.status === "active" || sub.status === "trialing"
              ? "active"
              : sub.status === "past_due" || sub.status === "unpaid" || sub.status === "paused"
              ? "paused"
              : "cancelled";
          await setPlan(uid, status === "cancelled" ? "free" : tier, status, { stripeSubscriptionId: sub.id });
          break;
        }
        case "customer.subscription.deleted": {
          const sub = event.data.object as Stripe.Subscription;
          const uid = await uidForCustomer(sub.customer as string);
          if (uid) await setPlan(uid, "free", "cancelled", { stripeSubscriptionId: sub.id });
          break;
        }
        case "invoice.payment_failed": {
          const inv = event.data.object as Stripe.Invoice;
          const uid = inv.customer ? await uidForCustomer(inv.customer as string) : null;
          if (uid) {
            await db.collection("users").doc(uid).collection("private").doc("security")
              .set({ subscriptionStatus: "paused", updatedAt: FieldValue.serverTimestamp() }, { merge: true });
          }
          break;
        }
        default:
          break;
      }
      res.json({ received: true });
    } catch (err) {
      logger.error("Webhook handling failed", err);
      res.status(500).send("Webhook error");
    }
  }
);
