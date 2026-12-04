/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useMemo, useState } from "react";
import Emoji from "./Emoji";
import { FREE_COURSE_LESSONS } from "../utils/entitlements";
import { createPortal } from "react-dom";
import { Lock, Volume2, X, Crown } from "lucide-react";
import { LanguageCode } from "../types";
import { LANGUAGE_PACKS } from "../puzzles";
import { speakWord } from "../utils/wordMeanings";
import {
  availableLessons,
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
import { lookupCertificate, registerCertificate, RegistryResult } from "../services/certificates";
import { BRAND } from "../config/brand";

type Sfx = "select" | "correct" | "bonus" | "error" | "win" | "click";

interface CoursesViewProps {
  language: LanguageCode;
  playSfx: (s: Sfx) => void;
  defaultName: string;
  /** Whether Premium lessons and the final test are unlocked. */
  premium?: boolean;
  onUpgrade?: (feature: "courses" | "certificate") => void;
}

type Stage =
  | { kind: "overview" }
  | { kind: "teach"; lesson: LessonKind }
  | { kind: "quiz"; lesson: LessonKind | "exam"; questions: Question[] }
  | { kind: "result"; lesson: LessonKind | "exam"; correct: number; total: number }
  | { kind: "certificate"; cert: Certificate };

const CoursesView: React.FC<CoursesViewProps> = ({ language, playSfx, defaultName, premium = true, onUpgrade }) => {
  const [lang, setLang] = useState<LanguageCode>(language);
  const [stage, setStage] = useState<Stage>({ kind: "overview" });
  const [progress, setProgress] = useState(() => loadCourseProgress(language));
  const [certs, setCerts] = useState<Certificate[]>(() => loadCertificates());
  const pack = LANGUAGE_PACKS[lang];
  const cert = certs.find((c) => c.language === lang);
  const lessons = availableLessons(lang);
  const allPassed = lessons.length > 0 && lessons.every((l) => progress.passed.includes(l.id));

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
          onStartQuiz={() => setStage({ kind: "quiz", lesson: stage.lesson, questions: makeQuestions(lang, stage.lesson) })}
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
            void registerCertificate(c);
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
            <p className="text-sm text-slate-300">{lessons.length} short lessons · final test of 20 questions · certificate</p>
          </div>
          <div className="text-sm text-slate-200 font-semibold tabular-nums">
            {lessons.filter((l) => progress.passed.includes(l.id)).length}/{lessons.length} lessons passed
          </div>
        </div>
        <div className="h-2 rounded-full bg-slate-800 mt-4 overflow-hidden">
          <div className="h-full bg-gradient-to-r from-sky-400 to-emerald-400" style={{ width: `${(lessons.filter((l) => progress.passed.includes(l.id)).length / Math.max(1, lessons.length)) * 100}%` }} />
        </div>
      </section>

      <ol className="grid sm:grid-cols-2 gap-3">
        {lessons.map((l, i) => {
          const locked = i > 0 && !progress.passed.includes(lessons[i - 1].id);
          const paywalled = !premium && i >= FREE_COURSE_LESSONS;
          const done = progress.passed.includes(l.id);
          const best = progress.best[l.id];
          return (
            <li key={l.id}>
              <button
                type="button"
                disabled={locked}
                onClick={() => {
                  playSfx("click");
                  if (paywalled) {
                    onUpgrade?.("courses");
                    return;
                  }
                  setStage({ kind: "teach", lesson: l.id });
                }}
                className={`w-full text-left rounded-2xl border p-5 transition-colors ${
                  locked ? "bg-[#11141B] border-slate-800 opacity-60 cursor-not-allowed" : "bg-[#11141B] border-slate-700 hover:border-amber-400"
                }`}
              >
                <div className="flex items-center justify-between">
                  <Emoji e={l.emoji} size={36} />
                  <span className="text-xs font-semibold text-slate-400">
                    {paywalled && !locked ? (
                      <span className="inline-flex items-center gap-1 text-amber-300">
                        <Crown className="w-4 h-4" /> Premium
                      </span>
                    ) : locked ? (
                      <Lock className="w-4 h-4" />
                    ) : done ? (
                      "✅ Passed"
                    ) : (
                      `Lesson ${i + 1}`
                    )}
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
              {allPassed ? "20 questions on the words and letters from every lesson. Score 80% or more to earn your certificate." : "Pass every lesson to unlock the final test."}
            </p>
          </div>
          <button
            type="button"
            disabled={!allPassed}
            onClick={() =>
              premium
                ? setStage({ kind: "quiz", lesson: "exam", questions: makeExam(lang) })
                : onUpgrade?.("certificate")
            }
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
  const [heard, setHeard] = useState<Set<number>>(new Set());
  const hear = (i: number, say: string) => {
    speakWord(say, lang);
    setHeard((h) => new Set(h).add(i));
  };
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-white"><Emoji e={meta.emoji} size="1.1em" /> {meta.title}</h1>
        <p className="text-slate-300 mt-1">{meta.goal}.</p>
      </div>
      <div className="rounded-xl bg-sky-500/10 border border-sky-500/30 px-4 py-3 text-sm text-sky-100">
        <b>How to learn:</b> {meta.tip}
      </div>
      <p className="text-sm text-slate-400">
        Learn these {cards.length} {lesson === "letters" ? "letters" : "words"}. The quiz asks only about them —
        one question each, in different ways (picture, meaning, listening{lesson === "letters" ? ", letter names" : ""}).
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {cards.map((c, i) => (
          <button
            key={i}
            type="button"
            onClick={() => hear(i, c.say)}
            className={`flex items-center gap-4 rounded-2xl bg-[#11141B] border p-4 text-left transition-colors ${
              heard.has(i) ? "border-emerald-500/50" : "border-slate-700 hover:border-amber-400"
            }`}
          >
            <span className="w-16 grid place-items-center shrink-0"><Emoji e={c.emoji} size={52} /></span>
            <span className="flex-1 min-w-0">
              <span className="block text-3xl font-bold text-white break-words leading-tight">{c.big}</span>
              {c.roman && <span className="block text-sm text-amber-300">{lesson === "letters" ? `name: ${c.roman}` : c.roman}</span>}
              <span className="block text-sm text-slate-300">{c.meaning}</span>
            </span>
            <span className={`shrink-0 text-xs inline-flex items-center gap-1 ${heard.has(i) ? "text-emerald-300" : "text-amber-300"}`}>
              <Volume2 className="w-4 h-4" /> {heard.has(i) ? "✓" : "Listen"}
            </span>
          </button>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" onClick={onStartQuiz} className="px-6 py-3 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold">
          I'm ready — start the quiz ({cards.length} questions)
        </button>
        <span className="text-xs text-slate-500">
          {heard.size}/{cards.length} listened · pass mark {Math.round(LESSON_PASS * 100)}%
        </span>
      </div>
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
  useEffect(() => {
    if (q?.autoPlay && q.say) {
      const t = window.setTimeout(() => speakWord(q.say!, lang), 250);
      return () => window.clearTimeout(t);
    }
    return undefined;
  }, [q, lang]);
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
        <div className={`grid gap-3 mt-5 ${q.optionStyle === "emoji" ? "grid-cols-4" : "sm:grid-cols-2"}`}>
          {q.options.map((o) => {
            const state = picked === null ? "idle" : o === q.answer ? "right" : o === picked ? "wrong" : "dim";
            return (
              <button
                key={o}
                type="button"
                onClick={() => choose(o)}
                disabled={picked !== null}
                aria-label={q.optionStyle === "emoji" ? `Picture option ${o}` : undefined}
                className={`py-3.5 px-3 rounded-xl border font-semibold ${
                  q.optionStyle === "emoji" ? "text-5xl" : q.optionStyle === "script" ? "text-2xl" : "text-lg"
                } ${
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

export const CertificateCard: React.FC<{ cert: Certificate; verified?: boolean; registry?: RegistryResult | "checking" }> = ({ cert, verified, registry }) => {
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
      {registry && (
        <div
          role="status"
          className={`ek-keep rounded-xl px-4 py-3 text-sm font-semibold text-white ${
            registry === "registered" ? "bg-emerald-600" : registry === "checking" ? "bg-slate-600" : registry === "unreachable" ? "bg-slate-600" : "bg-amber-600"
          }`}
        >
          {registry === "checking" && `Checking the ${BRAND.name} certificate registry…`}
          {registry === "registered" && "✓ Found in the {BRAND.name} certificate registry. This certificate was earned by a verified account."}
          {registry === "not-found" && "This certificate is not in the online registry (it may have been earned without signing in)."}
          {registry === "mismatch" && "✗ The registry has different details for this certificate ID."}
          {registry === "unreachable" && "The online registry could not be reached right now."}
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
  const [registry, setRegistry] = useState<RegistryResult | "checking">("checking");
  const id = params.get("cert") || "";
  const name = params.get("n") || "";
  const score = Number(params.get("s") || "0");
  const t = Number(params.get("t") || "0");
  const lang = (id.split("-")[1] || "").toLowerCase() as LanguageCode;
  useEffect(() => {
    if (!LANGUAGE_PACKS[lang]) return;
    let live = true;
    lookupCertificate({ id, name, language: lang, course: "", scorePct: score, issuedAt: t }).then((r) => live && setRegistry(r));
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  if (!LANGUAGE_PACKS[lang]) return null;
  const cert: Certificate = { id, name, language: lang, course: `${LANGUAGE_PACKS[lang].nameEn} Foundations`, scorePct: score, issuedAt: t };
  return createPortal(
    <div className="fixed inset-0 z-[100] overflow-y-auto p-4" style={{ background: "rgba(2, 6, 23, 0.88)" }} role="dialog" aria-modal="true" aria-label="Certificate">
      <div className="max-w-3xl mx-auto relative">
        <button type="button" onClick={onClose} aria-label="Close" className="absolute -top-1 right-0 w-10 h-10 rounded-full bg-[#1E222D] text-slate-200 flex items-center justify-center z-10">
          <X className="w-5 h-5" />
        </button>
        <div className="pt-12">
          <CertificateCard cert={cert} verified={checkCertificate(id, name, score, t)} registry={registry} />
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
