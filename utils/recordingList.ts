/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * The letters and words to record for a language, most useful first:
 * alphabet letters, their example words, picture words, then the other puzzle words.
 */
import { getAlphabet } from "../data/alphabets";
import { getWordBank } from "../data/wordBanks";
import { LanguageCode } from "../types";

export interface RecordItem {
  text: string;
  roman: string;
  meaning: string;
  group: "Letters" | "Letter words" | "Picture words" | "Puzzle words" | "Added words";
}

export function buildRecordingList(lang: LanguageCode, extra: { word: string; translit?: string | null; meaningEn?: string | null }[] = []): RecordItem[] {
  const seen = new Set<string>();
  const out: RecordItem[] = [];
  const add = (text: string | undefined, roman: string | undefined, meaning: string | undefined, group: RecordItem["group"]) => {
    const t = (text || "").normalize("NFC").trim();
    if (!t || seen.has(t)) return;
    seen.add(t);
    out.push({ text: t, roman: roman || "", meaning: meaning || "", group });
  };
  try {
    const alpha = getAlphabet(lang) as unknown as { entries: { letter: string; sound: string; word: string; roman: string; meaning: string }[] }[];
    for (const sec of alpha || []) for (const e of sec.entries) add(e.letter, e.sound, "", "Letters");
    for (const sec of alpha || []) for (const e of sec.entries) add(e.word, e.roman, e.meaning, "Letter words");
  } catch {
    /* no alphabet chart for this language */
  }
  const bank = (getWordBank(lang) || []) as unknown as { word: string; translit?: string; meaningEn?: string; emoji?: string }[];
  for (const w of bank) if (w.emoji) add(w.word, w.translit, w.meaningEn, "Picture words");
  for (const w of extra) add(w.word, w.translit ?? "", w.meaningEn ?? "", "Added words");
  for (const w of bank) add(w.word, w.translit, w.meaningEn, "Puzzle words");
  return out;
}
