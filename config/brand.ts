/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * ONE PLACE FOR THE APP'S NAME AND CONTACT DETAILS.
 * When the new name, phone number and email are final, change them here, or set them at
 * build time without touching code:
 *   VITE_APP_NAME="YourName"  VITE_CONTACT_PHONE="+1 ..."  VITE_CONTACT_EMAIL="hello@..."
 *   VITE_APP_URL="https://yourname.com"
 * Also update index.html <title>, public/manifest.webmanifest and the store listings.
 */

const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env || {};

export const BRAND = {
  /** Product name shown in share messages, certificates and help. */
  name: env.VITE_APP_NAME || "Word Wheel",
  company: "Akaal Technology",
  location: "Abbotsford, British Columbia, Canada",
  /** Support phone. Replace with the app's own number when ready. */
  phone: env.VITE_CONTACT_PHONE || "+1 833 356 0911",
  /** Support email. Empty hides email links until the app's own address is set up. */
  email: env.VITE_CONTACT_EMAIL || "",
  /** Public website, used in share messages. */
  url: env.VITE_APP_URL || "",
};

export const telHref = (phone: string) => `tel:${phone.replace(/[^\d+]/g, "")}`;
