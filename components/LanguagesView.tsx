/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Volume2 } from "lucide-react";
import { LanguageCode } from "../types";
import { LANGUAGE_PACKS } from "../puzzles";
import { LANGUAGE_STORIES, SPEAKER_SOURCE } from "../data/languageStories";
import { speakWord } from "../utils/wordMeanings";

interface LanguagesViewProps {
  language: LanguageCode;
  onPlayLanguage: (lang: LanguageCode) => void;
}

const LanguagesView: React.FC<LanguagesViewProps> = ({ language, onPlayLanguage }) => {
  const [sel, setSel] = useState<LanguageCode>(language);
  const langs = Object.keys(LANGUAGE_PACKS) as LanguageCode[];
  const story = LANGUAGE_STORIES[sel];
  const pack = LANGUAGE_PACKS[sel];

  return (
    <main className="flex-1 w-full max-w-6xl mx-auto px-4 py-8 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-white">🌍 World of languages</h1>
        <p className="text-sm text-slate-400 mt-1">
          Where each language comes from, how it is written, and fun facts to share.
        </p>
      </div>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Choose a language">
        {langs.map((l) => (
          <button
            key={l}
            type="button"
            role="tab"
            aria-selected={sel === l}
            onClick={() => setSel(l)}
            className={`px-3.5 py-2 rounded-full text-sm font-semibold border transition-colors ${
              sel === l
                ? "bg-amber-400 text-slate-950 border-amber-400"
                : "bg-[#171B24] text-slate-300 border-slate-700 hover:text-white"
            }`}
          >
            {LANGUAGE_PACKS[l].nameNative}
          </button>
        ))}
      </div>

      <section className="grid lg:grid-cols-[1.2fr_1fr] gap-5">
        <div className="rounded-2xl bg-[#11141B] border border-slate-800 p-6 space-y-5">
          <div>
            <h2 className="text-3xl font-bold text-white">
              {pack.nameNative}{" "}
              <span className="text-lg font-medium text-slate-400">· {pack.nameEn}</span>
            </h2>
            <p className="text-slate-300 mt-3 leading-relaxed">{story.origin}</p>
          </div>

          <dl className="grid sm:grid-cols-2 gap-3 text-sm">
            {[
              ["Language family", story.family],
              ["Writing system", story.script],
              ["Speakers", story.speakers],
              ["Where it is spoken", story.whereSpoken],
            ].map(([k, v]) => (
              <div key={k} className="rounded-xl bg-[#171B24] border border-slate-800 p-3">
                <dt className="text-xs text-slate-400">{k}</dt>
                <dd className="text-slate-100 font-medium mt-0.5">{v}</dd>
              </div>
            ))}
          </dl>

          <div className="grid sm:grid-cols-2 gap-3">
            {[
              ["Hello", story.hello],
              ["Thank you", story.thanks],
            ].map(([label, p]) => {
              const phrase = p as { text: string; roman: string };
              return (
                <button
                  key={label as string}
                  type="button"
                  onClick={() => speakWord(phrase.text, sel)}
                  className="text-left rounded-xl bg-gradient-to-br from-amber-400/15 to-pink-500/10 border border-amber-400/30 p-4 hover:border-amber-400/60 transition-colors"
                >
                  <div className="text-xs text-amber-300 flex items-center gap-1.5">
                    <Volume2 className="w-3.5 h-3.5" /> Say “{label as string}”
                  </div>
                  <div className="text-2xl font-bold text-white mt-1">{phrase.text}</div>
                  <div className="text-sm text-slate-400">{phrase.roman}</div>
                </button>
              );
            })}
          </div>

          <div>
            <h3 className="text-white font-semibold mb-2">Did you know?</h3>
            <ul className="space-y-2">
              {story.facts.map((f) => (
                <li key={f} className="flex gap-2 text-slate-300 text-sm">
                  <span aria-hidden="true">💡</span>
                  <span>{f}</span>
                </li>
              ))}
            </ul>
          </div>

          <button
            type="button"
            onClick={() => onPlayLanguage(sel)}
            className="px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-sm"
          >
            Play puzzles in {pack.nameEn} →
          </button>
        </div>

        <div className="rounded-2xl bg-[#11141B] border border-slate-800 p-6">
          <h3 className="text-white font-semibold mb-4">Timeline</h3>
          <ol className="relative border-s-2 border-amber-400/40 ms-2 space-y-5">
            {story.timeline.map((t) => (
              <li key={t.when + t.what} className="ms-5">
                <span className="absolute -start-[7px] mt-1.5 w-3 h-3 rounded-full bg-amber-400" aria-hidden="true" />
                <div className="text-xs font-bold text-amber-300">{t.when}</div>
                <div className="text-sm text-slate-200">{t.what}</div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <p className="text-xs text-slate-500">{SPEAKER_SOURCE} Figures are estimates.</p>
    </main>
  );
};

export default LanguagesView;
