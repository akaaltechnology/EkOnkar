/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { LanguageCode } from "../../types";
import { BankWord } from "../../utils/levelGenerator";
import { EN_BANK } from "./en";
import { PA_BANK } from "./pa";
import { HI_BANK } from "./hi";
import { ES_BANK, FR_BANK, DE_BANK, IT_BANK, PT_BANK, RU_BANK } from "./european";
import { JA_BANK, KO_BANK } from "./asian";
import { ZH_BANK } from "./zh";

const RAW: Record<LanguageCode, string> = {
  en: EN_BANK,
  pa: PA_BANK,
  hi: HI_BANK,
  es: ES_BANK,
  fr: FR_BANK,
  de: DE_BANK,
  it: IT_BANK,
  pt: PT_BANK,
  ru: RU_BANK,
  ja: JA_BANK,
  ko: KO_BANK,
  zh: ZH_BANK,
};

/** Letters/marks only — rejects placeholders, digits and spaces. */
const WORD_RE = /^[\p{L}\p{M}]+$/u;

export function parseBank(lang: LanguageCode, raw: string): BankWord[] {
  const out: BankWord[] = [];
  for (const line of raw.split("\n")) {
    const parts = line.trim().split("|").map((p) => p.trim());
    if (parts.length < 2 || !parts[0]) continue;
    let word: string, translit: string, meaningEn: string, emoji: string | undefined;
    if (lang === "en") {
      [word, meaningEn, emoji] = parts;
      translit = word.toLowerCase();
    } else {
      [word, translit, meaningEn, emoji] = parts;
    }
    if (!WORD_RE.test(word) || !meaningEn) continue;
    out.push({ word: word.normalize("NFC"), translit: translit || word, meaningEn, emoji: emoji || undefined });
  }
  return out;
}

const parsed = new Map<LanguageCode, BankWord[]>();
export function getWordBank(lang: LanguageCode): BankWord[] {
  if (!parsed.has(lang)) parsed.set(lang, parseBank(lang, RAW[lang] || ""));
  return parsed.get(lang)!;
}
