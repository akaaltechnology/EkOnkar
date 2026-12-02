# EkOnkar go-live checklist

Everything in the app is built. These steps need your accounts, so only you can do them. Do them in order.

## 1. Merge the code (5 minutes)
- [ ] On GitHub, merge **PR #3**. It also contains PR #2, which will then show as merged.

## 2. Put the site on SiteGround (15 minutes)
- [ ] SiteGround → Site Tools → Security → SSL Manager: install the free Let's Encrypt certificate for your domain.
- [ ] On your computer: `ssh-keygen -t ed25519 -f sg_deploy -N ""`
- [ ] SiteGround → Site Tools → Devs → SSH Keys Manager → **Import**: paste the contents of `sg_deploy.pub`. Then ⋮ → **SSH Credentials** shows the hostname and username (port 18765).
- [ ] GitHub → Settings → Secrets and variables → Actions, add:
  - `SG_HOST`: the hostname
  - `SG_USER`: the username
  - `SG_SSH_KEY`: the contents of `sg_deploy`
  - `SG_PATH`: `www/YOURDOMAIN/public_html`
- [ ] GitHub → Actions → **Deploy to SiteGround** → Run workflow.

## 3. Firebase (20 minutes, needs the Blaze pay-as-you-go plan for the payment function)
- [ ] Firebase Console → Authentication → Settings → **Authorized domains**: add your domain and `www.` your domain.
- [ ] Install the tools: `npm install -g firebase-tools`, then `firebase login`.
- [ ] From the project folder: `firebase deploy --only firestore`
  - This deploys the new security rules: paid plans can only be set by the payment server, and certificates go into the registry.
  - It also deploys the index the payment server needs.

## 4. Stripe payments (30 minutes)
- [ ] Create a Stripe account (Canada) and finish business verification.
- [ ] Products → create **Premium** ($4.99 monthly and $34.99 yearly) and **Family** ($7.99 monthly and $59.99 yearly), each as a recurring price.
- [ ] Create a **Payment Link** for each of the 4 prices. Under "After payment", redirect to your site.
- [ ] Add the 4 links as GitHub secrets:
  - `VITE_CHECKOUT_PREMIUM_MONTHLY`
  - `VITE_CHECKOUT_PREMIUM_YEARLY`
  - `VITE_CHECKOUT_FAMILY_MONTHLY`
  - `VITE_CHECKOUT_FAMILY_YEARLY`

  Then re-run the deploy.
- [ ] Set the payment server's secrets (from the project folder):
  ```
  firebase functions:secrets:set STRIPE_SECRET_KEY
  firebase functions:secrets:set STRIPE_PRICE_PLANS
  ```
  `STRIPE_PRICE_PLANS` maps your 4 Stripe price IDs to plans, for example:
  `{"price_AAA":"daily_1","price_BBB":"daily_1","price_CCC":"studio_3","price_DDD":"studio_3"}`
  (`daily_1` = Premium, `studio_3` = Family).
- [ ] `firebase deploy --only functions`. Copy the printed URL of `stripeWebhook`.
- [ ] Stripe → Developers → Webhooks → **Add endpoint** with that URL. Choose these events:
  - `checkout.session.completed`
  - `customer.subscription.updated`
  - `customer.subscription.deleted`
  - `invoice.payment_failed`
- [ ] Copy the endpoint's signing secret, then:
  - run `firebase functions:secrets:set STRIPE_WEBHOOK_SECRET`
  - run `firebase deploy --only functions` again
- [ ] Test in Stripe **test mode** with card 4242 4242 4242 4242. The account should switch to Premium within seconds.

## 5. Content review (before marketing)
- [ ] Send the files in `review/` to native speakers (Punjabi and Hindi first). Each row has "Correct? (Y/N)" and "Correction" columns.
- [ ] Send the corrections back, and they'll be applied to the word lists.

## 6. Nice to have next
- Recorded native-speaker audio for every word (Punjabi first)
- Android and iPhone apps (Capacitor) using store in-app purchases
- Teacher dashboard, school rosters (Clever, ClassLink or Edlink) and LTI for school learning systems
