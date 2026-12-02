/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from "react";
import Emoji from "./Emoji";
import { LanguageCode } from "../types";
import { LANGUAGE_PACKS } from "../puzzles";
import { AlphabetEntry, getAlphabet } from "../data/alphabets";
import { speakWord } from "../utils/wordMeanings";
import PictureQuest from "./PictureQuest";

type Sfx = "select" | "correct" | "bonus" | "error" | "win" | "click";

interface KidsViewProps {
  language: LanguageCode;
  playSfx: (s: Sfx) => void;
  onEarnStars?: (n: number) => void;
  premium?: boolean;
  onUpgrade?: (feature: "pictureModes" | "pictureHard") => void;
}

const TILE_COLORS = [
  "bg-rose-500", "bg-orange-500", "bg-emerald-600", "bg-sky-600", "bg-indigo-500",
  "bg-violet-500", "bg-fuchsia-600", "bg-teal-600", "bg-pink-600", "bg-blue-600", "bg-red-500",
];


const STARS_KEY = "ekonkar_kids_stars_v1";

function loadStars(): number {
  try {
    return Number(localStorage.getItem(STARS_KEY) || "0") || 0;
  } catch {
    return 0;
  }
}


/** Sheru the lion: the friendly guide who cheers kids on. */
const Mascot: React.FC<{ text: string }> = ({ text }) => (
  <div className="flex items-end gap-2">
    <div className="ek-float select-none shrink-0"><Emoji e="🦁" size={64} /></div>
    <div className="relative bg-white text-slate-800 rounded-2xl rounded-bl-sm px-4 py-2.5 shadow-md text-sm sm:text-base font-semibold max-w-xs" aria-live="polite">
      {text}
    </div>
  </div>
);

