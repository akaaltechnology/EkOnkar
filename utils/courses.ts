/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { LanguageCode } from "../types";
import { getAlphabet } from "../data/alphabets";
import { getWordBank } from "../data/wordBanks";
import { LANGUAGE_PACKS } from "../puzzles";

/**
 * "Foundations" course for every language: 4 lessons and a final test.
 * Content is built from the language's ABC chart and word bank, so every
 * language gets a course. Passing the final test (80%+) earns a certificate.
 */

export type LessonKind = "letters" | "words" | "meanings" | "listening";

export interface TeachCard {
  big: string;
  sub?: string;
  emoji?: string;
  say: string;
}

export interface Question {
  kind: LessonKind;
  prompt: string;
  promptBig?: string;
  promptEmoji?: string;
  say?: string;
  options: string[];
  answer: string;
  explain: string;
}

export interface Lesson {
  id: LessonKind;
  title: string;
  goal: string;
  emoji: string;
}

export const LESSONS: Lesson[] = [
  { id: "letters", title: "Letters & sounds", goal: "Recognise letters and the sounds they start", emoji: "🔤" },
  { id: "words", title: "First words", goal: "Match everyday words to pictures", emoji: "🖼️" },
  { id: "meanings", title: "What words mean", goal: "Know the meaning of common words", emoji: "💡" },
  { id: "listening", title: "Listening", goal: "Hear a word and find it", emoji: "👂" },
];

export const LESSON_PASS = 0.7;
export const EXAM_PASS = 0.8;
export const EXAM_QUESTIONS = 20;

function shuffle<T>(arr: T[], rnd: () => number = Math.random): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function letterItems(lang: LanguageCode) {
  return getAlphabet(lang)
    .flatMap((s) => s.entries)
    .filter((e) => e.word && e.emoji && !e.inside && e.word !== e.letter);
}

function pictureWords(lang: LanguageCode) {
  const seen = new Set<string>();
  return getWordBank(lang).filter((w) => {
    if (!w.emoji || seen.has(w.emoji) || seen.has(w.word)) return false;
    seen.add(w.emoji);
    seen.add(w.word);
    return true;
  });
}

function meaningWords(lang: LanguageCode) {
  const seen = new Set<string>();
  return getWordBank(lang).filter((w) => {
    const m = w.meaningEn.split(/[;/]/)[0].trim();
    if (seen.has(m) || seen.has(w.word) || m.length > 28) return false;
    seen.add(m);
    seen.add(w.word);
    return true;
  });
}

export function teachCards(lang: LanguageCode, lesson: LessonKind): TeachCard[] {
  const latin = lang === "en";
  if (lesson === "letters") {
    return letterItems(lang).slice(0, 10).map((e) => ({
      big: e.letter,
      sub: `${e.word}${e.roman && e.roman.toLowerCase() !== e.word!.toLowerCase() ? ` (${e.roman})` : ""} · ${e.meaning}`,
      emoji: e.emoji,
      say: `${e.letter}, ${e.word}`,
    }));
  }
  if (lesson === "words") {
    return pictureWords(lang).slice(0, 10).map((w) => ({
      big: w.word,
      sub: latin ? w.meaningEn : `${w.translit} · ${w.meaningEn}`,
      emoji: w.emoji,
      say: w.word,
    }));
  }
  if (lesson === "meanings") {
    return meaningWords(lang).slice(10, 20).map((w) => ({
      big: w.word,
      sub: latin ? w.meaningEn : `${w.translit} · ${w.meaningEn}`,
      emoji: w.emoji,
      say: w.word,
    }));
  }
  return pictureWords(lang).slice(10, 18).map((w) => ({
    big: "🔊",
    sub: `${w.word}${latin ? "" : ` · ${w.translit}`} · ${w.meaningEn}`,
    emoji: w.emoji,
    say: w.word,
  }));
}

export function makeQuestions(lang: LanguageCode, lesson: LessonKind, count: number): Question[] {
  const nameEn = LANGUAGE_PACKS[lang].nameEn;
  if (lesson === "letters") {
    const items = letterItems(lang);
    return shuffle(items).slice(0, count).map((e) => {
      const wrong = shuffle(items.filter((x) => x.letter !== e.letter)).slice(0, 3).map((x) => x.letter);
      return {
        kind: lesson,
        prompt: `Which letter does this word start with?`,
        promptBig: e.word,
        promptEmoji: e.emoji,
        say: e.word,
        options: shuffle([e.letter, ...wrong]),
        answer: e.letter,
        explain: `${e.word} (${e.meaning}) starts with ${e.letter}.`,
      };
    });
  }
  if (lesson === "words" || lesson === "listening") {
    const items = pictureWords(lang);
    return shuffle(items).slice(0, count).map((w) => {
      const wrong = shuffle(items.filter((x) => x.word !== w.word)).slice(0, 3).map((x) => x.word);
      return lesson === "words"
        ? {
            kind: lesson,
            prompt: `Which ${nameEn} word matches the picture?`,
            promptEmoji: w.emoji,
            options: shuffle([w.word, ...wrong]),
            answer: w.word,
            explain: `${w.word} means “${w.meaningEn}”.`,
          }
        : {
            kind: lesson,
            prompt: "Listen, then choose the word you heard.",
            promptBig: "🔊",
            say: w.word,
            options: shuffle([w.word, ...wrong]),
            answer: w.word,
            explain: `You heard ${w.word} (${w.translit}) — “${w.meaningEn}”.`,
          };
    });
  }
  const items = meaningWords(lang);
  return shuffle(items).slice(0, count).map((w) => {
    const m = (x: { meaningEn: string }) => x.meaningEn.split(/[;/]/)[0].trim();
    const wrong = shuffle(items.filter((x) => m(x) !== m(w))).slice(0, 3).map(m);
    return {
      kind: lesson,
      prompt: "What does this word mean?",
      promptBig: w.word,
      say: w.word,
      options: shuffle([m(w), ...wrong]),
      answer: m(w),
      explain: `${w.word} (${w.translit}) means “${w.meaningEn}”.`,
    };
  });
}

