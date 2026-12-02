/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from "react";
import Emoji from "./Emoji";
import { ChevronLeft, ChevronRight, Pencil, Volume2 } from "lucide-react";
import { getAlphabet } from "../data/alphabets";
import { speakWord } from "../utils/wordMeanings";
import { getWordEmoji } from "../utils/wordPictures";
import { LanguageCode } from "../types";
import { LANGUAGE_PACKS } from "../puzzles";
import { HistoryEntry } from "../utils/history";
import { getLevelProgress } from "../utils/progress";
import { getTotalLevels } from "../utils/levels";
import { masteredCount, ReviewItem } from "../utils/review";
import { StreakState, viewStreak, localDayKey } from "../utils/streak";
import { BOX_INTERVALS } from "../utils/review";

const AVATARS = ["🦁", "🐯", "🦚", "🐘", "🦜", "🐼", "🦊", "🐨", "🐸", "🦄", "🚀", "⭐", "🌻", "🪁", "👳", "👧", "👦", "👵", "👴"];
const PROFILE_KEY = "ekonkar_profile_v1";

interface LocalProfile {
  name: string;
  avatar: string;
}

function loadProfile(fallbackName: string): LocalProfile {
  try {
    const p = JSON.parse(localStorage.getItem(PROFILE_KEY) || "null");
    if (p && p.avatar) return { name: p.name || fallbackName, avatar: p.avatar };
  } catch {
    // ignore
  }
  return { name: fallbackName, avatar: "🦁" };
}

interface ProfileViewProps {
  language: LanguageCode;
  history: HistoryEntry[];
  streak: StreakState;
  reviewDeck: ReviewItem[];
  signedInName?: string | null;
  onOpenAccount: () => void;
  onPlay: () => void;
}

function rankFor(levels: number): { title: string; emoji: string; next: number } {
  const ranks = [
    { at: 0, title: "Beginner", emoji: "🌱" },
    { at: 10, title: "Word Explorer", emoji: "🧭" },
    { at: 30, title: "Letter Lion", emoji: "🦁" },
    { at: 60, title: "Puzzle Master", emoji: "🏆" },
    { at: 120, title: "Language Legend", emoji: "👑" },
  ];
  let cur = ranks[0];
  let next = ranks[1].at;
  ranks.forEach((r, i) => {
    if (levels >= r.at) {
      cur = r;
      next = ranks[i + 1]?.at ?? r.at;
    }
  });
  return { title: cur.title, emoji: cur.emoji, next };
}