const KidsView: React.FC<KidsViewProps> = ({ language, playSfx, onEarnStars, premium = true, onUpgrade }) => {
  const [lang, setLang] = useState<LanguageCode>(language);
  const [tab, setTab] = useState<"abc" | "match">("abc");
  const [open, setOpen] = useState<AlphabetEntry | null>(null);
  const [stars, setStars] = useState<number>(() => loadStars());
  const [playing, setPlaying] = useState(false);

  useEffect(() => setLang(language), [language]);

  const sections = getAlphabet(lang);
  const pack = LANGUAGE_PACKS[lang];

  const addStar = () => {
    setStars((s) => {
      const n = s + 1;
      try {
        localStorage.setItem(STARS_KEY, String(n));
      } catch {
        // ignore
      }
      return n;
    });
    onEarnStars?.(1);
  };

  return (
    <main className="ek-keep flex-1 w-full bg-gradient-to-b from-sky-200 via-amber-50 to-pink-100 text-slate-800">
      <div className="max-w-5xl mx-auto px-4 py-6 sm:py-8 space-y-5">
        {!playing && (<>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
              Kids corner
            </h1>
            <p className="text-slate-600 font-medium">Learn letters and words with pictures and sounds</p>
          </div>
          <div className="flex items-center gap-2 bg-white rounded-full px-4 py-2 shadow font-extrabold text-amber-500 text-lg tabular-nums" aria-label={`${stars} stars`}>
            ⭐ {stars}
          </div>
        </div>

        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Language">
          {(Object.keys(LANGUAGE_PACKS) as LanguageCode[]).map((code) => (
            <button
              key={code}
              type="button"
              role="tab"
              aria-selected={lang === code}
              onClick={() => {
                playSfx("click");
                setLang(code);
              }}
              className={`px-3.5 py-2 rounded-full text-sm font-bold shadow-sm transition-transform hover:scale-105 ${
                lang === code ? "bg-slate-900 text-white" : "bg-white text-slate-700"
              }`}
            >
              {LANGUAGE_PACKS[code].nameNative}
            </button>
          ))}
        </div>

        <div className="inline-flex bg-white/70 rounded-2xl p-1 shadow-sm" role="tablist">
          {([
            ["abc", "🔤 ABC chart"],
            ["match", "🧩 Picture game"],
          ] as const).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              aria-selected={tab === id}
              onClick={() => {
                playSfx("click");
                setTab(id);
              }}
              className={`px-5 py-2.5 rounded-xl text-base font-extrabold transition-colors ${
                tab === id ? "bg-amber-400 text-slate-900 shadow" : "text-slate-600"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        </>)}

        {tab === "abc" ? (
          <>
            <Mascot text={`Tap a letter to hear it! Let's learn ${pack.nameEn}.`} />
            {sections.map((sec) => (
              <section key={sec.title} className="space-y-3">
                <h2 className="text-xl font-extrabold text-slate-800">{sec.title}</h2>
                <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-6 gap-3">
                  {sec.entries.map((e, i) => (
                    <button
                      key={e.letter}
                      type="button"
                      onClick={() => {
                        playSfx("select");
                        setOpen(e);
                        speakWord(e.word ? `${e.letter}, ${e.word}` : e.letter, lang);
                      }}
                      className={`ek-wiggle group relative rounded-3xl ${TILE_COLORS[i % TILE_COLORS.length]} p-3 pt-2 shadow-md hover:shadow-xl hover:-translate-y-0.5 transition-all text-center flex flex-col items-center`}
                      aria-label={`${e.letter}${e.word ? `, ${e.word}, ${e.meaning}` : ""}`}
                    >
                      <span className="text-4xl sm:text-5xl font-extrabold text-white drop-shadow-sm leading-tight">
                        {e.letter}
                      </span>
                      <span className="mt-1 w-full rounded-2xl bg-white/90 py-1.5 flex flex-col items-center">
                        <Emoji e={e.emoji} size={34} />
                        <span className="text-xs font-bold text-slate-700 mt-1 truncate max-w-full px-1">
                          {e.word ?? "—"}
                        </span>
                      </span>
                    </button>
                  ))}
                </div>
              </section>
            ))}
          </>
        ) : (
          <PictureQuest lang={lang} playSfx={playSfx} onCorrect={addStar} onPlayingChange={setPlaying} premium={premium} onUpgrade={onUpgrade} />
        )}
      </div>

      {open && (
        <div
          className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          onClick={(ev) => ev.target === ev.currentTarget && setOpen(null)}
        >
          <div className="relative bg-white rounded-[2rem] p-6 sm:p-8 w-full max-w-sm text-center shadow-2xl animate-[pop_0.3s_ease-out]">
            <button
              type="button"
              onClick={() => setOpen(null)}
              aria-label="Close"
              className="absolute top-3 right-3 w-10 h-10 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-600 text-xl font-bold"
              autoFocus
            >
              ×
            </button>
            <div className="text-8xl font-extrabold text-amber-500 leading-none">{open.letter}</div>
            <div className="text-slate-500 font-semibold mt-1">says “{open.sound}”</div>
            {open.word ? (
              <>
                <div className="my-4 ek-bounce-in flex justify-center"><Emoji e={open.emoji} size={96} /></div>
                <div className="text-3xl font-extrabold text-slate-900">{open.word}</div>
                <div className="text-slate-500">
                  {open.roman && open.roman !== open.word.toLowerCase() ? `${open.roman} · ` : ""}
                  {open.meaning}
                </div>
                {open.inside && (
                  <p className="text-xs text-slate-500 mt-2">
                    This letter is usually found inside words, like here.
                  </p>
                )}
              </>
            ) : (
              <p className="text-slate-500 my-6">This letter is rarely used to start a word.</p>
            )}
            <button
              type="button"
              onClick={() => speakWord(open.word ? `${open.letter}, ${open.word}` : open.letter, lang)}
              className="mt-5 w-full py-3.5 rounded-2xl bg-sky-500 hover:bg-sky-400 text-white text-lg font-extrabold shadow"
            >
              🔊 Listen again
            </button>
          </div>
        </div>
      )}
    </main>
  );
};


export default KidsView;
