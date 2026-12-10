/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Picture Quest: the Kids corner picture game.
 * Three modes (picture → word, word → picture, mixed), 10-round sessions with a progress bar,
 * score, streaks, hints, a back button and a results screen with stars and a best score.
 */

import React, { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, Lightbulb, RotateCcw, Volume2, Home, Check, X } from "lucide-react";
import Emoji from "./Emoji";
import Confetti from "./Confetti";
import { LanguageCode } from "../types";
import { LANGUAGE_PACKS } from "../puzzles";
import { getAlphabet } from "../data/alphabets";
import { getWordBank } from "../data/wordBanks";
import { useLiveContent } from "../utils/liveContent";
import { speakWord } from "../utils/wordMeanings";
import { emojiKey, fluentEmojiUrl } from "../utils/fluentEmoji";
import { PICTURE_NAMES } from "../utils/pictureNames";

const STOP = new Set(["face", "with", "and", "the", "button", "symbol", "person", "light", "skin", "tone"]);
const stem = (w: string) => w.replace(/(ies)$/, "y").replace(/(es|s)$/, "");
const tokens = (text: string) =>
  text
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter((w) => w.length >= 3 && !STOP.has(w))
    .map(stem);

/** True when the picture clearly shows the word: the picture's name shares a word with the meaning. */
function pictureMatches(emoji: string, meaningEn: string, englishWord?: string): boolean {
  const name = PICTURE_NAMES[emojiKey(emoji)];
  if (!name) return false;
  const want = new Set(tokens(name));
  return tokens(`${meaningEn} ${englishWord || ""}`).some((t) => want.has(t));
}

type Sfx = "select" | "correct" | "bonus" | "error" | "win" | "click";
type Mode = "pic2word" | "word2pic" | "mixed";
type Phase = "menu" | "play" | "done";

interface Item {
  word: string;
  translit: string;
  meaningEn: string;
  emoji: string;
  /** Picture uploaded in the admin portal (data URL); shown instead of the emoji. */
  image?: string | null;
}

/** The item's picture: an uploaded image, or the emoji artwork. */
const Pic: React.FC<{ item: Item; size: number }> = ({ item, size }) =>
  item.image ? (
    <img src={item.image} alt="" aria-hidden="true" draggable={false} width={size} height={size}
      style={{ width: size, height: size, objectFit: "contain" }} />
  ) : (
    <Emoji e={item.emoji} size={size} />
  );

interface Round {
  kind: "pic2word" | "word2pic";
  answer: Item;
  options: Item[];
}

interface RoundResult {
  item: Item;
  firstTry: boolean;
  points: number;
}

const ROUNDS = 10;
const BEST_KEY = "ekonkar_picture_quest_best_v1";
const CHEERS = ["Shabash!", "Great job!", "Wow!", "You got it!", "Super!", "Brilliant!", "Amazing!"];
const TRY_AGAIN = ["Try again!", "Almost!", "Have another go!", "So close!"];
const STAGES = [
  "from-[#FFE7D1] to-[#FFD0E1]",
  "from-[#DCEBFF] to-[#E9DDFF]",
  "from-[#D8F7E9] to-[#DDF3FF]",
  "from-[#FFF1C9] to-[#FFDCC7]",
  "from-[#EDE0FF] to-[#FFDDEB]",
];

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function loadBest(): Record<string, number> {
  try {
    return JSON.parse(localStorage.getItem(BEST_KEY) || "{}") || {};
  } catch {
    return {};
  }
}

function saveBest(all: Record<string, number>) {
  try {
    localStorage.setItem(BEST_KEY, JSON.stringify(all));
  } catch {
    // storage unavailable: ignore
  }
}

const MODES: { id: Mode; title: string; sub: string; icon: string }[] = [
  { id: "pic2word", title: "Find the word", sub: "See a picture, pick its word", icon: "🖼️" },
  { id: "word2pic", title: "Find the picture", sub: "Hear a word, pick its picture", icon: "👂" },
  { id: "mixed", title: "Mix it up", sub: "A bit of both, for champions", icon: "🌈" },
];

