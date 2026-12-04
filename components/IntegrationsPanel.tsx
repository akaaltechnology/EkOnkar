/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import { LanguageCode } from "../types";
import { LANGUAGE_PACKS } from "../puzzles";
import { getTotalLevels } from "../utils/levels";
import { BRAND } from "../config/brand";

type Activity = "level" | "daily" | "kids" | "course" | "languages";

const ACTIVITIES: { id: Activity; label: string; desc: string }[] = [
  { id: "level", label: "A puzzle level", desc: "Everyone plays the same level" },
  { id: "daily", label: "Today's daily puzzle", desc: "Same puzzle for the whole class" },
  { id: "kids", label: "Kids ABC chart", desc: "Letters, pictures and sounds" },
  { id: "course", label: "Course & certificate", desc: "Lessons, final test and certificate" },
  { id: "languages", label: "Language history", desc: "Where the language comes from" },
];

/** Builds a link that opens the app straight at an activity. */
export function buildAssignmentLink(lang: LanguageCode, activity: Activity, level: number): string {
  const base =
    typeof window !== "undefined" ? `${window.location.origin}${window.location.pathname}` : "";
  const p = new URLSearchParams({ lang });
  if (activity === "level") p.set("level", String(level));
  else p.set("view", activity);
  return `${base}?${p.toString()}`;
}

