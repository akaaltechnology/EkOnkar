/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Daily play streak with earnable streak freezes.
 *
 * - Any solved word on a calendar day (player's local time) counts that day.
 * - Every 7 consecutive days earns one freeze (max 2 banked).
 * - Missing days are covered automatically by banked freezes; if there are
 *   not enough freezes the streak resets to 1 on the next play.
 * - The longest streak is kept so a "streak revival" event can restore it.
 */

export interface StreakState {
  current: number;
  longest: number;
  lastPlayDay: string | null; // YYYY-MM-DD local
  freezes: number;
  freezesUsedTotal: number;
  lastFreezeUsedDay: string | null;
}

export const MAX_FREEZES = 2;
export const FREEZE_EVERY_DAYS = 7;
const STORAGE_KEY = "ekonkar_streak_v1";

export const EMPTY_STREAK: StreakState = {
  current: 0,
  longest: 0,
  lastPlayDay: null,
  freezes: 0,
  freezesUsedTotal: 0,
  lastFreezeUsedDay: null,
};

export function localDayKey(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function dayNumber(key: string): number {
  const [y, m, d] = key.split("-").map(Number);
  return Math.round(Date.UTC(y, m - 1, d) / 86400000);
}

export function loadStreak(): StreakState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...EMPTY_STREAK };
    return { ...EMPTY_STREAK, ...(JSON.parse(raw) as Partial<StreakState>) };
  } catch {
    return { ...EMPTY_STREAK };
  }
}

export function saveStreak(s: StreakState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s));
  } catch {
    // ignore storage errors
  }
}

/**
 * What the streak looks like right now without recording play — used for
 * display, so a broken streak shows 0 rather than yesterday's number.
 */
export function viewStreak(s: StreakState, today: string = localDayKey()): {
  current: number;
  playedToday: boolean;
  atRisk: boolean;
} {
  if (!s.lastPlayDay) return { current: 0, playedToday: false, atRisk: false };
  const gap = dayNumber(today) - dayNumber(s.lastPlayDay);
  if (gap <= 0) return { current: s.current, playedToday: true, atRisk: false };
  const missed = gap - 1;
  if (missed <= s.freezes) {
    return { current: s.current, playedToday: false, atRisk: true };
  }
  return { current: 0, playedToday: false, atRisk: false };
}

export interface StreakUpdate {
  state: StreakState;
  changed: boolean;
  freezesUsed: number;
  freezeEarned: boolean;
  reset: boolean;
}

/** Records play for today and returns the new state plus what happened. */
export function recordPlay(
  prev: StreakState,
  today: string = localDayKey()
): StreakUpdate {
  if (prev.lastPlayDay === today) {
    return { state: prev, changed: false, freezesUsed: 0, freezeEarned: false, reset: false };
  }

  let current = 1;
  let freezes = prev.freezes;
  let freezesUsed = 0;
  let reset = false;

  if (prev.lastPlayDay) {
    const gap = dayNumber(today) - dayNumber(prev.lastPlayDay);
    const missed = gap - 1;
    if (gap < 0) {
      // Clock moved backwards; keep the streak as-is.
      return { state: prev, changed: false, freezesUsed: 0, freezeEarned: false, reset: false };
    } else if (missed === 0) {
      current = prev.current + 1;
    } else if (missed <= freezes) {
      freezes -= missed;
      freezesUsed = missed;
      current = prev.current + 1;
    } else {
      reset = prev.current > 0;
      current = 1;
    }
  }

  let freezeEarned = false;
  if (current > 0 && current % FREEZE_EVERY_DAYS === 0 && freezes < MAX_FREEZES) {
    freezes += 1;
    freezeEarned = true;
  }

  const state: StreakState = {
    current,
    longest: Math.max(prev.longest, current),
    lastPlayDay: today,
    freezes,
    freezesUsedTotal: prev.freezesUsedTotal + freezesUsed,
    lastFreezeUsedDay: freezesUsed > 0 ? today : prev.lastFreezeUsedDay,
  };
  return { state, changed: true, freezesUsed, freezeEarned, reset };
}
