/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useRef } from "react";
import Emoji from "./Emoji";
import { Crown, Lock, X } from "lucide-react";
import { LanguageCode } from "../types";
import { LANGUAGE_PACKS } from "../puzzles";
import { getLevelPuzzle, getTotalLevels, LEVELS_PER_CHAPTER } from "../utils/levels";

const CHAPTERS = [
  { name: "Sunrise", emoji: "🌅", color: "from-amber-400 to-orange-500" },
  { name: "Garden", emoji: "🌻", color: "from-lime-400 to-emerald-500" },
  { name: "River", emoji: "🏞️", color: "from-sky-400 to-blue-500" },
  { name: "Village", emoji: "🏘️", color: "from-orange-400 to-rose-500" },
  { name: "Fields", emoji: "🌾", color: "from-yellow-400 to-amber-500" },
  { name: "Mountains", emoji: "⛰️", color: "from-teal-400 to-cyan-600" },
  { name: "Festival", emoji: "🎉", color: "from-fuchsia-400 to-pink-500" },
  { name: "Forest", emoji: "🌳", color: "from-green-500 to-emerald-700" },
  { name: "Ocean", emoji: "🌊", color: "from-cyan-400 to-indigo-500" },
  { name: "Stars", emoji: "⭐", color: "from-indigo-400 to-violet-600" },
];

interface LevelMapProps {
  language: LanguageCode;
  currentLevel: number;
  unlockedLevel: number;
  /** Levels above this need Premium (shown with a crown). */
  freeUpTo?: number;
  onPick: (level: number) => void;
  onClose: () => void;
}

const LevelMap: React.FC<LevelMapProps> = ({
  language,
  currentLevel,
  unlockedLevel,
  freeUpTo = Infinity,
  onPick,
  onClose,
}) => {
  const total = getTotalLevels(language);
  const pack = LANGUAGE_PACKS[language];
  const currentRef = useRef<HTMLButtonElement | null>(null);

  const chapters = useMemo(() => {
    const out: { idx: number; levels: number[] }[] = [];
    for (let start = 1; start <= total; start += LEVELS_PER_CHAPTER) {
      const levels: number[] = [];
      for (let l = start; l < start + LEVELS_PER_CHAPTER && l <= total; l++) levels.push(l);
      out.push({ idx: out.length, levels });
    }
    return out;
  }, [total]);

  useEffect(() => {
    currentRef.current?.scrollIntoView({ block: "center" });
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3"
      role="dialog"
      aria-modal="true"
      aria-label="Level map"
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div className="relative w-full max-w-2xl max-h-[88vh] flex flex-col rounded-3xl bg-[#14171F] border border-slate-700 shadow-2xl animate-[pop_0.3s_ease-out]">
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-800">
          <div>
            <h2 className="text-lg font-bold text-white">🗺️ Level map · {pack.nameNative}</h2>
            <p className="text-xs text-slate-400">
              {Math.min(unlockedLevel, total) - 1} of {total} levels complete · new chapters
              get longer words and more letters
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-10 h-10 rounded-full bg-[#1E222D] hover:bg-slate-700 text-slate-300 flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-4 sm:p-5 space-y-4">
          {chapters.map((ch) => {
            const meta = CHAPTERS[ch.idx % CHAPTERS.length];
            const first = ch.levels[0];
            const locked = first > unlockedLevel;
            const sample = getLevelPuzzle(language, first);
            const done = ch.levels.filter((l) => l < unlockedLevel).length;
            return (
              <section
                key={ch.idx}
                className={`rounded-2xl overflow-hidden border border-slate-800 ${locked ? "opacity-60" : ""}`}
              >
                <div className={`bg-gradient-to-r ${meta.color} px-4 py-2.5 flex items-center justify-between`}>
                  <span className="font-bold text-slate-950 flex items-center gap-2">
                    <Emoji e={meta.emoji} size={26} />
                    Chapter {ch.idx + 1} · {meta.name}
                  </span>
                  <span className="text-xs font-semibold text-slate-950/80">
                    {sample.letters.length} letters · {done}/{ch.levels.length}
                  </span>
                </div>
                <div className="grid grid-cols-5 sm:grid-cols-10 gap-2 p-3 bg-[#0F1218]">
                  {ch.levels.map((lvl) => {
                    const isLocked = lvl > unlockedLevel;
                    const isDone = lvl < unlockedLevel;
                    const isCurrent = lvl === currentLevel;
                    return (
                      <button
                        key={lvl}
                        ref={isCurrent ? currentRef : undefined}
                        type="button"
                        disabled={isLocked}
                        onClick={() => onPick(lvl)}
                        aria-label={`Level ${lvl}${isLocked ? " (locked)" : isDone ? " (done)" : ""}`}
                        className={`aspect-square rounded-full text-sm font-bold tabular-nums flex items-center justify-center transition-transform ${
                          isCurrent
                            ? "bg-amber-400 text-slate-950 ring-4 ring-amber-400/30 scale-110"
                            : isDone
                            ? "bg-emerald-500/90 text-white hover:scale-105"
                            : isLocked
                            ? "bg-slate-800 text-slate-500 cursor-not-allowed"
                            : "bg-sky-500 text-white hover:scale-105"
                        }`}
                      >
                        {lvl > freeUpTo && !isLocked ? <Crown className="w-3.5 h-3.5" aria-label="Premium" /> : isLocked ? <Lock className="w-3.5 h-3.5" /> : lvl}
                      </button>
                    );
                  })}
                </div>
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default LevelMap;
