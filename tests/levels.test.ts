import { describe, expect, test } from "bun:test";
import { LANGUAGE_PACKS } from "../puzzles";
import { getLevelPuzzle, getTotalLevels } from "../utils/levels";
import { splitGraphemes } from "../utils/gurmukhi";
import { LanguageCode } from "../types";

const langs = Object.keys(LANGUAGE_PACKS) as LanguageCode[];

describe("generated levels", () => {
  test("every language has many more than the original 6 levels", () => {
    langs.forEach((l) => expect(getTotalLevels(l)).toBeGreaterThanOrEqual(l === "ko" ? 20 : l === "ja" || l === "zh" ? 25 : 60));
  });

  test("level numbers are stable (same puzzle every time)", () => {
    langs.forEach((l) => expect(getLevelPuzzle(l, 25).id).toBe(getLevelPuzzle(l, 25).id));
  });

  test("every level is a valid crossword spelled from its wheel", () => {
    for (const lang of langs) {
      const total = getTotalLevels(lang);
      for (let lvl = 1; lvl <= total; lvl++) {
        const p = getLevelPuzzle(lang, lvl);
        const cells = new Map<string, string>();
        const pool = new Map<string, number>();
        p.letters.forEach((t) => pool.set(t, (pool.get(t) || 0) + 1));
        for (const w of p.words) {
          const tiles = splitGraphemes(w.word, lang);
          // spellable from the wheel
          const need = new Map<string, number>();
          tiles.forEach((t) => need.set(t, (need.get(t) || 0) + 1));
          for (const [t, n] of need) {
            if ((pool.get(t) || 0) < n) throw new Error(`${lang} L${lvl} ${p.id}: ${w.word} not spellable from ${p.letters.join("")}`);
          }
          // crossings agree
          tiles.forEach((t, i) => {
            const x = w.direction === "h" ? w.x + i : w.x;
            const y = w.direction === "v" ? w.y + i : w.y;
            const k = `${x},${y}`;
            const prev = cells.get(k);
            if (prev && prev !== t) throw new Error(`${lang} L${lvl} ${p.id}: clash at ${k} (${prev}/${t})`);
            cells.set(k, t);
          });
        }
        expect(p.words.length).toBeGreaterThanOrEqual(2);
      }
    }
  });

  test("harder chapters have more letters on the wheel", () => {
    ["en", "pa"].forEach((l) => {
      const lang = l as LanguageCode;
      const total = getTotalLevels(lang);
      expect(getLevelPuzzle(lang, total).letters.length).toBeGreaterThan(getLevelPuzzle(lang, 10).letters.length);
    });
  });
});
