/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { LanguageCode, Puzzle } from "../types";
import { LANGUAGE_PACKS } from "../puzzles";
import { getWordBank } from "../data/wordBanks";
import { BankWord, generatedLevelsByTier } from "./levelGenerator";
import { getWordEmoji } from "./wordPictures";

/**
 * The full level list for a language:
 *   hand-made puzzles first (easiest → hardest), then generated levels in
 *   tiers with more wheel letters and more words to find.
 * Levels are grouped into chapters of 10.
 */
export const LEVELS_PER_CHAPTER = 10;

const levelCache = new Map<LanguageCode, { levels: Puzzle[]; tierOf: number[] }>();

function bankFor(lang: LanguageCode): BankWord[] {
  const pack = LANGUAGE_PACKS[lang];
  const bank: BankWord[] = [...getWordBank(lang)];
  pack.puzzles.forEach((p) => {
    p.words.forEach((w) => bank.push(w));
    (p.bonusWords || []).forEach((w) => bank.push(w));
  });
  return bank;
}

function build(lang: LanguageCode) {
  const hit = levelCache.get(lang);
  if (hit) return hit;
  const curated = LANGUAGE_PACKS[lang].puzzles;
  const generated = generatedLevelsByTier(lang, bankFor(lang)).flat();
  // Difficulty only goes up: order by wheel size, then by words to find.
  // Hand-made puzzles keep their place ahead of generated ones of equal size.
  // Within the same size, levels whose words have pictures (familiar,
  // concrete words like ਘਰ, ਜਲ, ਫਲ) come first — friendlier for beginners.
  const pictureShare = (p: Puzzle) =>
    p.words.filter((w) => getWordEmoji(lang, w.word, w.meaningEn, w.emoji)).length / p.words.length;
  const all = [
    ...curated.map((p, i) => ({ p, curated: 0, i, pics: pictureShare(p) })),
    ...generated.map((p, i) => ({ p, curated: 1, i, pics: pictureShare(p) })),
  ].sort(
    (a, b) =>
      a.p.letters.length - b.p.letters.length ||
      a.p.words.length - b.p.words.length ||
      b.pics - a.pics ||
      a.curated - b.curated ||
      a.i - b.i
  );
  // Drop near-duplicates: the same words spelled with/without a nukta dot
  // (ਸਫਰ / ਸਫ਼ਰ) or the same answer set from different wheels.
  const seenSets = new Set<string>();
  const levels: Puzzle[] = all
    .map((x) => x.p)
    .filter((p) => {
      const sig = p.words
        .map((w) => w.word.normalize("NFD").replace(/[\u0A3C\u093C]/g, ""))
        .sort()
        .join("|");
      const main = sig.split("|").sort((a, b) => b.length - a.length)[0];
      const key = `${sig}`;
      if (seenSets.has(key) || seenSets.has(`main:${main}:${p.words.length}`)) return false;
      seenSets.add(key);
      seenSets.add(`main:${main}:${p.words.length}`);
      return true;
    });
  const tierOf: number[] = levels.map((p) => p.letters.length);
  const entry = { levels, tierOf };
  levelCache.set(lang, entry);
  return entry;
}

export function getTotalLevels(lang: LanguageCode): number {
  return build(lang).levels.length;
}

/** Puzzle for a 1-based level number (clamped to the last level). */
export function getLevelPuzzle(lang: LanguageCode, level: number): Puzzle {
  const { levels } = build(lang);
  return levels[Math.min(Math.max(level, 1), levels.length) - 1];
}

/**
 * Another puzzle of similar difficulty ("Another puzzle" button): same tier,
 * not recently played.
 */
export function getAlternativePuzzle(
  lang: LanguageCode,
  level: number,
  exclude: string[]
): Puzzle {
  const { levels, tierOf } = build(lang);
  const idx = Math.min(Math.max(level, 1), levels.length) - 1;
  const tier = tierOf[idx];
  const pool = levels.filter((p, i) => tierOf[i] === tier && !exclude.includes(p.id));
  if (pool.length === 0) return levels[idx];
  return pool[Math.floor(Math.random() * pool.length)];
}

export function wordsInLevel(lang: LanguageCode, level: number): number {
  return getLevelPuzzle(lang, level).words.length;
}
