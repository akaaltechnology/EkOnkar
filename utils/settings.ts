/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/** App-wide display settings (theme follows the device by default). */
export type ThemeChoice = "system" | "light" | "dark";
export type TextSize = "small" | "normal" | "large" | "xlarge";
export type Density = "comfortable" | "compact";
export type GameLayout = "auto" | "side" | "stacked";
export type Hand = "right" | "left";
export type GameSize = "small" | "medium" | "large";

const THEME_KEY = "ekonkar_device_theme_v1";
const TEXT_KEY = "ekonkar_text_size_v1";
const DENSITY_KEY = "ekonkar_density_v1";
const LAYOUT_KEY = "ekonkar_game_layout_v1";
const HAND_KEY = "ekonkar_hand_v1";
const GAME_SIZE_KEY = "ekonkar_game_size_v1";

function read<T extends string>(key: string, allowed: readonly T[], fallback: T): T {
  try {
    const v = localStorage.getItem(key) as T | null;
    return v && allowed.includes(v) ? v : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: string): void {
  try {
    localStorage.setItem(key, value);
  } catch {
    // storage unavailable: setting lasts until reload
  }
  applyDisplaySettings();
}

export const getDensity = () => read<Density>(DENSITY_KEY, ["comfortable", "compact"], "comfortable");
export const getGameLayout = () => read<GameLayout>(LAYOUT_KEY, ["auto", "side", "stacked"], "auto");
export const getHand = () => read<Hand>(HAND_KEY, ["right", "left"], "right");
export const getGameSize = () => read<GameSize>(GAME_SIZE_KEY, ["small", "medium", "large"], "medium");
export const setDensity = (v: Density) => write(DENSITY_KEY, v);
export const setGameLayout = (v: GameLayout) => write(LAYOUT_KEY, v);
export const setHand = (v: Hand) => write(HAND_KEY, v);
export const setGameSize = (v: GameSize) => write(GAME_SIZE_KEY, v);

export function getThemeChoice(): ThemeChoice {
  try {
    const v = localStorage.getItem(THEME_KEY);
    return v === "light" || v === "dark" ? v : "system";
  } catch {
    return "system";
  }
}

export function getTextSize(): TextSize {
  return read<TextSize>(TEXT_KEY, ["small", "normal", "large", "xlarge"], "normal");
}

const media = typeof window !== "undefined" && window.matchMedia
  ? window.matchMedia("(prefers-color-scheme: light)")
  : null;

/** Applies theme + text size to <html>. Safe to call repeatedly. */
export function applyDisplaySettings(): void {
  const choice = getThemeChoice();
  const light = choice === "light" || (choice === "system" && !!media?.matches);
  const root = document.documentElement;
  root.classList.toggle("light", light);
  root.style.colorScheme = light ? "light" : "dark";
  const text = getTextSize();
  root.classList.toggle("ek-small-text", text === "small");
  root.classList.toggle("ek-large-text", text === "large");
  root.classList.toggle("ek-xlarge-text", text === "xlarge");
  root.classList.toggle("ek-compact", getDensity() === "compact");
  const layout = getGameLayout();
  root.classList.toggle("ek-layout-side", layout === "side");
  root.classList.toggle("ek-layout-stacked", layout === "stacked");
  root.classList.toggle("ek-left-hand", getHand() === "left");
  const size = getGameSize();
  root.classList.toggle("ek-game-small", size === "small");
  root.classList.toggle("ek-game-large", size === "large");
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", light ? "#FFF7EE" : "#0F0C24");
}

export function setThemeChoice(choice: ThemeChoice): void {
  try {
    localStorage.setItem(THEME_KEY, choice);
  } catch {
    // ignore
  }
  applyDisplaySettings();
}

export function setTextSize(size: TextSize): void {
  write(TEXT_KEY, size);
}

/** Puts every display and layout setting back to its default. */
export function resetLayoutSettings(): void {
  try {
    [TEXT_KEY, DENSITY_KEY, LAYOUT_KEY, HAND_KEY, GAME_SIZE_KEY].forEach((k) => localStorage.removeItem(k));
  } catch {
    // ignore
  }
  applyDisplaySettings();
}

/** Re-applies when the phone switches between light and dark. */
export function watchSystemTheme(): void {
  media?.addEventListener?.("change", () => {
    if (getThemeChoice() === "system") applyDisplaySettings();
  });
}
