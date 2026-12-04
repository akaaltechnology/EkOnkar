/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { LanguageCode } from "../types";
import { getAlphabet } from "../data/alphabets";
import { getWordBank } from "../data/wordBanks";
import { LANGUAGE_PACKS } from "../puzzles";

/**
 * "Foundations" course for every language.
 *
 * Each lesson has a FIXED set of items (the same every time) that it teaches
 * first. Its quiz asks only about those items, so nothing in the quiz is new.
 * Wrong answer choices come from the same lesson and the same kind of thing
 * (letters from the same row of the alphabet, animals with animals, food
 * with food), so a question can't be answered just by spotting the odd one out.
 * Question styles rotate: picture → word, word → meaning, meaning → word,
 * listening, and word → picture. The final test mixes items from all lessons.
 */

export type LessonKind = "letters" | "animals" | "food" | "nature" | "everyday";

export type OptionStyle = "text" | "emoji" | "script";

export interface TeachCard {
  big: string;
  roman?: string;
  meaning?: string;
  note?: string;
  emoji?: string;
  say: string;
}

export interface Question {
  kind: LessonKind;
  type: string;
  prompt: string;
  promptBig?: string;
  promptEmoji?: string;
  say?: string;
  autoPlay?: boolean;
  options: string[];
  optionStyle: OptionStyle;
  answer: string;
  explain: string;
}

export interface Lesson {
  id: LessonKind;
  title: string;
  goal: string;
  emoji: string;
  tip: string;
}

export const LESSONS: Lesson[] = [
  {
    id: "letters",
    title: "Letters & sounds",
    goal: "Know 10 letters, their names and a word for each",
    emoji: "🔤",
    tip: "Say each letter's name out loud, then the word. The word always starts with that letter.",
  },
  {
    id: "animals",
    title: "Animals",
    goal: "Name 8 animals and birds",
    emoji: "🐾",
    tip: "Look at the picture, listen, then say the word yourself. Try to remember the sound, not just the shape.",
  },
  {
    id: "food",
    title: "Food & drink",
    goal: "Name 8 foods and drinks",
    emoji: "🍎",
    tip: "Use these words at mealtimes today — ask for food using its name.",
  },
  {
    id: "nature",
    title: "Nature & weather",
    goal: "Name 8 things in the world around you",
    emoji: "🌦️",
    tip: "Point outside: the sun, the sky, a tree. Say the word each time you see it.",
  },
  {
    id: "everyday",
    title: "Home, people & things",
    goal: "Name 8 everyday people and objects",
    emoji: "🏠",
    tip: "Find each thing in your home and say its name. Family words are great to practise with grandparents.",
  },
];

export const LESSON_PASS = 0.7;
export const EXAM_PASS = 0.8;
export const EXAM_QUESTIONS = 20;
export const ITEMS_PER_LESSON = 8;