interface Props {
  lang: LanguageCode;
  playSfx: (s: Sfx) => void;
  onCorrect: () => void;
  onPlayingChange?: (playing: boolean) => void;
  /** Whether the Premium games and Hard mode are unlocked. */
  premium?: boolean;
  onUpgrade?: (feature: "pictureModes" | "pictureHard") => void;
}

const PictureQuest: React.FC<Props> = ({ lang, playSfx, onCorrect, onPlayingChange, premium = true, onUpgrade }) => {
  const pack = LANGUAGE_PACKS[lang];

  const live = useLiveContent();
  const liveWords = useMemo(() => live.words.filter((w) => w.lang === lang), [live.words, lang]);
  const items = useMemo<Item[]>(() => {
    const seen = new Set<string>();
    const fromAbc = getAlphabet(lang)
      .flatMap((s) => s.entries)
      .filter((e) => e.word && e.emoji)
      .map((e) => ({ word: e.word!, translit: e.roman || e.word!, meaningEn: e.meaning || "", emoji: e.emoji! }));
    const fromBank = getWordBank(lang)
      .filter((w) => w.emoji)
      .map((w) => ({ word: w.word, translit: w.translit || w.word, meaningEn: w.meaningEn || "", emoji: w.emoji! }));
    // Words and pictures published from the admin portal come first.
    const fromAdmin: Item[] = liveWords
      .filter((w) => w.image || w.emoji)
      .map((w) => ({ word: w.word, translit: w.translit || w.word, meaningEn: w.meaningEn || "", emoji: w.emoji || w.id, image: w.image }));
    fromAdmin.forEach((w) => {
      seen.add(w.word);
      seen.add(w.emoji);
    });
    return [...fromAdmin, ...[...fromAbc, ...fromBank].filter((w) => {
      // Only words with a proper picture, and no duplicate pictures or words.
      if (!fluentEmojiUrl(w.emoji) || seen.has(w.emoji) || seen.has(w.word)) return false;
      if (!pictureMatches(w.emoji, w.meaningEn, lang === "en" ? w.word : undefined)) return false;
      seen.add(w.emoji);
      seen.add(w.word);
      return true;
    })];
  }, [lang, liveWords]);

  const [phase, setPhase] = useState<Phase>("menu");
  const [mode, setMode] = useState<Mode>("pic2word");
  const [choices, setChoices] = useState<3 | 4>(3);
  const [rounds, setRounds] = useState<Round[]>([]);
  const [idx, setIdx] = useState(0);
  const [wrong, setWrong] = useState<string[]>([]);
  const [hidden, setHidden] = useState<string[]>([]);
  const [solved, setSolved] = useState(false);
  const [results, setResults] = useState<RoundResult[]>([]);
  const [streak, setStreak] = useState(0);
  const [score, setScore] = useState(0);
  const [burst, setBurst] = useState<{ id: number; text: string } | null>(null);
  const [mascot, setMascot] = useState("Ready for a picture adventure?");
  const [best, setBest] = useState<Record<string, number>>(() => loadBest());
  const [newBest, setNewBest] = useState(false);
  const timer = useRef<number | null>(null);

  const bestKey = `${lang}:${mode}:${choices}`;

  useEffect(() => {
    onPlayingChange?.(phase === "play");
  }, [phase, onPlayingChange]);

  useEffect(() => {
    // Switching language returns to the menu.
    setPhase("menu");
    return () => {
      if (timer.current) window.clearTimeout(timer.current);
    };
  }, [lang]);

  const round = rounds[idx];

  // Read the word aloud at the start of "find the picture" rounds.
  useEffect(() => {
    if (phase === "play" && round?.kind === "word2pic") speakWord(round.answer.word, lang);
  }, [phase, idx, round, lang]);

  if (items.length < 4) {
    return (
      <div className="bg-white rounded-[2rem] shadow-lg p-8 text-center font-bold text-slate-600">
        More pictures for {pack.nameEn} are coming soon.
      </div>
    );
  }

  const start = () => {
    const picks: Item[] = shuffle<Item>(items).slice(0, ROUNDS);
    const made: Round[] = picks.map((answer: Item, i: number): Round => {
      const kind: Round["kind"] = mode === "mixed" ? (i % 2 === 0 ? "pic2word" : "word2pic") : mode;
      const others: Item[] = shuffle<Item>(items.filter((x) => x.word !== answer.word)).slice(0, choices - 1);
      return { kind, answer, options: shuffle<Item>([answer, ...others]) };
    });
    playSfx("click");
    setRounds(made);
    setIdx(0);
    setWrong([]);
    setHidden([]);
    setSolved(false);
    setResults([]);
    setStreak(0);
    setScore(0);
    setNewBest(false);
    setMascot(mode === "word2pic" ? "Listen, then tap the right picture!" : "Which word matches the picture?");
    setPhase("play");
  };

  const finish = (all: RoundResult[], total: number) => {
    const prev = best[bestKey] || 0;
    if (total > prev) {
      const next = { ...best, [bestKey]: total };
      setBest(next);
      saveBest(next);
      setNewBest(prev > 0);
    }
    playSfx("win");
    setPhase("done");
  };

  const choose = (opt: Item) => {
    if (!round || solved || wrong.includes(opt.word)) return;
    if (opt.word === round.answer.word) {
      const firstTry = wrong.length === 0;
      const s = firstTry ? streak + 1 : 0;
      const pts = Math.max(2, (firstTry ? 10 + Math.min(s - 1, 5) * 2 : 4) - (hidden.length ? 3 : 0));
      playSfx(firstTry && s >= 3 ? "bonus" : "correct");
      speakWord(round.answer.word, lang);
      onCorrect();
      setSolved(true);
      setStreak(s);
      setScore((v) => v + pts);
      setBurst({ id: Date.now(), text: `+${pts}` });
      setMascot(s >= 3 ? `${CHEERS[s % CHEERS.length]} ${s} in a row!` : CHEERS[(idx + s) % CHEERS.length]);
      const nextResults = [...results, { item: round.answer, firstTry, points: pts }];
      setResults(nextResults);
      timer.current = window.setTimeout(() => {
        if (idx + 1 >= rounds.length) {
          finish(nextResults, score + pts);
        } else {
          const nk = rounds[idx + 1].kind;
          setIdx(idx + 1);
          setWrong([]);
          setHidden([]);
          setSolved(false);
          setMascot(nk === "word2pic" ? "Listen, then tap the right picture!" : "Which word matches the picture?");
        }
      }, 1250);
    } else {
      playSfx("error");
      setWrong((w) => [...w, opt.word]);
      setStreak(0);
      setMascot(TRY_AGAIN[(wrong.length + idx) % TRY_AGAIN.length]);
    }
  };

  const giveHint = () => {
    if (!round || solved || hidden.length) return;
    const candidates = round.options.filter((o) => o.word !== round.answer.word && !wrong.includes(o.word));
    if (!candidates.length) return;
    playSfx("select");
    setHidden([candidates[0].word]);
    setMascot("I took one away. You can do it!");
  };

  const exitToMenu = () => {
    if (timer.current) window.clearTimeout(timer.current);
    playSfx("click");
    setPhase("menu");
    setMascot("Ready for a picture adventure?");
  };

  /* ------------------------------ MENU ------------------------------ */
  if (phase === "menu") {
    const preview = items.slice(0, 5);
    return (
      <div className="space-y-5">
        <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#7C4DFF] via-[#A35BFF] to-[#FF7A2F] p-6 sm:p-8 text-white shadow-xl">
          <div className="absolute -right-10 -top-10 w-48 h-48 rounded-full bg-white/15" aria-hidden="true" />
          <div className="absolute right-24 -bottom-16 w-40 h-40 rounded-full bg-white/10" aria-hidden="true" />
          <div className="relative flex flex-col sm:flex-row sm:items-center gap-5">
            <div className="flex-1">
              <p className="text-sm font-bold uppercase tracking-widest text-white/80">Picture Quest · {pack.nameEn}</p>
              <h2 className="text-3xl sm:text-4xl font-extrabold leading-tight mt-1">Match pictures and words!</h2>
              <p className="mt-2 font-semibold text-white/90">10 rounds · earn stars · beat your best score</p>
            </div>
            <div className="flex -space-x-3" aria-hidden="true">
              {preview.map((p, i) => (
                <motion.div
                  key={p.word}
                  className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-white/95 grid place-items-center shadow-lg"
                  animate={{ y: [0, -8, 0] }}
                  transition={{ duration: 2.4, repeat: Infinity, delay: i * 0.25, ease: "easeInOut" }}
                  style={{ rotate: (i - 2) * 6 }}
                >
                  <Emoji e={p.emoji} size={44} />
                </motion.div>
              ))}
            </div>
          </div>
        </div>

        <div>
          <h3 className="text-lg font-extrabold text-slate-800 mb-2">Choose a game</h3>
          <div className="grid sm:grid-cols-3 gap-3">
            {MODES.map((m) => {
              const on = mode === m.id;
              const b = best[`${lang}:${m.id}:${choices}`];
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => {
                    playSfx("click");
                    if (!premium && m.id !== "pic2word") {
                      onUpgrade?.("pictureModes");
                      return;
                    }
                    setMode(m.id);
                  }}
                  aria-pressed={on}
                  className={`text-left rounded-3xl p-4 min-h-[88px] flex items-center gap-3 transition-all border-2 ${
                    on
                      ? "bg-white border-[#FF7A2F] shadow-[0_6px_0_#F2C3A3]"
                      : "bg-white/70 border-transparent shadow-sm hover:bg-white"
                  }`}
                >
                  <span className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#FFF1E2] to-[#F1E6FF] grid place-items-center shrink-0">
                    <Emoji e={m.icon} size={34} />
                  </span>
                  <span className="min-w-0">
                    <span className="block font-extrabold text-slate-900 text-lg leading-tight">{m.title}</span>
                    <span className="block text-sm font-semibold text-slate-500">{m.sub}</span>
                    {b ? <span className="block text-xs font-bold text-[#D9560F] mt-0.5">Best: {b}</span> : null}
                    {!premium && m.id !== "pic2word" && (
                      <span className="inline-block mt-1 text-[11px] font-extrabold uppercase tracking-wide rounded-full bg-[#FFF1C9] text-[#8A5A00] px-2 py-0.5">
                        👑 Premium
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <span className="font-extrabold text-slate-700">Level:</span>
          {([3, 4] as const).map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => {
                playSfx("click");
                if (!premium && n === 4) {
                  onUpgrade?.("pictureHard");
                  return;
                }
                setChoices(n);
              }}
              aria-pressed={choices === n}
              className={`min-h-[44px] px-5 rounded-full font-extrabold transition-colors ${
                choices === n ? "bg-slate-900 text-white" : "bg-white text-slate-700 shadow-sm"
              }`}
            >
              {n === 3 ? "Easy · 3 choices" : `Hard · 4 choices${premium ? "" : " 👑"}`}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={start}
          className="w-full sm:w-auto min-h-[56px] px-10 rounded-2xl text-xl font-extrabold text-white bg-gradient-to-b from-[#FFA05C] to-[#FF7A2F] shadow-[0_5px_0_#C9500F] active:translate-y-[3px] active:shadow-[0_2px_0_#C9500F] transition-transform"
        >
          Start · {MODES.find((m) => m.id === mode)!.title}
        </button>
      </div>
    );
  }

  /* ------------------------------ RESULTS ------------------------------ */
  if (phase === "done") {
    const firstTries = results.filter((r) => r.firstTry).length;
    const starsWon = firstTries >= 9 ? 3 : firstTries >= 6 ? 2 : 1;
    return (
      <div className="space-y-5">
        {starsWon >= 2 && <Confetti />}
        <motion.div
          initial={{ opacity: 0, scale: 0.9, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ type: "spring", stiffness: 260, damping: 20 }}
          className="bg-white rounded-[2rem] shadow-xl p-6 sm:p-8 text-center max-w-2xl mx-auto"
        >
          <div className="flex justify-center gap-2 mb-2" aria-label={`${starsWon} of 3 stars`}>
            {[1, 2, 3].map((n) => (
              <motion.span
                key={n}
                initial={{ scale: 0, rotate: -30 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", stiffness: 300, damping: 12, delay: 0.2 + n * 0.18 }}
                className={n <= starsWon ? "" : "grayscale opacity-30"}
              >
                <Emoji e="⭐" size={n === 2 ? 72 : 56} />
              </motion.span>
            ))}
          </div>
          <h2 className="text-3xl font-extrabold text-slate-900">
            {starsWon === 3 ? "Superstar!" : starsWon === 2 ? "Great work!" : "Good try!"}
          </h2>
          <p className="font-semibold text-slate-500 mt-1">
            {firstTries} of {ROUNDS} right on the first try
          </p>
          <div className="mt-4 inline-flex items-center gap-3 rounded-2xl bg-[#FFF3E6] px-5 py-3">
            <Emoji e="🏆" size={34} />
            <span className="text-3xl font-extrabold text-[#D9560F] tabular-nums">{score}</span>
            <span className="text-sm font-bold text-slate-500 text-left leading-tight">
              points
              <br />
              best {best[bestKey] || score}
            </span>
          </div>
          {newBest && (
            <p className="mt-3 inline-block rounded-full bg-emerald-100 text-emerald-700 font-extrabold px-4 py-1.5">
              New best score! 🎉
            </p>
          )}

          <h3 className="text-left font-extrabold text-slate-800 mt-6 mb-2">Words you played</h3>
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {results.map((r) => (
              <button
                key={r.item.word}
                type="button"
                onClick={() => speakWord(r.item.word, lang)}
                className={`rounded-2xl p-2.5 flex flex-col items-center gap-1 border-2 ${
                  r.firstTry ? "border-emerald-200 bg-emerald-50" : "border-amber-200 bg-amber-50"
                }`}
                aria-label={`Hear ${r.item.word}`}
              >
                <Pic item={r.item} size={40} />
                <span className="font-extrabold text-slate-800 text-sm leading-tight text-center">{r.item.word}</span>
                {lang !== "en" && <span className="text-[11px] font-semibold text-slate-500">{r.item.meaningEn}</span>}
              </button>
            ))}
          </div>

          <div className="mt-6 grid sm:grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={start}
              className="min-h-[52px] rounded-2xl font-extrabold text-white bg-gradient-to-b from-[#FFA05C] to-[#FF7A2F] shadow-[0_4px_0_#C9500F] inline-flex items-center justify-center gap-2"
            >
              <RotateCcw className="w-5 h-5" /> Play again
            </button>
            <button
              type="button"
              onClick={exitToMenu}
              className="min-h-[52px] rounded-2xl font-extrabold bg-[#F1E6FF] text-[#5B33D6] inline-flex items-center justify-center gap-2"
            >
              <Home className="w-5 h-5" /> Change game
            </button>
            <button
              type="button"
              onClick={() => {
                exitToMenu();
                onPlayingChange?.(false);
              }}
              className="min-h-[52px] rounded-2xl font-extrabold bg-slate-100 text-slate-700 inline-flex items-center justify-center gap-2"
            >
              <ArrowLeft className="w-5 h-5" /> Kids corner
            </button>
          </div>
        </motion.div>
      </div>
    );
  }

  /* ------------------------------ PLAY ------------------------------ */
  if (!round) return null;
  const stage = STAGES[idx % STAGES.length];
  const visible = round.options.filter((o) => !hidden.includes(o.word));
  const cols = round.kind === "word2pic" || visible.length === 4 ? "grid-cols-2" : "grid-cols-1";

  return (
    <div className="space-y-4 max-w-2xl mx-auto">
      {/* Top bar: back, progress, score */}
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={exitToMenu}
          aria-label="Back to game menu"
          className="w-12 h-12 shrink-0 rounded-2xl bg-white shadow-md grid place-items-center text-slate-700 active:scale-95 transition-transform"
        >
          <ArrowLeft className="w-6 h-6" strokeWidth={2.5} />
        </button>
        <div className="flex-1 min-w-0">
          <div className="flex justify-between text-xs font-extrabold text-slate-600 mb-1">
            <span>
              Round {idx + 1} of {ROUNDS}
            </span>
            {streak >= 2 && <span className="text-[#D9560F]">🔥 {streak} in a row</span>}
          </div>
          <div className="flex gap-1" role="progressbar" aria-valuemin={0} aria-valuemax={ROUNDS} aria-valuenow={results.length}>
            {Array.from({ length: ROUNDS }, (_, i) => {
              const r = results[i];
              const cls = r ? (r.firstTry ? "bg-emerald-500" : "bg-amber-400") : i === idx ? "bg-[#7C4DFF] animate-pulse" : "bg-white";
              return <span key={i} className={`h-3 flex-1 rounded-full ${cls} shadow-inner`} />;
            })}
          </div>
        </div>
        <div className="relative shrink-0 rounded-2xl bg-white shadow-md px-3 h-12 flex items-center gap-1.5" aria-label={`Score ${score}`}>
          <Emoji e="⭐" size={24} />
          <motion.span key={score} initial={{ scale: 1.4 }} animate={{ scale: 1 }} className="font-extrabold text-xl text-slate-900 tabular-nums">
            {score}
          </motion.span>
          <AnimatePresence>
            {burst && (
              <motion.span
                key={burst.id}
                initial={{ opacity: 1, y: 0 }}
                animate={{ opacity: 0, y: -36 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 1 }}
                className="absolute -top-2 right-2 font-extrabold text-emerald-600 text-lg pointer-events-none"
              >
                {burst.text}
              </motion.span>
            )}
          </AnimatePresence>
        </div>
      </div>

      {/* Mascot */}
      <div className="flex items-end gap-2">
        <motion.div animate={solved ? { rotate: [0, -12, 12, 0], scale: [1, 1.15, 1] } : { y: [0, -4, 0] }} transition={solved ? { duration: 0.6 } : { duration: 2, repeat: Infinity }}>
          <Emoji e="🦁" size={52} />
        </motion.div>
        <div className="bg-white rounded-2xl rounded-bl-sm px-4 py-2 shadow-md font-extrabold text-slate-800" aria-live="polite">
          {mascot}
        </div>
      </div>

      {/* Question stage */}
      <AnimatePresence mode="wait">
        <motion.div
          key={idx}
          initial={{ opacity: 0, x: 60, rotate: 2 }}
          animate={{ opacity: 1, x: 0, rotate: 0 }}
          exit={{ opacity: 0, x: -60, rotate: -2 }}
          transition={{ type: "spring", stiffness: 260, damping: 24 }}
          className="bg-white rounded-[2rem] shadow-xl p-4 sm:p-6"
        >
          {round.kind === "pic2word" ? (
            <button
              type="button"
              onClick={() => speakWord(round.answer.word, lang)}
              aria-label="Picture to match. Tap to hear the word after you answer"
              className={`relative w-full rounded-[1.6rem] bg-gradient-to-br ${stage} h-48 sm:h-56 grid place-items-center overflow-hidden`}
            >
              <span className="absolute w-40 h-40 rounded-full bg-white/60 blur-2xl" aria-hidden="true" />
              <Sparkles />
              <motion.span
                className="relative"
                initial={{ scale: 0.3, rotate: -15 }}
                animate={{ scale: 1, rotate: 0, y: [0, -8, 0] }}
                transition={{ scale: { type: "spring", stiffness: 300, damping: 14 }, y: { duration: 2.6, repeat: Infinity, ease: "easeInOut" } }}
              >
                <Pic item={round.answer} size={150} />
              </motion.span>
              <span className="absolute bottom-3 w-28 h-4 rounded-full bg-black/10 blur-md" aria-hidden="true" />
            </button>
          ) : (
            <div className={`relative rounded-[1.6rem] bg-gradient-to-br ${stage} py-7 px-4 text-center overflow-hidden`}>
              <Sparkles />
              <p className="relative text-xs font-extrabold uppercase tracking-widest text-slate-500">Find the picture for</p>
              <p className="relative text-4xl sm:text-5xl font-extrabold text-slate-900 mt-1">{round.answer.word}</p>
              {lang !== "en" && <p className="relative font-bold text-slate-500 mt-1">{round.answer.translit}</p>}
              <button
                type="button"
                onClick={() => speakWord(round.answer.word, lang)}
                className="relative mt-3 min-h-[44px] px-5 rounded-full bg-white shadow font-extrabold text-[#5B33D6] inline-flex items-center gap-2"
              >
                <Volume2 className="w-5 h-5" /> Hear it again
              </button>
            </div>
          )}

          {/* Options */}
          <div className={`ek-pq-options grid ${cols} gap-3 mt-4`}>
            {visible.map((o, i) => {
              const isRight = solved && o.word === round.answer.word;
              const isWrong = wrong.includes(o.word);
              const base = isRight
                ? "bg-gradient-to-b from-[#3FDBA2] to-[#14A774] text-white shadow-[0_5px_0_#0E7A55]"
                : isWrong
                ? "bg-rose-100 text-rose-400 shadow-none"
                : "bg-[#FFF3E6] text-slate-800 shadow-[0_5px_0_#F0D2B6] hover:brightness-[1.02]";
              return (
                <motion.button
                  key={o.word}
                  type="button"
                  disabled={isWrong || solved}
                  onClick={() => choose(o)}
                  initial={{ opacity: 0, y: 14 }}
                  animate={isWrong ? { x: [0, -10, 10, -6, 6, 0], opacity: 1, y: 0 } : isRight ? { scale: [1, 1.08, 1], opacity: 1, y: 0 } : { opacity: 1, y: 0 }}
                  transition={{ delay: isWrong || isRight ? 0 : 0.05 * i, duration: isWrong ? 0.4 : 0.35 }}
                  className={`relative rounded-2xl font-extrabold transition-colors active:translate-y-[3px] disabled:cursor-default ${base} ${
                    round.kind === "word2pic" ? "h-32 sm:h-36 grid place-items-center" : "min-h-[64px] px-4 py-3 text-2xl"
                  }`}
                  aria-label={round.kind === "word2pic" ? `Picture of ${o.meaningEn || o.word}` : o.word}
                >
                  {round.kind === "word2pic" ? (
                    <Pic item={o} size={76} />
                  ) : (
                    <>
                      {o.word}
                      {lang !== "en" && <span className="block text-sm font-bold opacity-70">{o.translit}</span>}
                    </>
                  )}
                  {isRight && (
                    <span className="absolute top-2 right-2 w-7 h-7 rounded-full bg-white text-emerald-600 grid place-items-center">
                      <Check className="w-5 h-5" strokeWidth={3} />
                    </span>
                  )}
                  {isWrong && (
                    <span className="absolute top-2 right-2 w-7 h-7 rounded-full bg-white text-rose-500 grid place-items-center">
                      <X className="w-5 h-5" strokeWidth={3} />
                    </span>
                  )}
                </motion.button>
              );
            })}
          </div>

          <div className="mt-4 flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={giveHint}
              disabled={solved || hidden.length > 0 || visible.length <= 2}
              className="min-h-[44px] px-4 rounded-full bg-[#FFF1C9] text-[#8A5A00] font-extrabold inline-flex items-center gap-2 disabled:opacity-40"
            >
              <Lightbulb className="w-5 h-5" /> Hint
            </button>
            {solved && lang !== "en" && (
              <span className="font-bold text-slate-500 text-right">
                {round.answer.word} = {round.answer.meaningEn}
              </span>
            )}
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
};

/** Little twinkling dots behind the question picture. */
const Sparkles: React.FC = () => (
  <span className="absolute inset-0 pointer-events-none" aria-hidden="true">
    {[
      [12, 18, 0],
      [82, 22, 0.6],
      [20, 78, 1.1],
      [88, 70, 0.3],
      [55, 12, 1.4],
    ].map(([x, y, d], i) => (
      <motion.span
        key={i}
        className="absolute text-white text-lg"
        style={{ left: `${x}%`, top: `${y}%` }}
        animate={{ opacity: [0.2, 1, 0.2], scale: [0.7, 1.2, 0.7] }}
        transition={{ duration: 2.2, repeat: Infinity, delay: d as number }}
      >
        ✦
      </motion.span>
    ))}
  </span>
);

export default PictureQuest;
