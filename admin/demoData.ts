/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Made-up sample data so the admin portal can be tried without signing in.
 * Nothing here is saved; reloading the page starts again.
 */
import { EMPTY_CONFIG, normalise } from "../utils/paymentsConfig";
import type { PaymentsConfig } from "../utils/paymentsConfig";
import type {
  AdminData, AdminRow, AnnouncementRow, ContentWord, HistoryRow, LogRow, Plan, Provider, SubStatus, SubscriptionRow, Tier, VoiceRow,
} from "./types";
import { newId } from "./types";

function rng(seed: number) {
  return () => {
    seed = (seed * 1664525 + 1013904223) % 4294967296;
    return seed / 4294967296;
  };
}

const FIRST = ["Aman", "Simran", "Gurpreet", "Harleen", "Jaspreet", "Navdeep", "Manpreet", "Ravneet", "Kiran", "Arjun", "Priya", "Rohan", "Sukhman", "Tanvir", "Inderjit", "Baljit", "Mehak", "Noor", "Sahib", "Ekam", "Olivia", "Liam", "Maya", "Ethan", "Zara", "Dev"];
const LAST = ["Sandhu", "Gill", "Dhillon", "Sidhu", "Brar", "Grewal", "Mann", "Bains", "Sekhon", "Johal", "Sharma", "Patel", "Singh", "Kaur", "Thind", "Virk", "Chahal", "Smith", "Brown"];
const COUNTRIES = ["CA", "CA", "CA", "CA", "GB", "GB", "US", "US", "US", "AU", "IN", "NZ"];
const PRICES: Record<Tier, Record<"month" | "year", number>> = {
  free: { month: 0, year: 0 },
  daily_1: { month: 499, year: 3499 },
  studio_3: { month: 799, year: 5999 },
};
const DAY = 86400000;

function makeRows(): SubscriptionRow[] {
  const r = rng(42);
  const pick = <T,>(a: T[]) => a[Math.floor(r() * a.length)];
  const now = Date.now();
  const rows: SubscriptionRow[] = [];
  for (let i = 0; i < 164; i++) {
    const f = pick(FIRST);
    const l = pick(LAST);
    const roll = r();
    const plan: Plan = roll < 0.62 ? "free" : roll < 0.86 ? "premium" : "family";
    const tier: Tier = plan === "free" ? "free" : plan === "premium" ? "daily_1" : "studio_3";
    const paid = plan !== "free";
    const provider: Provider = !paid ? "none" : pick<Provider>(["stripe", "stripe", "stripe", "stripe", "paypal", "paypal", "manual"]);
    const interval = paid ? (r() < 0.55 ? "year" : "month") : null;
    const sRoll = r();
    const status: SubStatus = !paid ? "active" : sRoll < 0.76 ? "active" : sRoll < 0.84 ? "trialing" : sRoll < 0.91 ? "paused" : "cancelled";
    const created = now - Math.floor(r() * 220) * DAY - Math.floor(r() * DAY);
    const started = paid ? created + Math.floor(r() * 20) * DAY : null;
    rows.push({
      uid: "demo-" + i.toString().padStart(4, "0"),
      email: `${f}.${l}${i}`.toLowerCase() + "@example.com",
      displayName: `${f} ${l}`,
      plan: status === "cancelled" ? "free" : plan,
      tier: status === "cancelled" ? "free" : tier,
      status,
      provider,
      mode: paid && r() < 0.12 ? "test" : "live",
      interval: interval as "month" | "year" | null,
      amount: paid && provider !== "manual" ? PRICES[tier][interval as "month" | "year"] : paid ? 0 : null,
      currency: paid ? "USD" : null,
      country: pick(COUNTRIES),
      providerRef: paid ? (provider === "stripe" ? "sub_" : provider === "paypal" ? "I-" : "manual-") + Math.floor(r() * 1e9).toString(36).toUpperCase() : null,
      note: provider === "manual" ? pick(["School pilot: Khalsa School", "Gift for family tester", "Refund replacement"]) : null,
      cancelAtPeriodEnd: status === "active" && r() < 0.08,
      startedAt: started,
      updatedAt: Math.max(created, started || 0) + Math.floor(r() * 10) * DAY,
      currentPeriodEnd: paid && status !== "cancelled" ? now + Math.floor(r() * (interval === "year" ? 360 : 30)) * DAY : null,
      createdAt: created,
    });
  }
  return rows.sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
}

const SAMPLE_WORDS: Omit<ContentWord, "id" | "updatedAt">[] = [
  { lang: "pa", word: "ਸੇਬ", translit: "seb", meaningEn: "Apple", category: "Food", emoji: "🍎", image: "", status: "live" },
  { lang: "pa", word: "ਹਾਥੀ", translit: "hāthī", meaningEn: "Elephant", category: "Animals", emoji: "🐘", image: "", status: "live" },
  { lang: "pa", word: "ਪਤੰਗ", translit: "patang", meaningEn: "Kite", category: "Play", emoji: "🪁", image: "", status: "live" },
  { lang: "pa", word: "ਢੋਲ", translit: "ḍhol", meaningEn: "Drum", category: "Music", emoji: "🥁", image: "", status: "draft" },
  { lang: "pa", word: "ਮੋਰ", translit: "mor", meaningEn: "Peacock", category: "Animals", emoji: "🦚", image: "", status: "live" },
  { lang: "hi", word: "आम", translit: "ām", meaningEn: "Mango", category: "Food", emoji: "🥭", image: "", status: "live" },
  { lang: "en", word: "rainbow", translit: "rainbow", meaningEn: "Rainbow", category: "Nature", emoji: "🌈", image: "", status: "draft" },
];

