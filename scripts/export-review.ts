/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Exports one CSV per language for native-speaker review:
 *   bun run scripts/export-review.ts
 * Files go to review/<language>.csv (UTF-8 with BOM so Excel shows every script).
 */
import { writeFileSync, mkdirSync } from "fs";
import { LANGUAGE_PACKS } from "../puzzles";
import { getAlphabet } from "../data/alphabets";
import { getWordBank } from "../data/wordBanks";
import { LANGUAGE_STORIES } from "../data/languageStories";
import { LESSONS, lessonWords, letterItems, LessonKind } from "../utils/courses";
import { getLevelPuzzle, getTotalLevels } from "../utils/levels";
import { LanguageCode } from "../types";

const esc = (v: unknown) => {
  const s = String(v ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

mkdirSync("review", { recursive: true });
const header = ["Section", "Item", "Pronunciation", "English meaning", "Picture", "Used in", "Correct? (Y/N)", "Correction / comment"];

for (const lang of Object.keys(LANGUAGE_PACKS) as LanguageCode[]) {
  const rows: unknown[][] = [];
  const usage = new Map<string, Set<string>>();
  const use = (w: string, where: string) => {
    if (!usage.has(w)) usage.set(w, new Set());
    usage.get(w)!.add(where);
  };
  const total = getTotalLevels(lang);
  for (let l = 1; l <= total; l++) {
    const p = getLevelPuzzle(lang, l);
    p.words.forEach((w) => use(w.word, `level ${l}`));
    (p.bonusWords || []).forEach((w) => use(w.word, `bonus ${l}`));
  }
  LESSONS.forEach((les) => {
    if (les.id === "letters") letterItems(lang).forEach((i) => use(i.word, "course: letters"));
    else lessonWords(lang, les.id as Exclude<LessonKind, "letters">).forEach((i) => use(i.word, `course: ${les.title}`));
  });
  const where = (w: string) => {
    const s = usage.get(w);
    if (!s) return "";
    const list = [...s];
    return list.length > 4 ? `${list.slice(0, 4).join("; ")} … (+${list.length - 4})` : list.join("; ");
  };

  getAlphabet(lang).forEach((sec) =>
    sec.entries.forEach((e) =>
      rows.push([`ABC chart — ${sec.title}`, `${e.letter} → ${e.word ?? "(no word)"}`, `${e.sound}${e.roman ? ` / ${e.roman}` : ""}`, e.meaning ?? "", e.emoji ?? "", "Kids corner, Courses", "", ""])
    )
  );
  LESSONS.filter((l) => l.id !== "letters").forEach((les) =>
    lessonWords(lang, les.id as Exclude<LessonKind, "letters">).forEach((w) =>
      rows.push([`Course lesson — ${les.title}`, w.word, w.roman, w.meaning, w.emoji, "Courses", "", ""])
    )
  );
  const seen = new Set<string>();
  const pushWord = (section: string, w: { word: string; translit: string; meaningEn: string; emoji?: string }) => {
    if (seen.has(w.word)) return;
    seen.add(w.word);
    rows.push([section, w.word, w.translit, w.meaningEn, w.emoji ?? "", where(w.word), "", ""]);
  };
  LANGUAGE_PACKS[lang].puzzles.forEach((p) => {
    p.words.forEach((w) => pushWord("Hand-made puzzle word", w));
    (p.bonusWords || []).forEach((w) => pushWord("Hand-made puzzle bonus word", w));
  });
  getWordBank(lang).forEach((w) => pushWord("Word list (levels)", w));

  const st = LANGUAGE_STORIES[lang];
  rows.push(["Language story", "Origin", "", st.origin, "", "Languages page", "", ""]);
  st.timeline.forEach((t) => rows.push(["Language story — timeline", t.when, "", t.what, "", "Languages page", "", ""]));
  st.facts.forEach((f) => rows.push(["Language story — fact", "", "", f, "", "Languages page", "", ""]));
  rows.push(["Language story — phrase", st.hello.text, st.hello.roman, "Hello", "", "Languages page", "", ""]);
  rows.push(["Language story — phrase", st.thanks.text, st.thanks.roman, "Thank you", "", "Languages page", "", ""]);

  const csv = "﻿" + [header, ...rows].map((r) => r.map(esc).join(",")).join("\r\n") + "\r\n";
  const name = LANGUAGE_PACKS[lang].nameEn.toLowerCase().replace(/\s+/g, "-");
  writeFileSync(`review/${lang}-${name}.csv`, csv);
  console.log(`review/${lang}-${name}.csv  ${rows.length} rows`);
}
