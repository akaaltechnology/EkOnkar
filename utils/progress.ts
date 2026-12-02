/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { LanguageCode } from "../types";

/** Per-language level progress, kept in the browser. */
export interface LevelProgress {
  current: number;
  unlocked: number;
}

const KEY = "ekonkar_level_progress_v1";

function readAll(): Partial<Record<LanguageCode, LevelProgress>> {
  try {
    return JSON.parse(localStorage.getItem(KEY) || "{}");
  } catch {
    return {};
  }
}

function writeAll(all: Partial<Record<LanguageCode, LevelProgress>>) {
  try {
    localStorage.setItem(KEY, JSON.stringify(all));
  } catch {
    // ignore
  }
}

export function getLevelProgress(lang: LanguageCode): LevelProgress {
  const p = readAll()[lang];
  return { current: Math.max(1, p?.current ?? 1), unlocked: Math.max(1, p?.unlocked ?? 1) };
}

export function saveCurrentLevel(lang: LanguageCode, level: number): LevelProgress {
  const all = readAll();
  const prev = getLevelProgress(lang);
  const next = { current: level, unlocked: Math.max(prev.unlocked, level) };
  all[lang] = next;
  writeAll(all);
  return next;
}

export function unlockLevel(lang: LanguageCode, level: number): LevelProgress {
  const all = readAll();
  const prev = getLevelProgress(lang);
  const next = { current: prev.current, unlocked: Math.max(prev.unlocked, level) };
  all[lang] = next;
  writeAll(all);
  return next;
}