export function demoData(): AdminData {
  let rows = makeRows();
  const histories = new Map<string, HistoryRow[]>();
  let words: ContentWord[] = SAMPLE_WORDS.map((w, i) => ({ ...w, id: "w" + i, updatedAt: Date.now() - i * 3 * DAY }));
  let notes: AnnouncementRow[] = [
    { id: "n1", title: "New: Vaisakhi word pack 🌾", body: "20 new festival words in Punjabi, with pictures. Find them in the Picture game.", audience: "all", link: "", live: true, updatedAt: Date.now() - 2 * DAY },
    { id: "n2", title: "Family plan: 30% off this week", body: "Up to 6 players for $59.99 a year.", audience: "free", link: "https://example.com/plans", live: false, updatedAt: Date.now() - 9 * DAY },
  ];
  let payments: PaymentsConfig = normalise({
    ...EMPTY_CONFIG,
    mode: "test",
    stripe: {
      enabled: true,
      test: {
        premiumMonthly: "https://buy.stripe.com/test_00g5kE1aA0Pm",
        premiumYearly: "https://buy.stripe.com/test_14k3cw2eE6aG",
        familyMonthly: "https://buy.stripe.com/test_8wM5kE0aA9kS",
        familyYearly: "https://buy.stripe.com/test_eVa9AU7CC2Wu",
      },
      live: {},
    },
    paypal: { enabled: true, test: { clientId: "sb-demo-client-id", premiumMonthly: "P-1DEMO0PREMIUMMONTH", premiumYearly: "P-2DEMO0PREMIUMYEAR" }, live: {} },
  });
  let admins: AdminRow[] = [
    { uid: "a1", email: "hbrar@akaaltechnology.com", role: "owner" },
    { uid: "a2", email: "editor@example.com", role: "editor" },
    { uid: "a3", email: "daughter@example.com", role: "recorder" },
  ];
  const voice = new Map<string, VoiceRow>();
  const voiceAudio = new Map<string, string>();
  let log: LogRow[] = [
    { id: "l1", by: "a1", action: "savePayments", details: { mode: "test" }, at: Date.now() - DAY },
    { id: "l2", by: "a2", action: "saveWord", details: { word: "ਮੋਰ", status: "live" }, at: Date.now() - 2 * DAY },
  ];
  const wait = <T,>(v: T) => new Promise<T>((r) => setTimeout(() => r(v), 150));
  const add = (action: string, details: Record<string, unknown>) => {
    log = [{ id: newId(), by: "a1", action, details, at: Date.now() }, ...log];
  };

  return {
    demo: true,
    projectId: "your-firebase-project",
    listSubscriptions: () => wait(rows.map((r) => ({ ...r }))),
    history: (uid) =>
      wait(
        histories.get(uid) || (() => {
          const row = rows.find((r) => r.uid === uid);
          if (!row || row.plan === "free") return [];
          return [{ tier: row.tier, status: "active" as SubStatus, provider: row.provider, mode: row.mode, amount: row.amount, currency: row.currency, note: null, at: row.startedAt }];
        })()
      ),
    async setPlan(uid, tier, status, note, until) {
      rows = rows.map((r) =>
        r.uid === uid
          ? { ...r, tier, plan: tier === "free" ? "free" : tier === "daily_1" ? "premium" : "family", status, provider: "manual", mode: "live", note, updatedAt: Date.now(), currentPeriodEnd: until ? Date.parse(until) : r.currentPeriodEnd }
          : r
      );
      histories.set(uid, [{ tier, status, provider: "manual", mode: "live", amount: 0, currency: null, note, at: Date.now() }, ...(await this.history(uid))]);
      add("setPlan", { uid, tier, status });
    },
    syncUsers: () => wait(0),
    listWords: () => wait(words.map((w) => ({ ...w }))),
    async saveWord(w) {
      words = [{ ...w, updatedAt: Date.now() }, ...words.filter((x) => x.id !== w.id)];
      add("saveWord", { word: w.word, status: w.status });
    },
    async deleteWord(id) {
      words = words.filter((w) => w.id !== id);
      add("deleteWord", { id });
    },
    listAnnouncements: () => wait(notes.map((n) => ({ ...n }))),
    async saveAnnouncement(a) {
      notes = [{ ...a, updatedAt: Date.now() }, ...notes.filter((x) => x.id !== a.id)];
      add("saveAnnouncement", { title: a.title, live: a.live });
    },
    async deleteAnnouncement(id) {
      notes = notes.filter((n) => n.id !== id);
    },
    getPayments: () => wait(normalise(JSON.parse(JSON.stringify(payments)))),
    async savePayments(c) {
      payments = normalise(JSON.parse(JSON.stringify(c)));
      add("savePayments", { mode: c.mode });
    },
    listAdmins: () => wait(admins.map((a) => ({ ...a }))),
    async setAdmin(email, role) {
      admins = admins.filter((a) => a.email !== email);
      if (role !== "none") admins.push({ uid: newId(), email, role });
      add("setAdmin", { email, role });
    },
    listVoice: (lang) => wait([...voice.values()].filter((v) => v.lang === lang)),
    getVoiceAudio: (id) => wait(voiceAudio.get(id) ?? null),
    async saveVoice(v, audio) {
      voice.set(v.id, { ...v, at: Date.now(), by: "a3" });
      if (audio) voiceAudio.set(v.id, audio);
    },
    async deleteVoice(id) {
      voice.delete(id);
      voiceAudio.delete(id);
    },
    listLog: () => wait(log.slice(0, 100)),
    async log(action, details) {
      add(action, details);
    },
  };
}
