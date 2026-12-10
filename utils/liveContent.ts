/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Words, pictures and "What's new" messages published from the admin portal.
 * They load from Firestore when the app starts, so updates go live without a new
 * app release. The app keeps a copy, so they also show when offline.
 */
import { useEffect, useState } from "react";
import { collection, onSnapshot, query, where } from "firebase/firestore";
import { db } from "../services/firebase";

export interface LiveWord {
  id: string;
  lang: string;
  word: string;
  translit?: string | null;
  meaningEn?: string | null;
  category?: string | null;
  emoji?: string | null;
  /** Small picture as a data URL (resized in the admin portal). */
  image?: string | null;
}

export interface Announcement {
  id: string;
  title: string;
  body: string;
  audience: "all" | "free" | "paid";
  link?: string | null;
  updatedAt?: number;
}

interface LiveContent {
  words: LiveWord[];
  announcements: Announcement[];
}

const CACHE_KEY = "glyphi_live_content_v1";
let current: LiveContent = readCache();
const listeners = new Set<(c: LiveContent) => void>();
let started = false;

function readCache(): LiveContent {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    /* ignore */
  }
  return { words: [], announcements: [] };
}

function publish(next: Partial<LiveContent>) {
  current = { ...current, ...next };
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(current));
  } catch {
    /* storage full: images can be large; keep in memory only */
  }
  listeners.forEach((l) => l(current));
}

export function startLiveContent(): void {
  if (started || typeof window === "undefined") return;
  started = true;
  try {
    onSnapshot(
      query(collection(db, "contentWords"), where("status", "==", "live")),
      (snap) =>
        !(snap.empty && snap.metadata.fromCache) &&
        publish({
          words: snap.docs.map((d) => {
            const v = d.data();
            return {
              id: d.id,
              lang: v.lang,
              word: String(v.word || "").normalize("NFC"),
              translit: v.translit ?? null,
              meaningEn: v.meaningEn ?? null,
              category: v.category ?? null,
              emoji: v.emoji ?? null,
              image: v.image ?? null,
            };
          }),
        }),
      () => {}
    );
    onSnapshot(
      query(collection(db, "announcements"), where("live", "==", true)),
      (snap) =>
        !(snap.empty && snap.metadata.fromCache) &&
        publish({
          announcements: snap.docs
            .map((d) => {
              const v = d.data();
              return {
                id: d.id,
                title: v.title,
                body: v.body,
                audience: v.audience || "all",
                link: v.link ?? null,
                updatedAt: v.updatedAt?.toMillis?.() ?? 0,
              } as Announcement;
            })
            .sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0)),
        }),
      () => {}
    );
  } catch {
    /* Firebase not available (preview) */
  }
}

export function getLiveWords(lang: string): LiveWord[] {
  return current.words.filter((w) => w.lang === lang);
}

export function useLiveContent(): LiveContent {
  const [c, setC] = useState(current);
  useEffect(() => {
    startLiveContent();
    listeners.add(setC);
    setC(current);
    return () => {
      listeners.delete(setC);
    };
  }, []);
  return c;
}

const SEEN_KEY = "glyphi_seen_announcements_v1";
export function seenAnnouncements(): string[] {
  try {
    return JSON.parse(localStorage.getItem(SEEN_KEY) || "[]");
  } catch {
    return [];
  }
}
export function markAnnouncementSeen(id: string): void {
  try {
    const s = new Set(seenAnnouncements());
    s.add(id);
    localStorage.setItem(SEEN_KEY, JSON.stringify([...s].slice(-50)));
  } catch {
    /* ignore */
  }
}
