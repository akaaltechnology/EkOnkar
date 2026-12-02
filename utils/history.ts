/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { LanguageCode } from "../types";

/** A finished puzzle, kept for the Profile page history (newest first). */
export interface HistoryEntry {
  at: number;
  mode: "levels" | "daily";
  language: LanguageCode;
  level?: number;
  theme: string;
  words: number;
  hintsUsed: boolean;
}

const KEY = "ekonkar_history_v1";
const MAX = 300;

export function loadHistory(): HistoryEntry[] {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "[]");
  } catch {
    return [];
  }
}

export function addHistory(entry: HistoryEntry): HistoryEntry[] {
  const next = [entry, ...loadHistory()].slice(0, MAX);
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

/** Days (YYYY-MM-DD, local) on which at least one puzzle was finished. */
export function activeDays(history: HistoryEntry[]): Set<string> {
  const s = new Set<string>();
  history.forEach((h) => {
    const d = new Date(h.at);
    s.add(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`);
  });
  return s;
}
