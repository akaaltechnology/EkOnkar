/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { DailyChallengeProgress, Puzzle } from "../types";
import { formatElapsedTime } from "./dailyChallenge";
import { BRAND } from "../config/brand";

/**
 * The app's public web address for share messages. Set VITE_APP_URL at build time
 * (for example https://yourapp.com). Preview, sandbox and local addresses are never shared.
 */
export function publicAppUrl(): string {
  const configured = (import.meta as { env?: Record<string, string | undefined> }).env?.VITE_APP_URL;
  if (configured) return configured;
  if (typeof window === "undefined") return "";
  const host = window.location.hostname;
  if (/claudeusercontent\.com$|claude\.ai$|^localhost$|^127\.|^\[?::1\]?$/.test(host)) return "";
  return window.location.origin + window.location.pathname;
}

/**
 * Wordle-style spoiler-free result for the daily puzzle, made to be pasted
 * into family WhatsApp groups. Shows one square per answer word (no letters).
 */
export function buildDailyShareText(params: {
  progress: DailyChallengeProgress;
  puzzle: Puzzle;
  languageNative: string;
  streakDays: number;
  url?: string;
}): string {
  const { progress, puzzle, languageNative, streakDays } = params;
  const url = params.url ?? publicAppUrl();

  const squares = puzzle.words
    .map((w) => {
      if (!progress.foundWords.includes(w.word)) return "⬜";
      return progress.revealedClueWords.includes(w.word) ? "🟨" : "🟩";
    })
    .join("");

  const bonus = progress.foundBonusWords.length
    ? ` · ✨${progress.foundBonusWords.length}`
    : "";
  const hints =
    progress.hintsUsed === 0 ? "No hints 💪" : `💡 ${progress.hintsUsed} hint${progress.hintsUsed > 1 ? "s" : ""}`;

  const lines = [
    `${BRAND.name} ${languageNative} · ${progress.dateKey}`,
    squares + bonus,
    `⏱ ${formatElapsedTime(progress.elapsedSeconds)} · ${hints} · ⭐ ${progress.score}`,
  ];
  if (streakDays > 1) lines.push(`🔥 ${streakDays}-day streak`);
  if (url) lines.push(url);
  return lines.join("\n");
}

/**
 * Uses the native share sheet when available (mobile → WhatsApp etc.),
 * otherwise copies to the clipboard. Returns what happened.
 */
export async function shareText(text: string): Promise<"shared" | "copied" | "failed"> {
  try {
    if (typeof navigator !== "undefined" && navigator.share) {
      await navigator.share({ text });
      return "shared";
    }
  } catch (err) {
    if ((err as DOMException)?.name === "AbortError") return "failed";
  }
  try {
    await navigator.clipboard.writeText(text);
    return "copied";
  } catch {
    return "failed";
  }
}

export function whatsappShareUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}
