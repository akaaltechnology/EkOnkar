/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Lock, Volume2, X } from "lucide-react";
import { LanguageCode } from "../types";
import { LANGUAGE_PACKS } from "../puzzles";
import { speakWord } from "../utils/wordMeanings";
import {
  Certificate,
  certificateLink,
  checkCertificate,
  EXAM_PASS,
  issueCertificate,
  LESSON_PASS,
  LESSONS,
  LessonKind,
  loadCertificates,
  loadCourseProgress,
  makeExam,
  makeQuestions,
  Question,
  saveLessonResult,
  teachCards,
} from "../utils/courses";
import { getActiveMember } from "../utils/familyProfiles";
import Confetti from "./Confetti";

type Sfx = "select" | "correct" | "bonus" | "error" | "win" | "click";

interface CoursesViewProps {
  language: LanguageCode;
  playSfx: (s: Sfx) => void;
  defaultName: string;
}

type Stage =
  | { kind: "overview" }
  | { kind: "teach"; lesson: LessonKind }
  | { kind: "quiz"; lesson: LessonKind | "exam"; questions: Question[] }
  | { kind: "result"; lesson: LessonKind | "exam"; correct: number; total: number }
  | { kind: "certificate"; cert: Certificate };

const CoursesView: React.FC<CoursesViewProps> = ({ language, playSfx, defaultName }) => {
  const [lang, setLang] = useState<LanguageCode>(language);
  const [stage, setStage] = useState<Stage>({ kind: "overview" });
  const [progress, setProgress] = useState(() => loadCourseProgress(language));
  const [certs, setCerts] = useState<Certificate[]>(() => loadCertificates());
  const pack = LANGUAGE_PACKS[lang];
  const cert = certs.find((c) => c.language === lang);
  const allPassed = LESSONS.every((l) => progress.passed.includes(l.id));

  const pickLang = (l: LanguageCode) => {
    setLang(l);
    setProgress(loadCourseProgress(l));
    setStage({ kind: "overview" });
  };

  if (stage.kind === "teach") {
    return (
      <Shell onBack={() => setStage({ kind: "overview" })}>
        <TeachStep
          lang={lang}
          lesson={stage.lesson}
          onStartQuiz={() => setStage({ kind: "quiz", lesson: stage.lesson, questions: makeQuestions(lang, stage.lesson, 8) })}
        />
      </Shell>
    );
  }

  if (stage.kind === "quiz") {
    return (
      <Shell onBack={() => setStage({ kind: "overview" })}>
        <QuizRunner
          lang={lang}
          title={stage.lesson === "exam" ? `${pack.nameEn} Foundations · Final test` : LESSONS.find((l) => l.id === stage.lesson)!.title}
          questions={stage.questions}
          playSfx={playSfx}
          onDone={(correct) => {
            const pct = correct / stage.questions.length;
            if (stage.lesson !== "exam") setProgress(saveLessonResult(lang, stage.lesson, pct));
            playSfx(pct >= (stage.lesson === "exam" ? EXAM_PASS : LESSON_PASS) ? "win" : "click");
            setStage({ kind: "result", lesson: stage.lesson, correct, total: stage.questions.length });
          }}
        />
      </Shell>
    );
  }

  if (stage.kind === "result") {
    const pct = stage.correct / stage.total;
    const isExam = stage.lesson === "exam";
    const passed = pct >= (isExam ? EXAM_PASS : LESSON_PASS);
    return (
      <Shell onBack={() => setStage({ kind: "overview" })}>
        <ResultStep
          isExam={isExam}
          passed={passed}
          pct={pct}
          correct={stage.correct}
          total={stage.total}
          defaultName={getActiveMember()?.id !== "main" ? getActiveMember()?.name || defaultName : defaultName}
          onRetry={() =>
            setStage(
              isExam
                ? { kind: "quiz", lesson: "exam", questions: makeExam(lang) }
                : { kind: "teach", lesson: stage.lesson as LessonKind }
            )
          }
          onContinue={() => setStage({ kind: "overview" })}
          onIssue={(name) => {
            const c = issueCertificate(name, lang, Math.round(pct * 100));
            setCerts(loadCertificates());
            setStage({ kind: "certificate", cert: c });
          }}
        />
      </Shell>
    );
  }

  if (stage.kind === "certificate") {
    return (
      <Shell onBack={() => setStage({ kind: "overview" })}>
        <Confetti />
        <CertificateCard cert={stage.cert} />
      </Shell>
    );
  }

  return (
    <main className="flex-1 w-full max-w-5xl mx-auto px-4 py-8 space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold text-white">🎓 Courses & certificates</h1>
        <p className="text-sm text-slate-400 mt-1">
          Learn step by step, pass the final test with {Math.round(EXAM_PASS * 100)}% or more, and earn a certificate.
        </p>
      </div>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Course language">
        {(Object.keys(LANGUAGE_PACKS) as LanguageCode[]).map((l) => (
          <button
            key={l}
            type="button"
            role="tab"
            aria-selected={lang === l}
            onClick={() => pickLang(l)}
            className={`px-3.5 py-2 rounded-full text-sm font-semibold border ${
              lang === l ? "bg-amber-400 text-slate-950 border-amber-400" : "bg-[#171B24] text-slate-300 border-slate-700 hover:text-white"
            }`}
          >
            {LANGUAGE_PACKS[l].nameNative}
          </button>
        ))}
      </div>

      <section className="rounded-2xl bg-gradient-to-br from-indigo-500/20 via-sky-500/10 to-emerald-500/10 border border-slate-700 p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl font-bold text-white">{pack.nameEn} Foundations</h2>
            <p className="text-sm text-slate-300">4 short lessons · final test of 20 questions · certificate</p>
          </div>
          <div className="text-sm text-slate-200 font-semibold tabular-nums">
            {progress.passed.length}/{LESSONS.length} lessons passed
          </div>
        </div>
        <div className="h-2 rounded-full bg-slate-800 mt-4 overflow-hidden">
          <div className="h-full bg-gradient-to-r from-sky-400 to-emerald-400" style={{ width: `${(progress.passed.length / LESSONS.length) * 100}%` }} />
        </div>
      </section>

      <ol className="grid sm:grid-cols-2 gap-3">
        {LESSONS.map((l, i) => {
          const locked = i > 0 && !progress.passed.includes(LESSONS[i - 1].id);
          const done = progress.passed.includes(l.id);
          const best = progress.best[l.id];
          return (
            <li key={l.id}>
              <button
                type="button"
                disabled={locked}
                onClick={() => {
                  playSfx("click");
                  setStage({ kind: "teach", lesson: l.id });
                }}
                className={`w-full text-left rounded-2xl border p-5 transition-colors ${
                  locked ? "bg-[#11141B] border-slate-800 opacity-60 cursor-not-allowed" : "bg-[#11141B] border-slate-700 hover:border-amber-400"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="text-3xl" aria-hidden="true">{l.emoji}</span>
                  <span className="text-xs font-semibold text-slate-400">
                    {locked ? <Lock className="w-4 h-4" /> : done ? "✅ Passed" : `Lesson ${i + 1}`}
                  </span>
                </div>
                <div className="text-white font-semibold mt-2">{i + 1}. {l.title}</div>
                <div className="text-sm text-slate-400">{l.goal}</div>
                {best !== undefined && <div className="text-xs text-slate-500 mt-2">Best score: {Math.round(best * 100)}%</div>}
              </button>
            </li>
          );
        })}
      </ol>

      <section className={`rounded-2xl border p-5 sm:p-6 ${allPassed ? "bg-amber-400/10 border-amber-400/40" : "bg-[#11141B] border-slate-800"}`}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-lg font-semibold text-white">🏁 Final test</h3>
            <p className="text-sm text-slate-400">
              {allPassed ? "20 questions from all four lessons. Score 80% or more to earn your certificate." : "Pass all four lessons to unlock the final test."}
            </p>
          </div>
          <button
            type="button"
            disabled={!allPassed}
            onClick={() => setStage({ kind: "quiz", lesson: "exam", questions: makeExam(lang) })}
            className="px-5 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 disabled:opacity-40 disabled:cursor-not-allowed text-slate-950 font-semibold text-sm"
          >
            {cert ? "Take the test again" : "Start final test"}
          </button>
        </div>
        {cert && (
          <button
            type="button"
            onClick={() => setStage({ kind: "certificate", cert })}
            className="mt-4 text-sm text-amber-300 underline underline-offset-4"
          >
            🎓 View your certificate ({cert.scorePct}%)
          </button>
        )}
      </section>
    </main>
  );
};

// ---------------------------------------------------------------------------

const Shell: React.FC<{ onBack: () => void; children: React.ReactNode }> = ({ onBack, children }) => (
  <main className="flex-1 w-full max-w-3xl mx-auto px-4 py-6 sm:py-8">
    <button type="button" onClick={onBack} className="mb-4 text-sm text-slate-400 hover:text-white">
      ← Back to course
    </button>
    {children}
  </main>
);

const TeachStep: React.FC<{ lang: LanguageCode; lesson: LessonKind; onStartQuiz: () => void }> = ({ lang, lesson, onStartQuiz }) => {
  const cards = useMemo(() => teachCards(lang, lesson), [lang, lesson]);
  const meta = LESSONS.find((l) => l.id === lesson)!;
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-white">{meta.emoji} {meta.title}</h1>
        <p className="text-sm text-slate-400">Tap each card to hear it. Then take the quick quiz (8 questions, pass with 70%).</p>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {cards.map((c, i) => (
          <button
            key={i}
            type="button"
            onClick={() => speakWord(c.say, lang)}
            className="rounded-2xl bg-[#11141B] border border-slate-700 hover:border-amber-400 p-4 text-center"
          >
            <div className="text-4xl" aria-hidden="true">{c.emoji}</div>
            <div className="text-2xl font-bold text-white mt-1 break-words">{c.big}</div>
            <div className="text-xs text-slate-400 mt-1">{c.sub}</div>
            <div className="text-xs text-amber-300 mt-2 inline-flex items-center gap-1"><Volume2 className="w-3 h-3" /> Listen</div>
          </button>
        ))}
      </div>
      <button type="button" onClick={onStartQuiz} className="px-6 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold">
        I'm ready — start the quiz
      </button>
    </div>
  );
};

const QuizRunner: React.FC<{
  lang: LanguageCode;
  title: string;
  questions: Question[];
  playSfx: (s: Sfx) => void;
  onDone: (correct: number) => void;
}> = ({ lang, title, questions, playSfx, onDone }) => {
  const [idx, setIdx] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [correct, setCorrect] = useState(0);
  const q = questions[idx];
  if (!q) return <p className="text-slate-400">Not enough content for this quiz yet.</p>;

  const choose = (o: string) => {
    if (picked) return;
    setPicked(o);
    const ok = o === q.answer;
    if (ok) setCorrect((c) => c + 1);
    playSfx(ok ? "correct" : "error");
  };

  const next = () => {
    if (idx + 1 >= questions.length) {
      onDone(correct);
      return;
    }
    setIdx(idx + 1);
    setPicked(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between text-xs text-slate-400">
        <span>{title}</span>
        <span className="tabular-nums">Question {idx + 1} of {questions.length}</span>
      </div>
      <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
        <div className="h-full bg-amber-400 transition-all" style={{ width: `${((idx + (picked ? 1 : 0)) / questions.length) * 100}%` }} />
      </div>
      <div className="rounded-2xl bg-[#11141B] border border-slate-800 p-6 text-center">
        <p className="text-slate-300 font-medium">{q.prompt}</p>
        {q.promptEmoji && <div className="text-7xl my-3" aria-hidden="true">{q.promptEmoji}</div>}
        {q.promptBig && (
          <button
            type="button"
            onClick={() => q.say && speakWord(q.say, lang)}
            className="text-4xl font-bold text-white my-3"
            aria-label={q.kind === "listening" ? "Play the word" : undefined}
          >
            {q.promptBig}
          </button>
        )}
        {q.say && (
          <div>
            <button type="button" onClick={() => speakWord(q.say!, lang)} className="text-sm text-amber-300 inline-flex items-center gap-1.5">
              <Volume2 className="w-4 h-4" /> {q.kind === "listening" ? "Play the word" : "Listen"}
            </button>
          </div>
        )}
        <div className="grid sm:grid-cols-2 gap-3 mt-5">
          {q.options.map((o) => {
            const state = picked === null ? "idle" : o === q.answer ? "right" : o === picked ? "wrong" : "dim";
            return (
              <button
                key={o}
                type="button"
                onClick={() => choose(o)}
                disabled={picked !== null}
                className={`py-3.5 px-3 rounded-xl border text-lg font-semibold ${
                  state === "idle"
                    ? "border-slate-700 bg-[#171B24] hover:bg-[#1E2330] text-white"
                    : state === "right"
                    ? "border-emerald-500 bg-emerald-500/15 text-emerald-200"
                    : state === "wrong"
                    ? "border-rose-500 bg-rose-500/15 text-rose-200"
                    : "border-slate-800 text-slate-500"
                }`}
              >
                {o}
              </button>
            );
          })}
        </div>
        {picked && (
          <div className="mt-5 space-y-3">
            <p className={`text-sm ${picked === q.answer ? "text-emerald-300" : "text-rose-300"}`}>
              {picked === q.answer ? "Correct! " : "Not quite. "}
              <span className="text-slate-300">{q.explain}</span>
            </p>
            <button type="button" onClick={next} className="px-6 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-sm">
              {idx + 1 >= questions.length ? "See my score" : "Next question"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

const ResultStep: React.FC<{
  isExam: boolean;
  passed: boolean;
  pct: number;
  correct: number;
  total: number;
  defaultName: string;
  onRetry: () => void;
  onContinue: () => void;
  onIssue: (name: string) => void;
}> = ({ isExam, passed, pct, correct, total, defaultName, onRetry, onContinue, onIssue }) => {
  const [name, setName] = useState(defaultName === "Player" ? "" : defaultName);
  return (
    <div className="rounded-2xl bg-[#11141B] border border-slate-800 p-6 sm:p-8 text-center space-y-4">
      {passed && <Confetti />}
      <div className="text-6xl" aria-hidden="true">{passed ? (isExam ? "🎓" : "🌟") : "💪"}</div>
      <h1 className="text-2xl font-bold text-white">
        {passed ? (isExam ? "You passed the final test!" : "Lesson passed!") : "Nearly there — try again"}
      </h1>
      <p className="text-slate-300 tabular-nums">
        {correct} of {total} correct · <b className="text-white">{Math.round(pct * 100)}%</b>
        {" "}(pass mark {Math.round((isExam ? EXAM_PASS : LESSON_PASS) * 100)}%)
      </p>
      {passed && isExam ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim()) onIssue(name);
          }}
          className="max-w-sm mx-auto space-y-3 text-left"
        >
          <label className="block text-sm text-slate-300">
            Name to print on the certificate
            <input
              value={name}
              onChange={(e) => setName(e.target.value.slice(0, 40))}
              required
              className="mt-1 w-full bg-[#171B24] border border-slate-700 rounded-lg px-3 py-2.5 text-white text-base"
            />
          </label>
          <button type="submit" className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold">
            Get my certificate
          </button>
        </form>
      ) : (
        <div className="flex justify-center gap-3">
          <button type="button" onClick={onRetry} className="px-5 py-2.5 rounded-xl bg-[#1E222D] hover:bg-slate-700 text-slate-200 text-sm font-semibold">
            {passed ? "Practise again" : "Try again"}
          </button>
          <button type="button" onClick={onContinue} className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm font-semibold">
            Back to course
          </button>
        </div>
      )}
    </div>
  );
};

// ---------------------------------------------------------------------------
// Certificate
// ---------------------------------------------------------------------------

export const CertificateCard: React.FC<{ cert: Certificate; verified?: boolean }> = ({ cert, verified }) => {
  const [msg, setMsg] = useState("");
  const pack = LANGUAGE_PACKS[cert.language];
  const date = new Date(cert.issuedAt).toLocaleDateString(undefined, { year: "numeric", month: "long", day: "numeric" });

  const downloadImage = () => {
    const c = document.createElement("canvas");
    c.width = 1600;
    c.height = 1130;
    const g = c.getContext("2d");
    if (!g) return;
    g.fillStyle = "#FFFBF0";
    g.fillRect(0, 0, c.width, c.height);
    g.strokeStyle = "#D97706";
    g.lineWidth = 14;
    g.strokeRect(40, 40, c.width - 80, c.height - 80);
    g.lineWidth = 3;
    g.strokeRect(70, 70, c.width - 140, c.height - 140);
    g.textAlign = "center";
    g.fillStyle = "#92400E";
    g.font = "bold 40px system-ui, sans-serif";
    g.fillText("EKONKAR · AKAAL TECHNOLOGY", 800, 170);
    g.fillStyle = "#0F172A";
    g.font = "bold 84px Georgia, serif";
    g.fillText("Certificate of Achievement", 800, 290);
    g.font = "36px system-ui, sans-serif";
    g.fillStyle = "#475569";
    g.fillText("This certifies that", 800, 390);
    g.font = "bold 96px Georgia, serif";
    g.fillStyle = "#0F172A";
    g.fillText(cert.name, 800, 510);
    g.font = "36px system-ui, sans-serif";
    g.fillStyle = "#475569";
    g.fillText("has successfully completed", 800, 600);
    g.font = "bold 60px system-ui, sans-serif";
    g.fillStyle = "#B45309";
    g.fillText(`${cert.course} (${pack.nameNative})`, 800, 690);
    g.font = "34px system-ui, sans-serif";
    g.fillStyle = "#334155";
    g.fillText(`Final test score: ${cert.scorePct}%  ·  ${date}`, 800, 780);
    g.font = "28px ui-monospace, monospace";
    g.fillStyle = "#64748B";
    g.fillText(`Certificate ID: ${cert.id}`, 800, 960);
    g.font = "100px serif";
    g.fillText("🎓", 800, 900);
    const a = document.createElement("a");
    a.href = c.toDataURL("image/png");
    a.download = `${cert.id}.png`;
    a.click();
  };

  return (
    <div className="space-y-4">
      {verified !== undefined && (
        <div
          role="status"
          className={`ek-keep rounded-xl px-4 py-3 text-sm font-semibold text-white ${
            verified ? "bg-emerald-600" : "bg-rose-600"
          }`}
        >
          {verified
            ? "✓ The certificate code matches these details."
            : "✗ The certificate code does not match these details. This certificate may have been changed."}
        </div>
      )}
      <div className="ek-certificate ek-keep rounded-2xl bg-[#FFFBF0] text-slate-900 p-2 shadow-2xl">
        <div className="border-[6px] border-amber-600 rounded-xl p-1">
          <div className="border border-amber-600 rounded-lg px-6 py-8 sm:px-10 sm:py-10 text-center">
            <div className="text-xs font-bold tracking-[0.2em] text-amber-800">EKONKAR · AKAAL TECHNOLOGY</div>
            <h1 className="mt-3 text-3xl sm:text-4xl font-serif font-bold">Certificate of Achievement</h1>
            <p className="mt-5 text-slate-600">This certifies that</p>
            <p className="mt-2 text-4xl sm:text-5xl font-serif font-bold break-words">{cert.name}</p>
            <p className="mt-4 text-slate-600">has successfully completed</p>
            <p className="mt-2 text-2xl font-bold text-amber-700">
              {cert.course} <span className="font-semibold">({pack.nameNative})</span>
            </p>
            <p className="mt-4 text-slate-700">
              Final test score: <b>{cert.scorePct}%</b> · {date}
            </p>
            <div className="text-5xl mt-5" aria-hidden="true">🎓</div>
            <p className="mt-4 text-xs font-mono text-slate-500">Certificate ID: {cert.id}</p>
          </div>
        </div>
      </div>
      <div className="flex flex-wrap gap-2 print:hidden">
        <button type="button" onClick={() => window.print()} className="px-4 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm font-semibold">
          🖨️ Print / save as PDF
        </button>
        <button type="button" onClick={downloadImage} className="px-4 py-2.5 rounded-xl bg-[#1E222D] hover:bg-slate-700 text-slate-200 text-sm font-semibold">
          ⬇️ Download image
        </button>
        <button
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(certificateLink(cert));
              setMsg("Link copied — anyone with the link can view and check this certificate.");
            } catch {
              setMsg(certificateLink(cert));
            }
          }}
          className="px-4 py-2.5 rounded-xl bg-[#1E222D] hover:bg-slate-700 text-slate-200 text-sm font-semibold"
        >
          🔗 Copy share link
        </button>
      </div>
      {msg && <p className="text-xs text-emerald-300 break-all">{msg}</p>}
    </div>
  );
};

/** Opened from a shared certificate link (?cert=…). */
export const CertificateFromLink: React.FC<{ params: URLSearchParams; onClose: () => void }> = ({ params, onClose }) => {
  const id = params.get("cert") || "";
  const name = params.get("n") || "";
  const score = Number(params.get("s") || "0");
  const t = Number(params.get("t") || "0");
  const lang = (id.split("-")[1] || "").toLowerCase() as LanguageCode;
  if (!LANGUAGE_PACKS[lang]) return null;
  const cert: Certificate = { id, name, language: lang, course: `${LANGUAGE_PACKS[lang].nameEn} Foundations`, scorePct: score, issuedAt: t };
  return createPortal(
    <div className="fixed inset-0 z-[100] overflow-y-auto p-4" style={{ background: "rgba(2, 6, 23, 0.88)" }} role="dialog" aria-modal="true" aria-label="Certificate">
      <div className="max-w-3xl mx-auto relative">
        <button type="button" onClick={onClose} aria-label="Close" className="absolute -top-1 right-0 w-10 h-10 rounded-full bg-[#1E222D] text-slate-200 flex items-center justify-center z-10">
          <X className="w-5 h-5" />
        </button>
        <div className="pt-12">
          <CertificateCard cert={cert} verified={checkCertificate(id, name, score, t)} />
        </div>
      </div>
    </div>,
    document.body
  );
};

/** List of earned certificates (Account → Certificates). */
export const CertificatesPanel: React.FC<{ onOpenCourses: () => void }> = ({ onOpenCourses }) => {
  const [certs] = useState<Certificate[]>(() => loadCertificates());
  const [open, setOpen] = useState<Certificate | null>(null);
  if (open) {
    return (
      <div className="space-y-3">
        <button type="button" onClick={() => setOpen(null)} className="text-sm text-slate-400 hover:text-white">← All certificates</button>
        <CertificateCard cert={open} />
      </div>
    );
  }
  return (
    <section className="rounded-2xl bg-[#11141B] border border-slate-800 p-5 sm:p-6 space-y-4">
      <div>
        <h2 className="text-lg font-semibold text-white">Certificates</h2>
        <p className="text-sm text-slate-400 mt-1">Finish a course and pass its final test to earn a certificate you can print or share.</p>
      </div>
      {certs.length === 0 ? (
        <div className="text-center py-6">
          <div className="text-5xl" aria-hidden="true">🎓</div>
          <p className="text-slate-400 mt-2 mb-4">No certificates yet.</p>
          <button type="button" onClick={onOpenCourses} className="px-5 py-2.5 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-sm font-semibold">
            Start a course
          </button>
        </div>
      ) : (
        <ul className="grid sm:grid-cols-2 gap-3">
          {certs.map((c) => (
            <li key={c.id}>
              <button type="button" onClick={() => setOpen(c)} className="w-full text-left rounded-xl bg-[#171B24] border border-slate-700 hover:border-amber-400 p-4">
                <div className="text-white font-semibold">🎓 {c.course}</div>
                <div className="text-xs text-slate-400 mt-1">
                  {c.name} · {c.scorePct}% · {new Date(c.issuedAt).toLocaleDateString()}
                </div>
                <div className="text-[11px] font-mono text-slate-500 mt-1">{c.id}</div>
              </button>
            </li>
          ))}
        </ul>
      )}
      <button type="button" onClick={onOpenCourses} className="text-sm text-amber-300 underline underline-offset-4">
        Open courses →
      </button>
    </section>
  );
};

export default CoursesView;
