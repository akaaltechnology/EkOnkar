# Glyphi admin portal and payments: setup

The admin portal is at **/admin.html** on the same website as the app
(for example `https://glyphi.app/admin.html`). Add `?demo=1` to try it with
made-up data, without signing in.

| Section | What it does |
| --- | --- |
| Overview | Monthly revenue, paying families, plan split, how families pay, renewals this week |
| Subscriptions | Every account and its plan. Filter by plan, status, provider, test/live, monthly/yearly, country and dates. Export to CSV. Open an account to see its history or change its plan by hand |
| Voice studio | Record each letter and word in your own voice (or your daughter's). Silence is trimmed and the volume evened out. Approved recordings play in the app instead of the phone's robot voice |
| Words & pictures | Add words in any of the 12 languages with an emoji or your own picture. "Live" words appear in the app straight away (Picture game), no app update needed. Import many at once from CSV |
| What's new | Short messages shown once at the top of the app, to everyone, free players or paying families |
| Payments (owners only) | Switch between **Test** and **Live**, turn Stripe and PayPal on or off, paste Payment Links and PayPal plan IDs |
| Team & activity | Owners and editors, and a log of every change |

Owners can do everything. Editors can manage words, pictures, messages and voice recordings, and change plans by hand.
**Recorders** only see the Voice studio. Their recordings wait until an owner or editor approves them
(Voice studio > Waiting for approval).

## Recording your daughter's voice

1. Ask her to open the app once on her phone and sign in (Google or email), so she has an account.
2. In the admin portal, Team & activity > Add by email: her email, role **Recorder**.
3. On her phone she opens `/admin.html`, signs in, and lands straight in the Voice studio. She taps the big
   orange button, says the word, taps again (it stops by itself after 3 seconds), listens, and taps **Keep it**.
   Every word is saved as she goes, so she can do 20 or 30 a day.
4. You open Voice studio > Waiting for approval, listen, and approve (one by one or "Approve all").
   Approved words play in the app straight away; words without a recording still use the phone's voice.

## 1. Deploy the database rules and server functions

The functions need the Firebase **Blaze** (pay as you go) plan.

```bash
npm install -g firebase-tools
firebase login
firebase use gen-lang-client-0699969687     # or your own project
firebase deploy --only firestore:rules
cd functions && npm install && cd ..
```

Set the secrets (you can enter test values first and add live ones later):

```bash
firebase functions:secrets:set STRIPE_TEST_SECRET_KEY       # sk_test_…
firebase functions:secrets:set STRIPE_TEST_WEBHOOK_SECRET   # whsec_… (test webhook)
firebase functions:secrets:set STRIPE_SECRET_KEY            # sk_live_… (or a placeholder until live)
firebase functions:secrets:set STRIPE_WEBHOOK_SECRET        # whsec_… (live webhook)
firebase functions:secrets:set STRIPE_PRICE_PLANS
#   {"price_TEST_premium_month":"daily_1","price_TEST_premium_year":"daily_1",
#    "price_TEST_family_month":"studio_3","price_TEST_family_year":"studio_3", …same for live prices}
firebase functions:secrets:set PAYPAL_CONFIG
#   {"sandbox":{"clientId":"…","secret":"…","webhookId":"…"},
#    "live":{"clientId":"…","secret":"…","webhookId":"…"},
#    "plans":{"P-SANDBOX…":"daily_1","P-SANDBOX…":"studio_3","P-LIVE…":"daily_1", …}}
firebase deploy --only functions
```

`daily_1` is Premium and `studio_3` is Family.

## 2. Make yourself the first owner

1. Open `/admin.html` and sign in with your Google account. It says "This account isn't an admin" and shows your user ID.
2. In the Firebase console, open **Firestore Database**, start a collection called `admins`, and add a document whose **ID is your user ID**, with the fields `role` = `owner` and `email` = your email.
3. Reload `/admin.html`. Add other people from **Team & activity** after that (they must sign in to the app once first).
4. In Team & activity, press **Sync now** once, so every existing account appears in Subscriptions. New accounts are added automatically.

## 3. Stripe (cards, Apple Pay, Google Pay)

Do this first in **Test mode** (the switch at the top of the Stripe Dashboard).

1. Create two products: Premium ($4.99/month, $34.99/year) and Family ($7.99/month, $59.99/year). Add a 7-day free trial to the yearly prices.
2. Create a **Payment Link** for each of the four prices. After payment, redirect to your site.
3. Add a webhook endpoint `https://us-central1-<project>.cloudfunctions.net/stripeWebhookTest` with the events checkout.session.completed, customer.subscription.updated, customer.subscription.deleted, invoice.payment_failed. Its signing secret is `STRIPE_TEST_WEBHOOK_SECRET`.
4. Turn on Apple Pay and Google Pay in Settings > Payment methods. For Apple Pay, add your domain in Settings > Payment method domains.
5. In the admin portal: Payments > Test > Stripe: switch it on and paste the four test links. Save.
6. Repeat in live mode later, using the `stripeWebhook` endpoint and the Live fields.

## 4. PayPal

1. At developer.paypal.com create a **sandbox** app (Apps & Credentials). Copy its client ID and secret.
2. In the sandbox, create a product and four subscription plans with the same prices. Copy the plan IDs (P-…).
3. Add a webhook to the app: `https://us-central1-<project>.cloudfunctions.net/paypalWebhookTest`, with all BILLING.SUBSCRIPTION events and PAYMENT.SALE.COMPLETED. Copy the webhook ID.
4. Put the client ID, secret, webhook ID and plan map in the `PAYPAL_CONFIG` secret (above) and redeploy the functions.
5. In the admin portal: Payments > Test > PayPal: switch it on, paste the client ID and plan IDs. Save.
6. For live, do the same with your PayPal **business** account's live app and `paypalWebhook`.

## 5. Test, then go live

- With **Test** mode selected, the app shows a "Test mode" note and uses Stripe test cards (4242 4242 4242 4242) and PayPal sandbox buyers. Test subscriptions appear in Subscriptions with a yellow **Test** tag and are left out of the revenue numbers.
- Check: buy each plan, see the plan switch on in the app within a minute, cancel in Stripe/PayPal, see it go back to Free.
- When happy, fill in the **Live** fields, choose **Live mode** and save. The Free limits apply as soon as any way to pay is set up for the selected mode.

## How it fits together

- `config/payments` (Firestore, public, no secrets): mode and the public links/IDs. The app reads it live.
- `subscriptions/{uid}`: the subscriptions database. Only server functions write it.
- `contentWords`, `announcements`: words, pictures and messages. Admins write them; the app reads the live ones.
- `admins/{uid}`, `adminLog`: the team and the activity log.
- Plans can only change through the server functions (payment webhooks, or `adminSetPlan` from the portal), so nobody can give themselves Premium from the app.
- Pictures uploaded in the portal are shrunk to 256 px WebP and stored in the word itself, so no extra storage service is needed.