const ProfileView: React.FC<ProfileViewProps> = ({
  language,
  history,
  streak,
  reviewDeck,
  signedInName,
  onOpenAccount,
  onPlay,
}) => {
  const [profile, setProfile] = useState<LocalProfile>(() => loadProfile(signedInName || "Player"));
  const [editing, setEditing] = useState(false);

  const save = (p: LocalProfile) => {
    setProfile(p);
    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(p));
    } catch {
      // ignore
    }
  };

  const langs = Object.keys(LANGUAGE_PACKS) as LanguageCode[];
  const progress = langs.map((l) => ({
    lang: l,
    done: getLevelProgress(l).unlocked - 1,
    total: getTotalLevels(l),
  }));
  const levelsDone = progress.reduce((s, p) => s + p.done, 0);
  const wordsFound = history.reduce((s, h) => s + h.words, 0);
  const dailies = history.filter((h) => h.mode === "daily").length;
  const noHint = history.filter((h) => !h.hintsUsed).length;
  const mastered = langs.reduce((s, l) => s + masteredCount(reviewDeck, l), 0);
  const rank = rankFor(levelsDone);
  const sv = viewStreak(streak);


  return (
    <main className="flex-1 w-full max-w-5xl mx-auto px-4 py-8 space-y-6">
      {/* Header card */}
      <section className="rounded-3xl bg-gradient-to-br from-amber-400 via-orange-400 to-pink-500 p-6 sm:p-8 text-slate-950 shadow-xl">
        <div className="flex flex-wrap items-center gap-5">
          <button
            type="button"
            onClick={() => setEditing((v) => !v)}
            className="relative w-24 h-24 rounded-full bg-white/90 text-6xl flex items-center justify-center shadow-lg hover:scale-105 transition-transform"
            aria-label="Change avatar"
          >
            {profile.avatar}
            <span className="absolute -bottom-1 -right-1 w-8 h-8 rounded-full bg-slate-900 text-white flex items-center justify-center">
              <Pencil className="w-4 h-4" />
            </span>
          </button>
          <div className="flex-1 min-w-[200px]">
            {editing ? (
              <input
                value={profile.name}
                onChange={(e) => save({ ...profile, name: e.target.value.slice(0, 30) })}
                className="text-2xl font-extrabold bg-white/80 rounded-xl px-3 py-1.5 w-full max-w-xs outline-none focus:ring-4 focus:ring-white/60"
                aria-label="Your name"
                autoFocus
              />
            ) : (
              <h1 className="text-3xl font-extrabold">{profile.name}</h1>
            )}
            <p className="font-bold mt-1">
              <Emoji e={rank.emoji} size="1.2em" /> {rank.title}
              {rank.next > levelsDone && (
                <span className="font-semibold opacity-75"> · {rank.next - levelsDone} levels to next rank</span>
              )}
            </p>
            {!signedInName && (
              <button type="button" onClick={onOpenAccount} className="mt-2 text-sm font-bold underline underline-offset-4">
                Sign in to save progress across devices
              </button>
            )}
          </div>
        </div>
        {editing && (
          <div className="mt-5 flex flex-wrap gap-2" role="radiogroup" aria-label="Choose avatar">
            {AVATARS.map((a) => (
              <button
                key={a}
                type="button"
                role="radio"
                aria-checked={profile.avatar === a}
                onClick={() => save({ ...profile, avatar: a })}
                className={`w-12 h-12 rounded-full text-3xl flex items-center justify-center transition-transform hover:scale-110 ${
                  profile.avatar === a ? "bg-white ring-4 ring-slate-900" : "bg-white/60"
                }`}
              >
                {a}
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Stats */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { label: "Levels done", value: levelsDone, emoji: "🧩" },
          { label: "Words found", value: wordsFound, emoji: "🔤" },
          { label: "Day streak", value: sv.current, emoji: "🔥" },
          { label: "Best streak", value: streak.longest, emoji: "🏅" },
          { label: "Daily puzzles", value: dailies, emoji: "📅" },
          { label: "Words mastered", value: mastered, emoji: "🧠" },
        ].map((s) => (
          <div key={s.label} className="rounded-2xl bg-[#11141B] border border-slate-800 p-4">
            <Emoji e={s.emoji} size={30} />
            <div className="text-2xl font-bold text-white tabular-nums mt-1">{s.value}</div>
            <div className="text-xs text-slate-400">{s.label}</div>
          </div>
        ))}
      </section>

      {/* Per-language learning hub */}
      <LanguageHub
        language={language}
        history={history}
        reviewDeck={reviewDeck}
        progress={progress}
        onPlay={onPlay}
      />

    </main>
  );
};

// ---------------------------------------------------------------------------
// Per-language hub: calendar, history, words, pronunciation
// ---------------------------------------------------------------------------

type HubTab = "calendar" | "history" | "words" | "sounds";

const LanguageHub: React.FC<{
  language: LanguageCode;
  history: HistoryEntry[];
  reviewDeck: ReviewItem[];
  progress: { lang: LanguageCode; done: number; total: number }[];
  onPlay: () => void;
}> = ({ language, history, reviewDeck, progress, onPlay }) => {
  const [lang, setLang] = useState<LanguageCode | "all">(language);
  const [tab, setTab] = useState<HubTab>("calendar");
  const [month, setMonth] = useState(() => {
    const d = new Date();
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });
  const langs = Object.keys(LANGUAGE_PACKS) as LanguageCode[];
  const hist = history.filter((h) => lang === "all" || h.language === lang);
  const words = reviewDeck.filter((w) => lang === "all" || w.language === lang);
  const prog = lang === "all" ? null : progress.find((p) => p.lang === lang);

  const dayCounts = useMemo(() => {
    const m = new Map<string, number>();
    hist.forEach((h) => {
      const k = localDayKey(new Date(h.at));
      m.set(k, (m.get(k) || 0) + 1);
    });
    return m;
  }, [hist]);

  const cells = useMemo(() => {
    const first = new Date(month);
    const offset = (first.getDay() + 6) % 7; // Monday first
    const daysIn = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
    const out: (Date | null)[] = Array.from({ length: offset }, () => null);
    for (let d = 1; d <= daysIn; d++) out.push(new Date(month.getFullYear(), month.getMonth(), d));
    return out;
  }, [month]);

  const today = localDayKey();
  const activeThisMonth = cells.filter((d) => d && dayCounts.has(localDayKey(d))).length;

  return (
    <section className="rounded-2xl bg-[#11141B] border border-slate-800 p-5 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-white font-bold">My languages</h2>
        <select
          value={lang}
          onChange={(e) => setLang(e.target.value as LanguageCode | "all")}
          className="bg-[#171B24] border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200"
          aria-label="Choose language"
        >
          <option value="all">All languages</option>
          {langs.map((l) => (
            <option key={l} value={l}>
              {LANGUAGE_PACKS[l].nameNative} · {LANGUAGE_PACKS[l].nameEn}
            </option>
          ))}
        </select>
      </div>

      {prog && (
        <div className="flex items-center gap-3 text-sm">
          <span className="text-slate-300">Levels</span>
          <div className="flex-1 h-2.5 rounded-full bg-slate-800 overflow-hidden">
            <div className="h-full bg-gradient-to-r from-amber-400 to-pink-500" style={{ width: `${(prog.done / Math.max(1, prog.total)) * 100}%` }} />
          </div>
          <span className="text-xs text-slate-400 tabular-nums">{prog.done}/{prog.total}</span>
        </div>
      )}

      <div className="flex flex-wrap gap-1 bg-[#0E1117] border border-slate-800 rounded-xl p-1 w-fit" role="tablist">
        {([
          ["calendar", "📅 Calendar"],
          ["history", "🕘 History"],
          ["words", "🔤 My words"],
          ["sounds", "🔊 Pronunciation"],
        ] as const).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`px-3.5 py-2 rounded-lg text-sm ${tab === id ? "bg-amber-400 text-slate-950 font-semibold" : "text-slate-300 hover:text-white"}`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "calendar" && (
        <div className="max-w-md">
          <div className="flex items-center justify-between mb-3">
            <button type="button" aria-label="Previous month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} className="w-9 h-9 rounded-lg hover:bg-[#1E222D] text-slate-300 flex items-center justify-center">
              <ChevronLeft className="w-4 h-4" />
            </button>
            <div className="text-white font-semibold">
              {month.toLocaleDateString(undefined, { month: "long", year: "numeric" })}
            </div>
            <button type="button" aria-label="Next month" onClick={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} className="w-9 h-9 rounded-lg hover:bg-[#1E222D] text-slate-300 flex items-center justify-center">
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
          <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] text-slate-500 mb-1">
            {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((d) => <div key={d}>{d}</div>)}
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {cells.map((d, i) => {
              if (!d) return <div key={`e${i}`} />;
              const k = localDayKey(d);
              const n = dayCounts.get(k) || 0;
              return (
                <div
                  key={k}
                  title={n ? `${n} puzzle${n > 1 ? "s" : ""} on ${k}` : k}
                  className={`aspect-square rounded-lg flex flex-col items-center justify-center text-xs tabular-nums ${
                    n >= 3 ? "bg-emerald-500 text-white" : n > 0 ? "bg-emerald-500/40 text-white" : "bg-[#171B24] text-slate-400"
                  } ${k === today ? "ring-2 ring-amber-400" : ""}`}
                >
                  {d.getDate()}
                  {n > 0 && <span className="text-[9px] leading-none">●{n > 1 ? n : ""}</span>}
                </div>
              );
            })}
          </div>
          <p className="text-xs text-slate-400 mt-3">Played on {activeThisMonth} day{activeThisMonth === 1 ? "" : "s"} this month.</p>
        </div>
      )}

      {tab === "history" && (
        hist.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-slate-400 mb-4">No finished puzzles yet in this language.</p>
            <button type="button" onClick={onPlay} className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm font-semibold">
              Play a puzzle
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-slate-800">
            {hist.slice(0, 50).map((h) => (
              <li key={h.at} className="py-2.5 flex items-center gap-3 text-sm">
                <span className="text-xl w-8 text-center" aria-hidden="true">{h.mode === "daily" ? "📅" : "🧩"}</span>
                <div className="flex-1 min-w-0">
                  <div className="text-slate-100 font-semibold truncate">
                    {h.mode === "daily" ? "Daily puzzle" : `Level ${h.level}`} · {LANGUAGE_PACKS[h.language].nameEn}
                  </div>
                  <div className="text-xs text-slate-400 truncate">
                    {h.theme} · {h.words} words{h.hintsUsed ? "" : " · no hints ⭐"}
                  </div>
                </div>
                <time className="text-xs text-slate-500 tabular-nums whitespace-nowrap" dateTime={new Date(h.at).toISOString()}>
                  {new Date(h.at).toLocaleDateString(undefined, { month: "short", day: "numeric" })}
                </time>
              </li>
            ))}
          </ul>
        )
      )}

      {tab === "words" && (
        words.length === 0 ? (
          <p className="text-slate-400 py-6 text-center">Words you solve will appear here with their meaning and sound.</p>
        ) : (
          <ul className="grid sm:grid-cols-2 gap-2">
            {words.slice(0, 200).map((w) => {
              const stars = Math.min(5, w.box);
              return (
                <li key={w.id} className="flex items-center gap-3 rounded-xl bg-[#171B24] border border-slate-800 px-3 py-2.5">
                  <span className="text-2xl w-8 text-center" aria-hidden="true">
                    <Emoji e={getWordEmoji(w.language, w.word, w.meaningEn) || "🔤"} size={28} />
                  </span>
                  <div className="flex-1 min-w-0">
                    <div className="text-white font-semibold truncate">{w.word}</div>
                    <div className="text-xs text-slate-400 truncate">
                      {w.language === "en" ? w.meaningEn : `${w.translit} · ${w.meaningEn}`}
                    </div>
                    <div className="text-[10px] text-amber-300" aria-label={`Mastery ${stars} of 5`}>
                      {"★".repeat(stars)}{"☆".repeat(5 - stars)}
                      <span className="text-slate-500"> · next review in {BOX_INTERVALS[w.box]}d</span>
                    </div>
                  </div>
                  <button type="button" onClick={() => speakWord(w.word, w.language)} aria-label={`Hear ${w.word}`} className="w-9 h-9 rounded-lg bg-[#1E222D] hover:bg-slate-700 text-amber-300 flex items-center justify-center">
                    <Volume2 className="w-4 h-4" />
                  </button>
                </li>
              );
            })}
          </ul>
        )
      )}

      {tab === "sounds" && (
        lang === "all" ? (
          <p className="text-slate-400 py-6 text-center">Choose a language above to practise its sounds.</p>
        ) : (
          <div className="space-y-4">
            {getAlphabet(lang).map((sec) => (
              <div key={sec.title}>
                <h3 className="text-sm font-semibold text-slate-300 mb-2">{sec.title}</h3>
                <div className="grid grid-cols-4 sm:grid-cols-6 lg:grid-cols-8 gap-2">
                  {sec.entries.map((e) => (
                    <button
                      key={e.letter}
                      type="button"
                      onClick={() => speakWord(e.word ? `${e.letter}, ${e.word}` : e.letter, lang)}
                      className="rounded-xl bg-[#171B24] border border-slate-800 hover:border-amber-400 py-2 text-center"
                      aria-label={`${e.letter}, says ${e.sound}`}
                    >
                      <div className="text-2xl font-bold text-white">{e.letter}</div>
                      <div className="text-[10px] text-slate-400 truncate px-1">{e.sound}</div>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )
      )}
    </section>
  );
};

export default ProfileView;
