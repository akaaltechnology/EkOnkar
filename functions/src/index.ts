/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Glyphi server functions.
 *   Payments: stripeWebhook, stripeWebhookTest, paypalWebhook, paypalWebhookTest
 *   Admin:    adminSetPlan, adminSetAdmin, adminSyncUsers, onUserCreated
 * Only these functions can change a user's plan; the app and the admin portal
 * cannot write plans directly (Firestore rules block it).
 */
import { initializeApp } from "firebase-admin/app";

initializeApp();

export { stripeWebhook, stripeWebhookTest } from "./stripe";
export { paypalWebhook, paypalWebhookTest } from "./paypal";
export { adminSetPlan, adminSetAdmin, adminSyncUsers, onUserCreated } from "./admin";
