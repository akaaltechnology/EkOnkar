/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { BonusWord, LanguageCode, Puzzle, PuzzleWord } from "../types";
import { splitGraphemes } from "./gurmukhi";

/**
 * Level generator.
 *
 * Builds extra crossword levels from each language's word bank:
 *   1. pick a "seed" word; its letters become the wheel tiles
 *   2. every bank word that can be spelled from those tiles is a candidate
 *   3. the longest candidates are laid out as a connected crossword;
 *      the rest become bonus words
 * Levels get harder in tiers: longer seed words (more tiles on the wheel)
 * and more words to find. Output is deterministic, so "Level 37" is the
 * same puzzle for every player and on every device.
 */

export interface BankWord {
  word: string;
  translit: string;
  meaningEn: string;
  emoji?: string;
}

interface Tier {
  /** First level number (within generated levels) of this tier. */
  seedLen: number;
  minWords: number;
  maxWords: number;
}

/** Latin/Cyrillic words of 2 letters are too trivial; Indic/CJK 2-syllable words are fine. */
const MIN_WORD_LEN: Partial<Record<LanguageCode, number>> = {
  en: 3, es: 3, fr: 3, de: 3, it: 3, pt: 3, ru: 3,
};

/** Tiles grow with the tier: Latin scripts count letters, others count syllables/akhars. */
function tiersFor(lang: LanguageCode): Tier[] {
  const latin = (MIN_WORD_LEN[lang] ?? 2) >= 3;
  return latin
    ? [
        { seedLen: 4, minWords: 3, maxWords: 4 },
        { seedLen: 5, minWords: 4, maxWords: 5 },
        { seedLen: 6, minWords: 5, maxWords: 7 },
        { seedLen: 7, minWords: 6, maxWords: 8 },
        { seedLen: 8, minWords: 7, maxWords: 9 },
      ]
    : [
        { seedLen: 3, minWords: 3, maxWords: 4 },
        { seedLen: 4, minWords: 4, maxWords: 5 },
        { seedLen: 5, minWords: 5, maxWords: 7 },
        { seedLen: 6, minWords: 6, maxWords: 8 },
      ];
}

// ---------------------------------------------------------------------------
// Small deterministic helpers
// ---------------------------------------------------------------------------

