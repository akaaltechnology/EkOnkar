import { describe, expect, test } from "bun:test";
import { LANGUAGE_PACKS } from "../puzzles";
import { splitGraphemes } from "../utils/gurmukhi";
import { LanguageCode } from "../types";

/** Every hand-made crossword must be a real crossword: shared cells agree, and every
 *  run of 2+ letters across or down is one of the puzzle's words (no accidental words). */
describe("curated puzzles", () => {
  for (const [lang, pack] of Object.entries(LANGUAGE_PACKS) as [LanguageCode, (typeof LANGUAGE_PACKS)[LanguageCode]][]) {
    test(`${lang} puzzles are valid crosswords`, () => {
      for (const p of pack.puzzles) {
        const cells = new Map<string, string>();
        for (const w of p.words) {
          splitGraphemes(w.word, lang).forEach((t, i) => {
            const k = w.direction === "h" ? `${w.x + i},${w.y}` : `${w.x},${w.y + i}`;
            if (cells.has(k)) expect(`${p.id}:${cells.get(k)}`).toBe(`${p.id}:${t}`);
            cells.set(k, t);
          });
        }
        const words = new Set(p.words.map((w) => w.word));
        for (const key of cells.keys()) {
          const [x, y] = key.split(",").map(Number);
          for (const [dx, dy] of [[1, 0], [0, 1]]) {
            if (cells.has(`${x - dx},${y - dy}`)) continue;
            let run = "";
            let len = 0;
            for (let cx = x, cy = y; cells.has(`${cx},${cy}`); cx += dx, cy += dy) {
              run += cells.get(`${cx},${cy}`);
              len++;
            }
            if (len >= 2) expect(words.has(run) ? run : `${p.id}: stray "${run}"`).toBe(run);
          }
        }
      }
    });
  }
});