export function makeExam(lang: LanguageCode): Question[] {
  const per = Math.ceil(EXAM_QUESTIONS / LESSONS.length);
  return shuffle(LESSONS.flatMap((l) => makeQuestions(lang, l.id, per))).slice(0, EXAM_QUESTIONS);
}

// ---------------------------------------------------------------------------
// Progress & certificates (saved per family profile on this device)
// ---------------------------------------------------------------------------

export interface CourseProgress {
  passed: LessonKind[];
  best: Partial<Record<LessonKind, number>>;
}

export interface Certificate {
  id: string;
  name: string;
  language: LanguageCode;
  course: string;
  scorePct: number;
  issuedAt: number;
}

const PROGRESS_KEY = "ekonkar_course_progress_v1";
const CERTS_KEY = "ekonkar_certificates_v1";

export function loadCourseProgress(lang: LanguageCode): CourseProgress {
  try {
    const all = JSON.parse(localStorage.getItem(PROGRESS_KEY) || "{}");
    return all[lang] || { passed: [], best: {} };
  } catch {
    return { passed: [], best: {} };
  }
}

export function saveLessonResult(lang: LanguageCode, lesson: LessonKind, pct: number): CourseProgress {
  let all: Record<string, CourseProgress> = {};
  try {
    all = JSON.parse(localStorage.getItem(PROGRESS_KEY) || "{}");
  } catch {
    // ignore
  }
  const prev = all[lang] || { passed: [], best: {} };
  const next: CourseProgress = {
    passed: pct >= LESSON_PASS && !prev.passed.includes(lesson) ? [...prev.passed, lesson] : prev.passed,
    best: { ...prev.best, [lesson]: Math.max(prev.best[lesson] ?? 0, pct) },
  };
  all[lang] = next;
  try {
    localStorage.setItem(PROGRESS_KEY, JSON.stringify(all));
  } catch {
    // ignore
  }
  return next;
}

export function loadCertificates(): Certificate[] {
  try {
    return JSON.parse(localStorage.getItem(CERTS_KEY) || "[]");
  } catch {
    return [];
  }
}

function fnv(s: string): string {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36).toUpperCase().padStart(7, "0").slice(0, 7);
}

/** Certificate ID: EKO-PA-20261202-XXXXXXX (last part is a check code). */
export function certificateId(name: string, lang: LanguageCode, issuedAt: number, scorePct: number): string {
  const d = new Date(issuedAt);
  const ymd = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;
  return `EKO-${lang.toUpperCase()}-${ymd}-${fnv(`${name.trim().toLowerCase()}|${lang}|${ymd}|${scorePct}`)}`;
}

export function issueCertificate(name: string, lang: LanguageCode, scorePct: number): Certificate {
  const issuedAt = Date.now();
  const cert: Certificate = {
    id: certificateId(name, lang, issuedAt, scorePct),
    name: name.trim(),
    language: lang,
    course: `${LANGUAGE_PACKS[lang].nameEn} Foundations`,
    scorePct,
    issuedAt,
  };
  const list = [cert, ...loadCertificates().filter((c) => c.language !== lang)];
  try {
    localStorage.setItem(CERTS_KEY, JSON.stringify(list));
  } catch {
    // ignore
  }
  return cert;
}

/** Link anyone can open to view (and check the code of) a certificate. */
export function certificateLink(c: Certificate): string {
  const base = typeof window !== "undefined" ? `${window.location.origin}${window.location.pathname}` : "";
  const p = new URLSearchParams({
    cert: c.id,
    n: c.name,
    s: String(c.scorePct),
    t: String(c.issuedAt),
  });
  return `${base}?${p.toString()}`;
}

/** Re-computes the check code from the link's details. */
export function checkCertificate(id: string, name: string, scorePct: number, issuedAt: number): boolean {
  const lang = id.split("-")[1]?.toLowerCase() as LanguageCode;
  if (!lang || !LANGUAGE_PACKS[lang]) return false;
  return certificateId(name, lang, issuedAt, scorePct) === id;
}
