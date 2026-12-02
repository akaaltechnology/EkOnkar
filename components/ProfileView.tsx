/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from "react";
import { Pencil } from "lucide-react";
import { LanguageCode } from "../types";
import { LANGUAGE_PACKS } from "../puzzles";
import { activeDays, HistoryEntry } from "../utils/history";
import { getLevelProgress } from "../utils/progress";
import { getTotalLevels } from "../utils/levels";
import { masteredCount, ReviewItem } from "../utils/review";
import { StreakState, viewStreak, localDayKey } from "../utils/streak";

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
  const [filter, setFilter] = useState<"all" | LanguageCode>("all");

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

  // Last 5 weeks of activity, Monday-first
  const days = useMemo(() => {
    const active = activeDays(history);
    const out: { key: string; on: boolean; today: boolean }[] = [];
    const today = new Date();
    const start = new Date(today);
    start.setDate(today.getDate() - 34);
    for (let i = 0; i < 35; i++) {
      const d = new Date(start);
      d.setDate(start.getDate() + i);
      const key = localDayKey(d);
      out.push({ key, on: active.has(key), today: key === localDayKey(today) });
    }
    return out;
  }, [history]);

  const shown = history.filter((h) => filter === "all" || h.language === filter).slice(0, 40);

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
              {rank.emoji} {rank.title}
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
            <div className="text-2xl">{s.emoji}</div>
            <div className="text-2xl font-bold text-white tabular-nums mt-1">{s.value}</div>
            <div className="text-xs text-slate-400">{s.label}</div>
          </div>
        ))}
      </section>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Activity */}
        <section className="rounded-2xl bg-[#11141B] border border-slate-800 p-5">
          <h2 className="text-white font-bold mb-1">Activity · last 5 weeks</h2>
          <p className="text-xs text-slate-400 mb-4">
            {noHint} puzzle{noHint === 1 ? "" : "s"} solved without hints
          </p>
          <div className="grid grid-cols-7 gap-1.5 max-w-xs">
            {days.map((d) => (
              <div
                key={d.key}
                title={d.key}
                className={`aspect-square rounded-md ${d.on ? "bg-emerald-400" : "bg-slate-800"} ${
                  d.today ? "ring-2 ring-amber-400" : ""
                }`}
              />
            ))}
          </div>
        </section>

        {/* Per-language progress */}
        <section className="rounded-2xl bg-[#11141B] border border-slate-800 p-5">
          <h2 className="text-white font-bold mb-4">Progress by language</h2>
          <div className="space-y-2.5">
            {progress
              .sort((a, b) => b.done - a.done || (a.lang === language ? -1 : 1))
              .map((p) => (
                <div key={p.lang} className="flex items-center gap-3 text-sm">
                  <span className="w-20 shrink-0 text-slate-200 font-semibold">{LANGUAGE_PACKS[p.lang].nameNative}</span>
                  <div className="flex-1 h-2.5 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-amber-400 to-pink-500"
                      style={{ width: `${Math.min(100, (p.done / Math.max(1, p.total)) * 100)}%` }}
                    />
                  </div>
                  <span className="w-16 text-right text-xs text-slate-400 tabular-nums">
                    {p.done}/{p.total}
                  </span>
                </div>
              ))}
          </div>
        </section>
      </div>

      {/* History */}
      <section className="rounded-2xl bg-[#11141B] border border-slate-800 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h2 className="text-white font-bold">History</h2>
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value as "all" | LanguageCode)}
            className="bg-[#171B24] border border-slate-700 rounded-lg px-3 py-2 text-sm text-slate-200"
            aria-label="Filter by language"
          >
            <option value="all">All languages</option>
            {langs.map((l) => (
              <option key={l} value={l}>
                {LANGUAGE_PACKS[l].nameEn}
              </option>
            ))}
          </select>
        </div>
        {shown.length === 0 ? (
          <div className="text-center py-8">
            <p className="text-slate-400 mb-4">No finished puzzles yet. Your history will show up here.</p>
            <button
              type="button"
              onClick={onPlay}
              className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm font-semibold"
            >
              Play a puzzle
            </button>
          </div>
        ) : (
          <ul className="divide-y divide-slate-800">
            {shown.map((h) => (
              <li key={h.at} className="py-2.5 flex items-center gap-3 text-sm">
                <span className="text-xl w-8 text-center" aria-hidden="true">
                  {h.mode === "daily" ? "📅" : "🧩"}
                </span>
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
        )}
      </section>
    </main>
  );
};

export default ProfileView;
