/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Recorded voice clips (for example, a family member reading the Punjabi words).
 * public/voice/manifest.json maps language -> word -> file, e.g.
 *   { "pa": { "ਕਮਲ": "pa/e0a895e0a8aee0a8b2.mp3" } }
 * When a word has a clip, the app plays it; otherwise it falls back to the device's
 * built-in voice. Add clips with scripts/voice/import-voice.py.
 */

type Manifest = Record<string, Record<string, string>>;

let manifest: Manifest | null = null;
let loading: Promise<void> | null = null;
let current: HTMLAudioElement | null = null;

const base = () => {
  const b = (import.meta as unknown as { env?: { BASE_URL?: string } }).env?.BASE_URL || "/";
  return b.endsWith("/") ? b : b + "/";
};

/** Starts loading the clip list. Safe to call many times. */
export function preloadVoiceClips(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (!loading) {
    loading = fetch(`${base()}voice/manifest.json`, { cache: "no-cache" })
      .then((r) => (r.ok ? r.json() : {}))
      .then((m: Manifest) => {
        manifest = m && typeof m === "object" ? m : {};
      })
      .catch(() => {
        manifest = {};
      });
  }
  return loading;
}

export function clipUrl(word: string, lang: string): string | null {
  const file = manifest?.[lang]?.[word.normalize("NFC").trim()];
  return file ? `${base()}voice/${file}` : null;
}

/**
 * Plays the recorded clip for a word. "ੳ, ਊਠ" (a letter and its word) plays both
 * clips one after the other. Returns false when any part has no clip.
 */
export function playClip(word: string, lang: string, onFail?: () => void): boolean {
  const urls = word.split(/,\s*/).map((part) => clipUrl(part, lang));
  if (!urls.length || urls.some((u) => !u)) return false;
  try {
    current?.pause();
    const queue = urls as string[];
    const playAt = (k: number) => {
      const a = new Audio(queue[k]);
      current = a;
      if (k + 1 < queue.length) a.onended = () => setTimeout(() => current === a && playAt(k + 1), 180);
      a.play().catch(() => onFail?.());
    };
    playAt(0);
    return true;
  } catch {
    return false;
  }
}
