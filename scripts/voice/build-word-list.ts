/**
 * Builds the list of Punjabi words and letters to record for the voice studio,
 * most important first: alphabet letters, alphabet example words, picture words,
 * then every other word the puzzles use.
 * Run: bun scripts/voice/build-word-list.ts
 */
import { writeFileSync } from "fs";
import { getAlphabet } from "../../data/alphabets";
import { getWordBank } from "../../data/wordBanks";
import { PUNJABI_PUZZLES } from "../../data/packsPart1";

type Item = { text: string; roman: string; meaning: string; group: string };
const seen = new Set<string>();
const items: Item[] = [];
const add = (text: string, roman: string, meaning: string, group: string) => {
  const t = (text || "").trim();
  if (!t || seen.has(t)) return;
  seen.add(t);
  items.push({ text: t, roman: roman || "", meaning: meaning || "", group });
};

const alpha = getAlphabet("pa") as any[];
for (const sec of alpha) for (const e of sec.entries) add(e.letter, e.sound, "Letter", "1 Letters");
for (const sec of alpha) for (const e of sec.entries) add(e.word, e.roman, e.meaning, "2 Letter words");

const bank = getWordBank("pa") as any[];
for (const w of bank) if (w.emoji) add(w.word, w.translit, w.meaningEn, "3 Picture words");
for (const w of bank) add(w.word, w.translit, w.meaningEn, "4 Puzzle words");

for (const p of PUNJABI_PUZZLES as any[]) {
  for (const w of p.words || []) add(w.word ?? w.text, w.translit ?? "", w.meaningEn ?? "", "5 Level words");
  for (const b of p.bonusWords || []) add(typeof b === "string" ? b : b.word, b.translit ?? "", b.meaningEn ?? "", "6 Bonus words");
}

writeFileSync("scripts/voice/pa-words.json", JSON.stringify(items));
const counts: Record<string, number> = {};
items.forEach((i) => (counts[i.group] = (counts[i.group] || 0) + 1));
console.log(items.length, counts, items.slice(0, 3), items[60]);
