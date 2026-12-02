/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { LanguageCode } from "../types";
import { localDayKey } from "./streak";

/**
 * Lightweight spaced-repetition deck (Leitner boxes with growing intervals).
 * Every solved word is added; words revealed with a hint or answered wrong in
 * review drop back to box 0 so they come back sooner. Simple enough to run
 * offline in localStorage, and a drop-in place to swap in FSRS later.
 */

export interface ReviewItem {
  id: string; // `${language}:${word}`
  language: LanguageCode;
  word: string;
  translit: string;
  meaningEn: string;
  box: number;
  dueDay: string; // YYYY-MM-DD local
  lapses: number;
  reviews: number;
  addedAt: number;
}

/** Days until next review for each box. */
export const BOX_INTERVALS = [0, 1, 3, 7, 14, 30, 60];
const STORAGE_KEY = "ekonkar_review_deck_v1";
const MAX_ITEMS = 2000;

function addDays(day: string, n: number): string {
  const [y, m, d] = day.split("-").map(Number);
  const dt = new Date(y, m - 1, d + n);
  return localDayKey(dt);
}

export function loadReviewDeck(): ReviewItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as ReviewItem[]) : [];
  } catch {
    return [];
  }
}

export function saveReviewDeck(deck: ReviewItem[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(deck.slice(-MAX_ITEMS)));
  } catch {
    // ignore storage errors
  }
}

export function addReviewItem(
  deck: ReviewItem[],
  entry: { language: LanguageCode; word: string; translit: string; meaningEn: string },
  neededHelp: boolean,
  today: string = localDayKey()
): ReviewItem[] {
  const id = `${entry.language}:${entry.word}`;
  const existing = deck.find((i) => i.id === id);
  if (existing) {
    if (!neededHelp) return deck;
    return deck.map((i) =>
      i.id === id ? { ...i, box: 0, dueDay: today, lapses: i.lapses + 1 } : i
    );
  }
  const item: ReviewItem = {
    id,
    language: entry.language,
    word: entry.word,
    translit: entry.translit,
    meaningEn: entry.meaningEn,
    box: neededHelp ? 0 : 1,
    dueDay: neededHelp ? today : addDays(today, BOX_INTERVALS[1]),
    lapses: neededHelp ? 1 : 0,
    reviews: 0,
    addedAt: Date.now(),
  };
  return [...deck, item];
}

export function gradeReviewItem(
  item: ReviewItem,
  correct: boolean,
  today: string = localDayKey()
): ReviewItem {
  const box = correct ? Math.min(item.box + 1, BOX_INTERVALS.length - 1) : 0;
  return {
    ...item,
    box,
    dueDay: addDays(today, correct ? BOX_INTERVALS[box] : 0),
    lapses: correct ? item.lapses : item.lapses + 1,
    reviews: item.reviews + 1,
  };
}

export function getDueItems(
  deck: ReviewItem[],
  language: LanguageCode,
  today: string = localDayKey()
): ReviewItem[] {
  return deck
    .filter((i) => i.language === language && i.dueDay <= today)
    .sort((a, b) => a.box - b.box || b.lapses - a.lapses);
}

export function masteredCount(deck: ReviewItem[], language: LanguageCode): number {
  return deck.filter((i) => i.language === language && i.box >= 4).length;
}