const IntegrationsPanel: React.FC<{ language: LanguageCode }> = ({ language }) => {
  const [lang, setLang] = useState<LanguageCode>(language);
  const [activity, setActivity] = useState<Activity>("level");
  const [level, setLevel] = useState(1);
  const [qr, setQr] = useState<string>("");
  const [copied, setCopied] = useState<string>("");

  const total = getTotalLevels(lang);
  const pack = LANGUAGE_PACKS[lang];
  const link = useMemo(() => buildAssignmentLink(lang, activity, Math.min(level, total)), [lang, activity, level, total]);
  const title =
    activity === "level"
      ? `${BRAND.name}: ${pack.nameEn} level ${Math.min(level, total)}`
      : `${BRAND.name}: ${pack.nameEn} ${ACTIVITIES.find((a) => a.id === activity)!.label.toLowerCase()}`;
  const message = `${title}\nOpen this link to play: ${link}`;

  useEffect(() => {
    QRCode.toDataURL(link, { margin: 1, width: 360, color: { dark: "#0F1218", light: "#FFFFFF" } })
      .then(setQr)
      .catch(() => setQr(""));
  }, [link]);

  const copy = async (text: string, what: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(what);
      window.setTimeout(() => setCopied(""), 2000);
    } catch {
      setCopied("Copy failed — select the link and copy it");
    }
  };

  const classroomUrl = `https://classroom.google.com/share?url=${encodeURIComponent(link)}&title=${encodeURIComponent(title)}`;
  const teamsUrl = `https://teams.microsoft.com/share?href=${encodeURIComponent(link)}&msgText=${encodeURIComponent(title)}`;
  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(message)}`;
  const emailUrl = `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(message)}`;

  return (
    <div className="space-y-5">
      <section className="rounded-2xl bg-[#11141B] border border-slate-800 p-5 sm:p-6 space-y-5">
        <div>
          <h2 className="text-lg font-semibold text-white">Share with your class</h2>
          <p className="text-sm text-slate-400 mt-1">
            Make a link that opens {BRAND.name} at the right activity, then post it to Google Classroom,
            Microsoft Teams, ClassDojo or any class app. Students don't need an account.
          </p>
        </div>

        <div className="grid sm:grid-cols-3 gap-3">
          <label className="text-sm text-slate-300">
            Language
            <select
              value={lang}
              onChange={(e) => setLang(e.target.value as LanguageCode)}
              className="mt-1 w-full bg-[#171B24] border border-slate-700 rounded-lg px-3 py-2.5 text-white"
            >
              {(Object.keys(LANGUAGE_PACKS) as LanguageCode[]).map((l) => (
                <option key={l} value={l}>
                  {LANGUAGE_PACKS[l].nameEn}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm text-slate-300 sm:col-span-2">
            Activity
            <select
              value={activity}
              onChange={(e) => setActivity(e.target.value as Activity)}
              className="mt-1 w-full bg-[#171B24] border border-slate-700 rounded-lg px-3 py-2.5 text-white"
            >
              {ACTIVITIES.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.label} — {a.desc}
                </option>
              ))}
            </select>
          </label>
          {activity === "level" && (
            <label className="text-sm text-slate-300">
              Level (1–{total})
              <input
                type="number"
                min={1}
                max={total}
                value={level}
                onChange={(e) => setLevel(Math.max(1, Math.min(total, Number(e.target.value) || 1)))}
                className="mt-1 w-full bg-[#171B24] border border-slate-700 rounded-lg px-3 py-2.5 text-white"
              />
            </label>
          )}
        </div>

        <div className="grid md:grid-cols-[1fr_180px] gap-5 items-start">
          <div className="space-y-3">
            <div className="flex gap-2">
              <input
                readOnly
                value={link}
                onFocus={(e) => e.currentTarget.select()}
                className="flex-1 min-w-0 bg-[#0E1117] border border-slate-700 rounded-lg px-3 py-2.5 text-slate-200 text-sm"
                aria-label="Assignment link"
              />
              <button
                type="button"
                onClick={() => copy(link, "Link copied")}
                className="px-4 rounded-lg bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm font-semibold whitespace-nowrap"
              >
                Copy link
              </button>
            </div>
            {copied && <p className="text-xs text-emerald-300" role="status">{copied}</p>}

            <div className="grid sm:grid-cols-2 gap-2">
              <a href={classroomUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 px-4 py-3 rounded-xl bg-[#171B24] border border-slate-700 hover:border-emerald-400 text-sm text-white">
                <span aria-hidden="true">🟩</span> Share to Google Classroom
              </a>
              <a href={teamsUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 px-4 py-3 rounded-xl bg-[#171B24] border border-slate-700 hover:border-indigo-400 text-sm text-white">
                <span aria-hidden="true">🟪</span> Share to Microsoft Teams
              </a>
              <button type="button" onClick={() => copy(message, "Copied — paste it into a ClassDojo post")} className="flex items-center gap-2 px-4 py-3 rounded-xl bg-[#171B24] border border-slate-700 hover:border-sky-400 text-sm text-white text-left">
                <span aria-hidden="true">🟦</span> Copy for ClassDojo
              </button>
              <a href={whatsappUrl} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 px-4 py-3 rounded-xl bg-[#171B24] border border-slate-700 hover:border-green-400 text-sm text-white">
                <span aria-hidden="true">💬</span> Send to parents on WhatsApp
              </a>
              <a href={emailUrl} className="flex items-center gap-2 px-4 py-3 rounded-xl bg-[#171B24] border border-slate-700 hover:border-amber-400 text-sm text-white">
                <span aria-hidden="true">✉️</span> Email to parents
              </a>
              <button type="button" onClick={() => copy(message, "Copied — paste it into Seesaw, Remind or Brightwheel")} className="flex items-center gap-2 px-4 py-3 rounded-xl bg-[#171B24] border border-slate-700 hover:border-pink-400 text-sm text-white text-left">
                <span aria-hidden="true">📋</span> Copy for Seesaw / Remind
              </button>
            </div>
          </div>
          <figure className="rounded-xl bg-white p-3 text-center">
            {qr ? <img src={qr} alt={`QR code for ${title}`} className="w-full h-auto" /> : <div className="aspect-square" />}
            <figcaption className="text-[11px] text-slate-600 mt-1">Show on the board — students scan to open</figcaption>
          </figure>
        </div>
      </section>

      <section className="rounded-2xl bg-[#11141B] border border-slate-800 p-5 sm:p-6">
        <h2 className="text-lg font-semibold text-white mb-3">How to post it in ClassDojo</h2>
        <ol className="list-decimal ps-5 space-y-1.5 text-sm text-slate-300">
          <li>Press <b className="text-white">Copy for ClassDojo</b> above.</li>
          <li>In ClassDojo, open your class and go to <b className="text-white">Class Story</b>, or create a <b className="text-white">Portfolio activity</b>.</li>
          <li>Paste the message and post. Families tap the link to play at home.</li>
          <li>In class, show the QR code on the board for tablets to scan.</li>
        </ol>
        <p className="text-xs text-slate-500 mt-3">
          ClassDojo has no public app-connection API yet, so links and QR codes are how outside apps are shared there.
        </p>
      </section>

      <section className="rounded-2xl bg-[#11141B] border border-slate-800 p-5 sm:p-6">
        <h2 className="text-lg font-semibold text-white mb-3">For schools and districts</h2>
        <div className="grid sm:grid-cols-2 gap-3 text-sm">
          {[
            ["✅ Available now", "Share links for Google Classroom and Microsoft Teams, links for ClassDojo, Seesaw and Remind, QR codes, and printable certificates."],
            ["🔜 Class rosters", "Automatic class lists through Clever, ClassLink or Edlink, so students sign in with their school account."],
            ["🔜 Teacher dashboard", "See each student's levels, words and certificates in one place."],
            ["🔜 LMS (LTI 1.3)", `Add ${BRAND.name} to Canvas, Schoology, Moodle or Brightspace, with grades sent back.`],
          ].map(([h, d]) => (
            <div key={h} className="rounded-xl bg-[#171B24] border border-slate-800 p-4">
              <div className="text-white font-semibold">{h}</div>
              <div className="text-slate-400 mt-1">{d}</div>
            </div>
          ))}
        </div>
        <p className="text-sm text-slate-300 mt-4">
          Interested in a school pilot? Call {BRAND.company} at <b className="text-white">{BRAND.phone}</b>.
        </p>
      </section>
    </div>
  );
};

export default IntegrationsPanel;