// --- deterministic helpers ----------------------------------------------------

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function shuffle<T>(arr: T[], rnd: () => number = Math.random): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const firstMeaning = (m: string) => m.split(/[;/(]/)[0].trim();

// --- lesson items -------------------------------------------------------------

export interface WordItem {
  word: string;
  roman: string;
  meaning: string;
  emoji: string;
}

export interface LetterItem {
  letter: string;
  sound: string;
  word: string;
  roman: string;
  meaning: string;
  emoji: string;
  row: number;
}

/** First 10 letters of the chart that have a starting word, in chart order. */
export function letterItems(lang: LanguageCode): LetterItem[] {
  const out: LetterItem[] = [];
  getAlphabet(lang).forEach((sec) =>
    sec.entries.forEach((e, idx) => {
      if (e.word && e.emoji && !e.inside && e.meaning) {
        out.push({
          letter: e.letter,
          sound: e.sound,
          word: displayWord(lang, e.word),
          roman: e.roman || e.word,
          meaning: e.meaning,
          emoji: e.emoji,
          row: Math.floor(idx / 5),
        });
      }
    })
  );
  return out.slice(0, 10);
}

const wordCache = new Map<string, WordItem[]>();

/**
 * Beginner word lists for each topic, most useful first. Each language's
 * lesson takes the first 8 of these that exist in its word list or ABC chart.
 * Alternatives separated by "|" count as the same word (Home|House).
 */
const TOPIC_WORDS: Record<Exclude<LessonKind, "letters">, string[]> = {
  animals: [
    "Dog", "Cat", "Cow", "Horse", "Bird", "Fish", "Elephant", "Lion", "Duck", "Monkey",
    "Bear", "Rabbit|Hare", "Mouse", "Tiger", "Parrot", "Peacock", "Goat", "Frog", "Bee", "Owl",
    "Giraffe", "Zebra", "Turtle", "Fox", "Butterfly", "Whale", "Dolphin", "Penguin", "Sheep", "Pig",
    "Deer", "Chicken|Hen", "Panda", "Snake|Cobra", "Hedgehog", "Wolf", "Crab", "Squid",
  ],
  food: [
    "Apple", "Banana", "Mango", "Milk", "Water", "Bread|Bread / Flatbread", "Rice|Rice / Meal|Cooked rice", "Egg",
    "Tea", "Carrot", "Potato", "Tomato", "Orange", "Grapes", "Watermelon", "Juice",
    "Cheese", "Honey", "Lentils", "Peas", "Corn|Maize", "Cake", "Soup", "Salt",
    "Pear", "Lemon", "Peach", "Strawberry", "Ice cream", "Fruit", "Pineapple", "Cucumber", "Sushi", "Pasta",
  ],
  nature: [
    "Sun", "Moon", "Star", "Sky", "Cloud", "Rain", "Snow", "Wind|Wind / Air",
    "Tree", "Flower", "Fire", "River", "Sea|Sea / Ocean", "Mountain", "Leaf", "Rainbow",
    "Lake", "Forest|Forest / Jungle", "Day", "Night", "Earth", "Island", "Grass", "Ice|Ice / Snow",
  ],
  everyday: [
    "Mother|Mom", "Father|Dad", "Home|House", "Friend", "Book", "School", "Door", "Window",
    "Chair", "Bed", "Car", "Bus", "Ball", "Kite", "Pen", "Teacher",
    "Hand", "Eye", "Nose", "Ear", "Clock|Clock / Watch", "Shoe|Shoes", "Umbrella", "Train",
    "Table", "Baby", "Child", "Hat", "Boat", "Pencil",
  ],
};

interface Candidate {
  word: string;
  roman: string;
  meaning: string;
  emoji?: string;
}

/** Words written the normal way, so capital letters never give an answer away. */
export function displayWord(lang: LanguageCode, w: string): string {
  if (!["en", "es", "fr", "de", "it", "pt", "ru"].includes(lang)) return w;
  const lower = w.toLocaleLowerCase();
  return lang === "de" ? lower.charAt(0).toLocaleUpperCase() + lower.slice(1) : lower;
}

function candidates(lang: LanguageCode): Candidate[] {
  // ABC-chart words first: they were picked as the most familiar word for each letter.
  const fromAbc = getAlphabet(lang)
    .flatMap((s) => s.entries)
    .filter((e) => e.word && e.meaning)
    .map((e) => ({ word: e.word!, roman: e.roman || e.word!, meaning: e.meaning!, emoji: e.emoji }));
  const fromBank = getWordBank(lang).map((b) => ({ word: b.word, roman: b.translit, meaning: b.meaningEn, emoji: b.emoji }));
  const all = lang === "en" ? [...fromBank, ...fromAbc] : [...fromAbc, ...fromBank];
  const seen = new Set<string>();
  return all
    .map((c) => ({
      ...c,
      word: displayWord(lang, c.word),
      // one style for pronunciation guides: lowercase (kutta, gāṅ, nǐ hǎo)
      roman: lang === "en" ? c.roman : c.roman.toLocaleLowerCase(),
    }))
    .filter((c) => {
      // English: the "meaning" must be a definition, not the word repeated.
      if (lang === "en" && c.meaning.toLowerCase() === c.word.toLowerCase()) return false;
      if (seen.has(c.word)) return false;
      seen.add(c.word);
      return true;
    });
}

function meaningKeys(m: string): string[] {
  const whole = m.toLowerCase().trim();
  return [whole, ...whole.split(/[;/,(]/).map((x) => x.replace(/\)/g, "").trim())].filter(Boolean);
}

/** The 8 words a topic lesson teaches (fixed, beginner-first order). */
export function lessonWords(lang: LanguageCode, lesson: Exclude<LessonKind, "letters">): WordItem[] {
  const key = `${lang}:${lesson}`;
  const hit = wordCache.get(key);
  if (hit) return hit;
  const pool = candidates(lang).filter((c) => c.emoji);
  const items: WordItem[] = [];
  const usedWords = new Set<string>();
  const usedEmoji = new Set<string>();
  for (const topic of TOPIC_WORDS[lesson]) {
    if (items.length >= ITEMS_PER_LESSON) break;
    const alts = topic.toLowerCase().split("|");
    const match = pool.find(
      (c) =>
        !usedWords.has(c.word) &&
        !usedEmoji.has(c.emoji!) &&
        // short, single words suit beginners
        c.word.split(" ").length <= 2 &&
        (lang === "en" ? alts.includes(c.word.toLowerCase()) : meaningKeys(c.meaning).some((k) => alts.includes(k)))
    );
    if (!match) continue;
    usedWords.add(match.word);
    usedEmoji.add(match.emoji!);
    items.push({
      word: match.word,
      roman: match.roman,
      meaning: lang === "en" ? firstMeaning(match.meaning) : alts[0].replace(/^\w/, (ch) => ch.toUpperCase()),
      emoji: match.emoji!,
    });
  }
  wordCache.set(key, items);
  return items;
}

export function teachCards(lang: LanguageCode, lesson: LessonKind): TeachCard[] {
  if (lesson === "letters") {
    return letterItems(lang).map((e) => ({
      big: e.letter,
      roman: e.sound,
      meaning: `${e.word}${e.roman && e.roman.toLowerCase() !== e.word.toLowerCase() ? ` (${e.roman})` : ""} — ${e.meaning}`,
      emoji: e.emoji,
      note: `${e.letter} as in ${e.word}`,
      say: `${e.letter}, ${e.word}`,
    }));
  }
  return lessonWords(lang, lesson).map((w) => ({
    big: w.word,
    roman: lang === "en" ? undefined : w.roman,
    meaning: w.meaning,
    emoji: w.emoji,
    say: w.word,
  }));
}

/** Pick `n` distractors, preferring ones most like the answer. */
function pickDistractors<T>(answer: T, pool: T[], n: number, score: (x: T) => number, rnd: () => number): T[] {
  return shuffle(pool.filter((x) => x !== answer), rnd)
    .sort((a, b) => score(b) - score(a))
    .slice(0, n);
}

function letterQuestions(lang: LanguageCode, rnd: () => number): Question[] {
  const items = letterItems(lang);
  const types = ["word-to-letter", "letter-to-word", "name-to-letter", "picture-to-letter"];
  return items.map((it, i) => {
    const similar = (x: LetterItem) => (x.row === it.row ? 2 : 0) + rnd();
    const others = pickDistractors(it, items, 3, similar, rnd);
    const type = types[i % types.length];
    if (type === "letter-to-word") {
      return {
        kind: "letters", type,
        prompt: `Which word starts with this letter?`,
        promptBig: it.letter,
        say: it.letter,
        options: shuffle([it.word, ...others.map((o) => o.word)], rnd),
        optionStyle: "script",
        answer: it.word,
        explain: `${it.word} (${it.meaning}) starts with ${it.letter}.`,
      };
    }
    if (type === "name-to-letter") {
      return {
        kind: "letters", type,
        prompt: `Which letter is called “${it.sound}”?`,
        say: it.letter,
        options: shuffle([it.letter, ...others.map((o) => o.letter)], rnd),
        optionStyle: "script",
        answer: it.letter,
        explain: `${it.letter} is called “${it.sound}”, as in ${it.word}.`,
      };
    }
    if (type === "picture-to-letter") {
      return {
        kind: "letters", type,
        prompt: `${it.meaning}: which letter does the word start with?`,
        promptEmoji: it.emoji,
        say: it.word,
        options: shuffle([it.letter, ...others.map((o) => o.letter)], rnd),
        optionStyle: "script",
        answer: it.letter,
        explain: `${it.meaning} is ${it.word}, which starts with ${it.letter}.`,
      };
    }
    return {
      kind: "letters", type,
      prompt: `Which letter does this word start with?`,
      promptBig: it.word,
      promptEmoji: it.emoji,
      say: it.word,
      options: shuffle([it.letter, ...others.map((o) => o.letter)], rnd),
      optionStyle: "script",
      answer: it.letter,
      explain: `${it.word} (${it.meaning}) starts with ${it.letter}.`,
    };
  });
}

function wordQuestions(lang: LanguageCode, lesson: Exclude<LessonKind, "letters">, rnd: () => number): Question[] {
  const items = lessonWords(lang, lesson);
  const nameEn = LANGUAGE_PACKS[lang].nameEn;
  const types = ["picture-to-word", "word-to-meaning", "listen-to-word", "meaning-to-word", "word-to-picture"];
  const len = (w: string) => [...w].length;
  return items.map((it, i) => {
    // Prefer distractors of similar length, so length alone gives nothing away.
    const others = pickDistractors(it, items, 3, (x) => -Math.abs(len(x.word) - len(it.word)) + rnd(), rnd);
    const romanNote = lang === "en" ? "" : ` (${it.roman})`;
    const type = types[i % types.length];
    switch (type) {
      case "word-to-meaning":
        return {
          kind: lesson, type,
          prompt: "What does this word mean?",
          promptBig: it.word,
          say: it.word,
          options: shuffle([it.meaning, ...others.map((o) => o.meaning)], rnd),
          optionStyle: "text",
          answer: it.meaning,
          explain: `${it.word}${romanNote} means “${it.meaning}”.`,
        };
      case "listen-to-word":
        return {
          kind: lesson, type,
          prompt: "Listen, then choose the word you heard.",
          promptBig: "🔊",
          say: it.word,
          autoPlay: true,
          options: shuffle([it.word, ...others.map((o) => o.word)], rnd),
          optionStyle: "script",
          answer: it.word,
          explain: `You heard ${it.word}${romanNote}: “${it.meaning}”.`,
        };
      case "meaning-to-word":
        return {
          kind: lesson, type,
          prompt: `How do you say “${it.meaning}” in ${nameEn}?`,
          options: shuffle([it.word, ...others.map((o) => o.word)], rnd),
          optionStyle: "script",
          answer: it.word,
          explain: `“${it.meaning}” is ${it.word}${romanNote}.`,
        };
      case "word-to-picture":
        return {
          kind: lesson, type,
          prompt: "Which picture shows this word?",
          promptBig: it.word,
          say: it.word,
          options: shuffle([it.emoji, ...others.map((o) => o.emoji)], rnd),
          optionStyle: "emoji",
          answer: it.emoji,
          explain: `${it.word}${romanNote} means “${it.meaning}” ${it.emoji}.`,
        };
      default:
        return {
          kind: lesson, type,
          prompt: `Which ${nameEn} word matches the picture?`,
          promptEmoji: it.emoji,
          options: shuffle([it.word, ...others.map((o) => o.word)], rnd),
          optionStyle: "script",
          answer: it.word,
          explain: `${it.emoji} is ${it.word}${romanNote}: “${it.meaning}”.`,
        };
    }
  });
}

/** Quiz for one lesson: one question per taught item, styles rotating. */
export function makeQuestions(lang: LanguageCode, lesson: LessonKind): Question[] {
  const rnd = Math.random;
  const qs = lesson === "letters" ? letterQuestions(lang, rnd) : wordQuestions(lang, lesson, rnd);
  return shuffle(qs, rnd);
}

/** Lessons that have enough content in this language. */
export function availableLessons(lang: LanguageCode): Lesson[] {
  return LESSONS.filter((l) =>
    l.id === "letters" ? letterItems(lang).length >= 4 : lessonWords(lang, l.id as Exclude<LessonKind, "letters">).length >= 4
  );
}

/** Final test: 4 questions from each lesson (with the style rotated), mixed. */
export function makeExam(lang: LanguageCode): Question[] {
  const lessons = availableLessons(lang);
  const per = Math.ceil(EXAM_QUESTIONS / lessons.length);
  const seed = hash(`${lang}:${Date.now()}`);
  let n = seed;
  const rnd = () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
    return n / 4294967296;
  };
  return shuffle(
    lessons.flatMap((l) => shuffle(makeQuestions(lang, l.id), rnd).slice(0, per)),
    rnd
  ).slice(0, EXAM_QUESTIONS);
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
