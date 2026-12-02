/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/** App-wide display settings (theme follows the device by default). */
export type ThemeChoice = "system" | "light" | "dark";
export type TextSize = "normal" | "large";

const THEME_KEY = "ekonkar_device_theme_v1";
const TEXT_KEY = "ekonkar_text_size_v1";

export function getThemeChoice(): ThemeChoice {
  try {
    const v = localStorage.getItem(THEME_KEY);
    return v === "light" || v === "dark" ? v : "system";
  } catch {
    return "system";
  }
}

export function getTextSize(): TextSize {
  try {
    return localStorage.getItem(TEXT_KEY) === "large" ? "large" : "normal";
  } catch {
    return "normal";
  }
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
  root.classList.toggle("ek-large-text", getTextSize() === "large");
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", light ? "#F6F7FB" : "#0F1218");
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
  try {
    localStorage.setItem(TEXT_KEY, size);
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
