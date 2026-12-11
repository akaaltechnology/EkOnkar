/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */
import type { PaymentsConfig } from "../utils/paymentsConfig";

export type Tier = "free" | "daily_1" | "studio_3";
export type Plan = "free" | "premium" | "family";
export type SubStatus = "active" | "trialing" | "paused" | "cancelled";
export type Provider = "stripe" | "paypal" | "apple" | "google" | "manual" | "none";

export interface SubscriptionRow {
  uid: string;
  email: string | null;
  displayName: string | null;
  plan: Plan;
  tier: Tier;
  status: SubStatus;
  provider: Provider;
  mode: "test" | "live";
  interval: "month" | "year" | null;
  amount: number | null; // cents
  currency: string | null;
  country: string | null;
  providerRef: string | null;
  note?: string | null;
  cancelAtPeriodEnd?: boolean;
  startedAt: number | null; // ms
  updatedAt: number | null;
  currentPeriodEnd: number | null;
  createdAt: number | null;
}

export interface HistoryRow {
  tier: Tier;
  status: SubStatus;
  provider: Provider;
  mode: string;
  amount: number | null;
  currency: string | null;
  note: string | null;
  at: number | null;
}

export interface ContentWord {
  id: string;
  lang: string;
  word: string;
  translit: string;
  meaningEn: string;
  category: string;
  emoji: string;
  image: string; // data URL or ""
  status: "draft" | "live";
  updatedAt: number | null;
}

export interface AnnouncementRow {
  id: string;
  title: string;
  body: string;
  audience: "all" | "free" | "paid";
  link: string;
  live: boolean;
  updatedAt: number | null;
}

export type Role = "owner" | "editor" | "recorder";

export interface AdminRow {
  uid: string;
  email: string | null;
  role: Role;
}

export interface VoiceRow {
  id: string;
  lang: string;
  word: string;
  start: number;
  end: number;
  gain: number;
  live: boolean;
  by: string | null;
  at: number | null;
}

export interface LogRow {
  id: string;
  by: string;
  action: string;
  details: Record<string, unknown>;
  at: number | null;
}

export interface AdminUser {
  uid: string;
  email: string | null;
  name: string | null;
  role: Role;
}

export interface AdminData {
  demo: boolean;
  projectId: string;
  listSubscriptions(): Promise<SubscriptionRow[]>;
  history(uid: string): Promise<HistoryRow[]>;
  setPlan(uid: string, tier: Tier, status: SubStatus, note: string, until: string | null): Promise<void>;
  syncUsers(): Promise<number>;
  listWords(): Promise<ContentWord[]>;
  saveWord(w: ContentWord): Promise<void>;
  deleteWord(id: string): Promise<void>;
  listAnnouncements(): Promise<AnnouncementRow[]>;
  saveAnnouncement(a: AnnouncementRow): Promise<void>;
  deleteAnnouncement(id: string): Promise<void>;
  getPayments(): Promise<PaymentsConfig>;
  savePayments(c: PaymentsConfig): Promise<void>;
  listAdmins(): Promise<AdminRow[]>;
  setAdmin(email: string, role: Role | "none"): Promise<void>;
  listVoice(lang: string): Promise<VoiceRow[]>;
  getVoiceAudio(id: string): Promise<string | null>;
  saveVoice(v: VoiceRow, audio: string | null): Promise<void>;
  deleteVoice(id: string): Promise<void>;
  listLog(): Promise<LogRow[]>;
  log(action: string, details: Record<string, unknown>): Promise<void>;
}

export const PLAN_LABEL: Record<Plan, string> = { free: "Free", premium: "Premium", family: "Family" };
export const TIER_OF_PLAN: Record<Plan, Tier> = { free: "free", premium: "daily_1", family: "studio_3" };
export const PROVIDER_LABEL: Record<Provider, string> = {
  stripe: "Stripe", paypal: "PayPal", apple: "Apple", google: "Google Play", manual: "Manual", none: "—",
};

export const newId = () =>
  Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
