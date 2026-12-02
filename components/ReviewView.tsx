/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from "react";
import Emoji from "./Emoji";
import {
  Brain,
  CheckCircle2,
  Flame,
  Play,
  RotateCcw,
  Snowflake,
  Volume2,
  XCircle,
} from "lucide-react";
import { LanguageCode } from "../types";
import { LANGUAGE_PACKS } from "../puzzles";
import {
  BOX_INTERVALS,
  getDueItems,
  gradeReviewItem,
  masteredCount,
  ReviewItem,
} from "../utils/review";
import { StreakState, viewStreak } from "../utils/streak";
import { speakWord } from "../utils/wordMeanings";
import { getWordEmoji } from "../utils/wordPictures";

type Sfx = "select" | "correct" | "bonus" | "error" | "win" | "click";

interface ReviewViewProps {
  language: LanguageCode;
  deck: ReviewItem[];
  streak: StreakState;
  onDeckChange: (deck: ReviewItem[]) => void;
  onPlay: () => void;
  playSfx: (s: Sfx) => void;
}

const SESSION_SIZE = 10;

function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const ReviewView: React.FC<ReviewViewProps> = ({
  language,
  deck,
  streak,
  onDeckChange,
  onPlay,
  playSfx,
}) => {
  const pack = LANGUAGE_PACKS[language];
  const langDeck = useMemo(() => deck.filter((i) => i.language === language), [deck, language]);
  const due = useMemo(() => getDueItems(deck, language), [deck, language]);
  const mastered = masteredCount(deck, language);
  const streakView = viewStreak(streak);

  const [queue, setQueue] = useState<ReviewItem[] | null>(null);
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [showTranslit, setShowTranslit] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);

  // Pool of distractor words: the player's own deck plus every word in the pack.
  const wordPool = useMemo(() => {
    const set = new Set<string>(langDeck.map((i) => i.word));
    pack.puzzles.forEach((p) => p.words.forEach((w) => set.add(w.word)));
    return Array.from(set);
  }, [langDeck, pack]);

  const current = queue ? queue[idx] : null;

  const options = useMemo(() => {
    if (!current) return [];
    const distractors = shuffle(wordPool.filter((w) => w !== current.word)).slice(0, 3);
    return shuffle([current.word, ...distractors]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [current?.id, idx]);

  const start = (items: ReviewItem[]) => {
    playSfx("click");
    setQueue(items.slice(0, SESSION_SIZE));
    setIdx(0);
    setPicked(null);
    setShowTranslit(false);
    setCorrectCount(0);
  };

  const choose = (word: string) => {
    if (!current || picked) return;
    const correct = word === current.word;
    setPicked(word);
    playSfx(correct ? "correct" : "error");
    if (correct) setCorrectCount((c) => c + 1);
    speakWord(current.word, language);
    const graded = gradeReviewItem(current, correct);
    onDeckChange(deck.map((i) => (i.id === graded.id ? graded : i)));
    // Missed words come back at the end of this session too.
    if (!correct && queue) setQueue([...queue, graded]);
  };

  const next = () => {
    if (!queue) return;
    if (idx + 1 >= queue.length) {
      playSfx("win");
      setQueue(null);
      setIdx(0);
      return;
    }
    setIdx(idx + 1);
    setPicked(null);
    setShowTranslit(false);
  };

  // ---------- Session screen ----------
  if (queue && current) {
    const isCorrect = picked === current.word;
    return (
      <main className="flex-1 w-full max-w-xl mx-auto px-4 py-8">
        <div className="flex items-center justify-between text-xs text-slate-400 mb-3">
          <span>
            Card {idx + 1} / {queue.length}
          </span>
          <span>
            Box {current.box + 1} · {correctCount} correct
          </span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-slate-800 mb-6 overflow-hidden">
          <div
            className="h-full bg-amber-400 transition-all"
            style={{ width: `${((idx + (picked ? 1 : 0)) / queue.length) * 100}%` }}
          />
        </div>

        <div className="rounded-2xl border border-slate-800 bg-[#11141B] p-6 text-center">
          <p className="text-xs uppercase tracking-widest text-slate-500 mb-2">
            Which {pack.nameEn} word means…
          </p>
          {getWordEmoji(language, current.word, current.meaningEn) && (
            <div className="ek-bounce-in text-6xl mb-2" role="img" aria-label={current.meaningEn} key={current.id}>
              <Emoji e={getWordEmoji(language, current.word, current.meaningEn)} size={72} />
            </div>
          )}
          <p className="text-2xl font-bold text-white mb-3">{current.meaningEn}</p>
          {language !== "en" && (
            <button
              type="button"
              onClick={() => setShowTranslit((v) => !v)}
              className="text-xs text-sky-300 hover:text-sky-200 underline underline-offset-4"
            >
              {showTranslit ? current.translit : "Show pronunciation hint"}
            </button>
          )}

          <div className="grid grid-cols-2 gap-3 mt-6">
            {options.map((opt) => {
              const state =
                picked === null
                  ? "idle"
                  : opt === current.word
                  ? "right"
                  : opt === picked
                  ? "wrong"
                  : "dim";
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => choose(opt)}
                  disabled={picked !== null}
                  className={`py-4 rounded-xl border text-2xl font-semibold transition-colors ${
                    state === "idle"
                      ? "border-slate-700 bg-[#171B24] hover:bg-[#1E2330] text-white"
                      : state === "right"
                      ? "border-emerald-500 bg-emerald-500/15 text-emerald-200"
                      : state === "wrong"
                      ? "border-rose-500 bg-rose-500/15 text-rose-200"
                      : "border-slate-800 bg-[#11141B] text-slate-500"
                  }`}
                >
                  {opt}
                </button>
              );
            })}
          </div>

          {picked && (
            <div className="mt-6 space-y-4">
              <div
                className={`inline-flex items-center gap-2 text-sm font-semibold ${
                  isCorrect ? "text-emerald-300" : "text-rose-300"
                }`}
              >
                {isCorrect ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                {isCorrect
                  ? `Next review in ${BOX_INTERVALS[Math.min(current.box + 1, BOX_INTERVALS.length - 1)]} day(s)`
                  : `It's ${current.word} (${current.translit}) — we'll show it again`}
              </div>
              <div className="flex justify-center gap-3">
                <button
                  type="button"
                  onClick={() => speakWord(current.word, language)}
                  className="px-4 py-2.5 rounded-xl bg-[#1E222D] hover:bg-slate-700 text-amber-300 text-sm font-semibold inline-flex items-center gap-2"
                >
                  <Volume2 className="w-4 h-4" /> Listen
                </button>
                <button
                  type="button"
                  onClick={next}
                  className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm font-semibold"
                >
                  {idx + 1 >= queue.length ? "Finish" : "Next"}
                </button>
              </div>
            </div>
          )}
        </div>
      </main>
    );
  }

  // ---------- Overview screen ----------
  return (
    <main className="flex-1 w-full max-w-3xl mx-auto px-4 py-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white flex items-center gap-2">
          <Brain className="w-6 h-6 text-amber-400" /> Daily Review · {pack.nameNative}
        </h1>
        <p className="text-sm text-slate-400 mt-1">
          Words you solve come back just before you'd forget them. Words you needed a hint for come back sooner.
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: "Due today", value: due.length, tone: "text-amber-300" },
          { label: "Words learning", value: langDeck.length, tone: "text-white" },
          { label: "Mastered", value: mastered, tone: "text-emerald-300" },
          {
            label: "Day streak",
            value: streakView.current,
            tone: "text-orange-300",
            icon: <Flame className="w-4 h-4" />,
          },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border border-slate-800 bg-[#11141B] p-4">
            <div className={`text-2xl font-bold tabular-nums flex items-center gap-1 ${s.tone}`}>
              {s.icon}
              {s.value}
            </div>
            <div className="text-xs text-slate-400 mt-1">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="rounded-xl border border-slate-800 bg-[#11141B] p-4 flex items-center gap-3 text-sm text-slate-300">
        <Snowflake className="w-5 h-5 text-sky-300 shrink-0" />
        <span>
          {streak.freezes > 0
            ? `You have ${streak.freezes} streak freeze${streak.freezes > 1 ? "s" : ""}. A freeze is used automatically if you miss a day.`
            : "Play 7 days in a row to earn a streak freeze (bank up to 2)."}{" "}
          Longest streak: <b className="text-white">{streak.longest}</b> days.
        </span>
      </div>

      {langDeck.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-700 p-8 text-center">
          <p className="text-slate-300 mb-4">
            Your review deck is empty. Solve some words and they'll show up here.
          </p>
          <button
            type="button"
            onClick={onPlay}
            className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm font-semibold inline-flex items-center gap-2"
          >
            <Play className="w-4 h-4" /> Play a puzzle
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={due.length === 0}
            onClick={() => start(due)}
            className="px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 text-sm font-semibold inline-flex items-center gap-2"
          >
            <Brain className="w-4 h-4" />
            {due.length > 0
              ? `Review ${Math.min(due.length, SESSION_SIZE)} due word${due.length > 1 ? "s" : ""}`
              : "All caught up for today"}
          </button>
          <button
            type="button"
            onClick={() => start(shuffle(langDeck))}
            className="px-5 py-3 rounded-xl bg-[#1E222D] hover:bg-slate-700 text-amber-300 text-sm font-semibold inline-flex items-center gap-2"
          >
            <RotateCcw className="w-4 h-4" /> Extra practice
          </button>
        </div>
      )}
    </main>
  );
};

export default ReviewView;