function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function seededShuffle<T>(arr: T[], seed: number): T[] {
  const rnd = mulberry32(seed);
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function countTiles(tiles: string[]): Map<string, number> {
  const m = new Map<string, number>();
  tiles.forEach((t) => m.set(t, (m.get(t) || 0) + 1));
  return m;
}

function canSpell(wordTiles: string[], pool: Map<string, number>): boolean {
  const need = countTiles(wordTiles);
  for (const [t, n] of need) {
    if ((pool.get(t) || 0) < n) return false;
  }
  return true;
}

// ---------------------------------------------------------------------------
// Crossword layout
// ---------------------------------------------------------------------------

interface Placed {
  word: BankWord;
  tiles: string[];
  x: number;
  y: number;
  dir: "h" | "v";
}

/**
 * Greedy crossword builder. Each new word must cross an existing word on a
 * shared tile, may not run alongside another word, and may not touch a word
 * end-to-end. Returns the placed words (first = longest).
 */
export function layoutCrossword(
  words: { word: BankWord; tiles: string[] }[],
  maxWords: number
): Placed[] {
  if (words.length === 0) return [];
  const cells = new Map<string, { tile: string; h: boolean; v: boolean }>();
  const key = (x: number, y: number) => `${x},${y}`;
  const placed: Placed[] = [];

  const put = (p: Placed) => {
    p.tiles.forEach((t, i) => {
      const x = p.dir === "h" ? p.x + i : p.x;
      const y = p.dir === "v" ? p.y + i : p.y;
      const c = cells.get(key(x, y)) || { tile: t, h: false, v: false };
      if (p.dir === "h") c.h = true;
      else c.v = true;
      cells.set(key(x, y), c);
    });
    placed.push(p);
  };

  const fits = (tiles: string[], x0: number, y0: number, dir: "h" | "v"): number => {
    const dx = dir === "h" ? 1 : 0;
    const dy = dir === "v" ? 1 : 0;
    // cell before the start and after the end must be empty
    if (cells.has(key(x0 - dx, y0 - dy))) return -1;
    if (cells.has(key(x0 + dx * tiles.length, y0 + dy * tiles.length))) return -1;
    let crossings = 0;
    for (let i = 0; i < tiles.length; i++) {
      const x = x0 + dx * i;
      const y = y0 + dy * i;
      const c = cells.get(key(x, y));
      if (c) {
        if (c.tile !== tiles[i]) return -1;
        if ((dir === "h" && c.h) || (dir === "v" && c.v)) return -1;
        crossings++;
      } else {
        // empty cell: its side neighbours must be empty (no running alongside)
        const s1 = dir === "h" ? key(x, y - 1) : key(x - 1, y);
        const s2 = dir === "h" ? key(x, y + 1) : key(x + 1, y);
        if (cells.has(s1) || cells.has(s2)) return -1;
      }
    }
    return crossings;
  };

  const sorted = [...words].sort((a, b) => b.tiles.length - a.tiles.length);
  put({ ...sorted[0], x: 0, y: 0, dir: "h" });

  for (const w of sorted.slice(1)) {
    if (placed.length >= maxWords) break;
    let best: { x: number; y: number; dir: "h" | "v"; score: number } | null = null;
    for (const p of placed) {
      const dir: "h" | "v" = p.dir === "h" ? "v" : "h";
      p.tiles.forEach((pt, pi) => {
        w.tiles.forEach((wt, wi) => {
          if (pt !== wt) return;
          const cx = p.dir === "h" ? p.x + pi : p.x;
          const cy = p.dir === "v" ? p.y + pi : p.y;
          const x0 = dir === "h" ? cx - wi : cx;
          const y0 = dir === "v" ? cy - wi : cy;
          const crossings = fits(w.tiles, x0, y0, dir);
          if (crossings < 1) return;
          // prefer more crossings, then a compact board
          const score = crossings * 10 - (Math.abs(x0) + Math.abs(y0)) * 0.1;
          if (!best || score > best.score) best = { x: x0, y: y0, dir, score };
        });
      });
    }
    if (best) {
      const b = best as { x: number; y: number; dir: "h" | "v" };
      put({ ...w, x: b.x, y: b.y, dir: b.dir });
    }
  }
  return placed;
}

// ---------------------------------------------------------------------------
// Level building
// ---------------------------------------------------------------------------

interface Candidate {
  seed: BankWord;
  tiles: string[];
  main: Placed[];
  bonus: BankWord[];
}

const cache = new Map<LanguageCode, Puzzle[][]>();

/** How many generated levels each tier contributes (easy tiers are shorter). */
export const TIER_CAPS = [25, 100, 110, 90, 70];

function normalizeKey(w: string): string {
  return w.normalize("NFC").toLocaleUpperCase();
}

/**
 * All generated levels for a language, grouped by tier (easy → hard).
 * Computed once per language and cached.
 */
export function generatedLevelsByTier(lang: LanguageCode, bank: BankWord[]): Puzzle[][] {
  const hit = cache.get(lang);
  if (hit) return hit;

  const minLen = MIN_WORD_LEN[lang] ?? 2;
  const seen = new Set<string>();
  const entries = bank
    .filter((b) => {
      const k = normalizeKey(b.word);
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    })
    .map((b) => ({ word: b, tiles: splitGraphemes(b.word, lang) }))
    .filter((e) => e.tiles.length >= minLen);

  const usedTileSets = new Set<string>();
  const result: Puzzle[][] = [];

  // Most common tiles across the bank: used to extend shorter seed words by
  // one extra wheel letter, which multiplies the number of distinct levels.
  const tileFreq = new Map<string, number>();
  entries.forEach((e) => e.tiles.forEach((t) => tileFreq.set(t, (tileFreq.get(t) || 0) + 1)));
  const commonTiles = [...tileFreq.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([t]) => t);

  for (const [tierIdx, tier] of tiersFor(lang).entries()) {
    // Syllable scripts build mostly from short words, so their first tier is longer.
    const syllabic = lang === "zh" || lang === "ja" || lang === "ko";
    const cap = syllabic && tierIdx === 0 ? 70 : TIER_CAPS[tierIdx] ?? 60;
    const exact = entries
      .filter((e) => e.tiles.length === tier.seedLen)
      .map((e) => ({ seed: e, tiles: e.tiles }));
    const extended = entries
      .filter((e) => e.tiles.length === tier.seedLen - 1)
      .flatMap((e) => commonTiles.map((t) => ({ seed: e, tiles: [...e.tiles, t] })));
    const seeds = [
      ...seededShuffle(exact, hashString(`${lang}:${tier.seedLen}`)),
      ...seededShuffle(extended, hashString(`${lang}:${tier.seedLen}:x`)),
    ];
    const levels: Puzzle[] = [];
    for (const { seed, tiles: seedTiles } of seeds) {
      if (levels.length >= cap) break;
      const tileKey = [...seedTiles].sort().join("|");
      if (usedTileSets.has(tileKey)) continue;
      const pool = countTiles(seedTiles);
      const formable = entries.filter((e) => canSpell(e.tiles, pool));
      if (formable.length < tier.minWords) continue;

      const placed = layoutCrossword(
        // seed first so it is always on the board
        [seed, ...formable.filter((f) => f !== seed)],
        tier.maxWords
      );
      if (placed.length < tier.minWords) continue;

      usedTileSets.add(tileKey);
      const placedSet = new Set(placed.map((p) => p.word.word));
      const cand: Candidate = {
        seed: seed.word,
        tiles: seededShuffle(seedTiles, hashString(tileKey)),
        main: placed,
        bonus: formable.filter((f) => !placedSet.has(f.word.word)).map((f) => f.word),
      };
      levels.push(toPuzzle(lang, cand, tier.seedLen, tileKey));
    }
    result.push(levels);
  }
  cache.set(lang, result);
  return result;
}

function toPuzzle(lang: LanguageCode, c: Candidate, seedLen: number, tileKey: string): Puzzle {
  const words: PuzzleWord[] = c.main.map((p) => ({
    word: p.word.word,
    x: p.x,
    y: p.y,
    direction: p.dir,
    translit: p.word.translit,
    meaningEn: p.word.meaningEn,
    emoji: p.word.emoji,
  }));
  const bonusWords: BonusWord[] = c.bonus.map((b) => ({
    word: b.word,
    translit: b.translit,
    meaningEn: b.meaningEn,
    emoji: b.emoji,
  }));
  return {
    id: `${lang}-gen-${hashString(tileKey).toString(36)}`,
    letters: c.tiles,
    words,
    bonusWords,
    difficulty: seedLen,
    // Never show the seed word here: it is the longest answer.
    themeLocal: "🎯",
    themeEn: `${c.tiles.length} tiles · ${words.length} words`,
  };
}

export function chapterForLevel(level: number): number {
  return Math.ceil(level / 10);
}
