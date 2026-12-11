/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Voice studio: record each letter and word in your own voice. Silence is trimmed
 * and the volume evened out automatically. Recordings by a Recorder wait for a
 * parent (owner or editor) to approve them; then the app plays them instead of the
 * phone's robot voice.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronLeft, ChevronRight, Mic, Play, RotateCcw, SkipForward, Square, Trash2 } from "lucide-react";
import { AdminData, Role, VoiceRow } from "../types";
import { Badge, Button, Card, Toggle, cx, useToast } from "../ui";
import { LANGS } from "./Content";
import type { RecordItem } from "../../utils/recordingList";
import { analyse, clipId, playSegment, stopPlayback } from "../../utils/voiceRecordings";
import type { LanguageCode } from "../../types";

const MAX_MS = 3000;
const GROUPS: RecordItem["group"][] = ["Letters", "Letter words", "Picture words", "Added words", "Puzzle words"];

function pickType(): string {
  const types = ["audio/webm;codecs=opus", "audio/mp4", "audio/webm", "audio/ogg;codecs=opus"];
  for (const t of types) if (typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported?.(t)) return t;
  return "";
}
const toDataUrl = (b: Blob) =>
  new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result as string);
    r.onerror = rej;
    r.readAsDataURL(b);
  });

interface Pending {
  blob: Blob;
  start: number;
  end: number;
  gain: number;
  quiet: boolean;
}

const VoiceStudio: React.FC<{ data: AdminData; role: Role; extraWords: { lang: string; word: string; translit?: string; meaningEn?: string }[] }> = ({
  data, role, extraWords,
}) => {
  const toast = useToast();
  const [lang, setLang] = useState<LanguageCode>("pa");
  const [items, setItems] = useState<RecordItem[]>([]);
  const [done, setDone] = useState<Map<string, VoiceRow>>(new Map());
  const [i, setI] = useState(0);
  const [recording, setRecording] = useState(false);
  const [pending, setPending] = useState<Pending | null>(null);
  const [busy, setBusy] = useState(false);
  const [level, setLevel] = useState(0);
  const [onlyTodo, setOnlyTodo] = useState(true);
  const stream = useRef<MediaStream | null>(null);
  const rec = useRef<MediaRecorder | null>(null);
  const timer = useRef<number | null>(null);
  const meterRaf = useRef<number | null>(null);
  const isParent = role !== "recorder";

  // Word list for the language, plus recordings already made.
  useEffect(() => {
    let off = false;
    import("../../utils/recordingList").then(({ buildRecordingList }) => {
      if (off) return;
      const list = buildRecordingList(lang, extraWords.filter((w) => w.lang === lang));
      setItems(list);
    });
    data.listVoice(lang).then((rows) => {
      if (off) return;
      setDone(new Map(rows.map((r) => [r.id, r])));
    }, () => toast("Couldn't load recordings", "err"));
    return () => {
      off = true;
    };
  }, [lang, data, extraWords, toast]);

  // Start at the first word not yet recorded.
  useEffect(() => {
    if (!items.length) return;
    const first = items.findIndex((it) => !done.has(clipId(lang, it.text)));
    setI(first < 0 ? 0 : first);
    // only when the list changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items]);

  useEffect(
    () => () => {
      stream.current?.getTracks().forEach((t) => t.stop());
      if (meterRaf.current) cancelAnimationFrame(meterRaf.current);
      stopPlayback();
    },
    []
  );

  const item = items[i];
  const id = item ? clipId(lang, item.text) : "";
  const existing = id ? done.get(id) : undefined;
  const recordedCount = useMemo(() => items.filter((it) => done.has(clipId(lang, it.text))).length, [items, done, lang]);
  const waiting = useMemo(() => [...done.values()].filter((v) => !v.live), [done]);

  const go = useCallback(
    (dir: 1 | -1, todo = onlyTodo) => {
      setPending(null);
      stopPlayback();
      if (!items.length) return;
      let k = i;
      for (let n = 0; n < items.length; n++) {
        k = (k + dir + items.length) % items.length;
        if (!todo || !done.has(clipId(lang, items[k].text))) {
          setI(k);
          return;
        }
      }
      toast("Everything here is recorded! 🎉");
    },
    [i, items, done, lang, onlyTodo, toast]
  );

  const startMeter = (s: MediaStream) => {
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const c = new AC();
      const src = c.createMediaStreamSource(s);
      const an = c.createAnalyser();
      an.fftSize = 512;
      src.connect(an);
      const buf = new Uint8Array(an.fftSize);
      const tick = () => {
        an.getByteTimeDomainData(buf);
        let peak = 0;
        for (const v of buf) peak = Math.max(peak, Math.abs(v - 128) / 128);
        setLevel(peak);
        meterRaf.current = requestAnimationFrame(tick);
      };
      tick();
      return () => {
        if (meterRaf.current) cancelAnimationFrame(meterRaf.current);
        setLevel(0);
        c.close().catch(() => {});
      };
    } catch {
      return () => {};
    }
  };

  const stop = () => {
    if (timer.current) window.clearTimeout(timer.current);
    if (rec.current && rec.current.state === "recording") rec.current.stop();
  };

  const start = async () => {
    if (recording) return stop();
    if (typeof MediaRecorder === "undefined") {
      toast("This browser can't record. Try Chrome or Safari.", "err");
      return;
    }
    stopPlayback();
    setPending(null);
    try {
      if (!stream.current || stream.current.getTracks().every((t) => t.readyState === "ended")) {
        stream.current = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true } });
      }
    } catch {
      toast("Please allow the microphone, then try again.", "err");
      return;
    }
    const type = pickType();
    const parts: Blob[] = [];
    const r = new MediaRecorder(stream.current, type ? { mimeType: type } : undefined);
    const stopMeter = startMeter(stream.current);
    r.ondataavailable = (e) => e.data.size && parts.push(e.data);
    r.onstop = async () => {
      setRecording(false);
      stopMeter();
      const blob = new Blob(parts, { type: r.mimeType || type || "audio/webm" });
      try {
        const a = await analyse(blob);
        const p = { blob, start: a.start, end: a.end, gain: a.gain, quiet: a.peak < 0.03 };
        setPending(p);
        playSegment(blob, p.start, p.end, p.gain).catch(() => {});
      } catch {
        toast("That recording didn't work. Please try again.", "err");
      }
    };
    rec.current = r;
    r.start();
    setRecording(true);
    timer.current = window.setTimeout(stop, MAX_MS);
  };

  const keep = async () => {
    if (!pending || !item) return;
    setBusy(true);
    try {
      const audio = await toDataUrl(pending.blob);
      if (audio.length > 200000) throw new Error("That recording is too long. Please say just the word.");
      const row: VoiceRow = {
        id, lang, word: item.text, start: pending.start, end: pending.end, gain: pending.gain,
        live: isParent, by: null, at: Date.now(),
      };
      await data.saveVoice(row, audio);
      setDone((m) => new Map(m).set(id, row));
      setPending(null);
      const n = recordedCount + (existing ? 0 : 1);
      if (n % 10 === 0) toast(`🎉 ${n} recorded! Amazing!`);
      go(1, true);
    } catch (e) {
      toast((e as Error).message || "Couldn't save", "err");
    } finally {
      setBusy(false);
    }
  };

  const playExisting = async () => {
    if (!existing) return;
    const audio = await data.getVoiceAudio(existing.id);
    if (!audio) return toast("Couldn't load that recording", "err");
    playSegment(audio, existing.start, existing.end, existing.gain).catch(() => toast("Couldn't play it on this device", "err"));
  };

  const setLive = async (v: VoiceRow, live: boolean) => {
    await data.saveVoice({ ...v, live }, null);
    setDone((m) => new Map(m).set(v.id, { ...v, live }));
  };

  // Keyboard: space records, arrows move, enter keeps.
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (["INPUT", "SELECT", "TEXTAREA"].includes(t.tagName)) return;
      if (e.code === "Space") {
        e.preventDefault();
        start();
      } else if (e.key === "ArrowRight") go(1, false);
      else if (e.key === "ArrowLeft") go(-1, false);
      else if (e.key === "Enter" && pending) keep();
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  });

  const pct = items.length ? Math.round((recordedCount / items.length) * 100) : 0;

  return (
    <div className="space-y-4 max-w-[760px]">
      {item ? (
        <section className="adm-glass rounded-3xl p-4 sm:p-8 text-center space-y-3">
          <div className="flex items-center justify-between text-xs text-[#ADA5D6]">
            <button type="button" onClick={() => go(-1, false)} className="p-2 rounded-xl hover:bg-white/10" aria-label="Previous word"><ChevronLeft className="w-5 h-5" /></button>
            <span className="flex-1 px-2">
              <span className="block">{item.group} · {recordedCount} of {items.length} recorded</span>
              <span className="block h-1.5 mt-1 rounded-full bg-white/8 overflow-hidden">
                <span className="block h-full rounded-full bg-gradient-to-r from-[#FF7A2F] to-[#FFC83D]" style={{ width: `${pct}%` }} />
              </span>
            </span>
            <button type="button" onClick={() => go(1, false)} className="p-2 rounded-xl hover:bg-white/10" aria-label="Next word"><ChevronRight className="w-5 h-5" /></button>
          </div>
          <div lang={lang} className="font-extrabold text-white leading-tight break-words" style={{ fontSize: item.text.length > 6 ? "clamp(44px, 12vw, 88px)" : "clamp(64px, 18vw, 120px)", fontFamily: '"Baloo Paaji 2", "Baloo 2", sans-serif' }}>
            {item.text}
          </div>
          <div className="text-xl text-[#FFC3A0] font-semibold min-h-[1.5em]">{item.roman}</div>
          <div className="text-[#ADA5D6] min-h-[1.4em]">{item.group === "Letters" ? "Say the letter's name" : item.meaning}</div>
          <div className="min-h-[28px]">
            {existing && !pending && (
              <span className="inline-flex gap-2 items-center">
                <Badge tone="green"><Check className="w-3.5 h-3.5" /> Recorded</Badge>
                {!existing.live && <Badge tone="yellow">Waiting for a parent to approve</Badge>}
              </span>
            )}
          </div>

          {/* The big record button with a live volume ring */}
          <div className="flex justify-center py-2">
            <button
              type="button"
              onClick={start}
              aria-label={recording ? "Stop recording" : "Record"}
              className={cx(
                "relative w-28 h-28 sm:w-32 sm:h-32 rounded-full grid place-items-center text-white transition active:scale-95",
                recording ? "bg-rose-500" : "bg-[#FF7A2F] shadow-[0_8px_0_#C9500F]"
              )}
              style={recording ? { boxShadow: `0 0 0 ${6 + level * 40}px rgba(244, 63, 94, 0.28)` } : undefined}
            >
              {recording ? <Square className="w-12 h-12 fill-white" /> : <Mic className="w-14 h-14" />}
            </button>
          </div>
          <p className="text-sm text-[#CFC9EE] min-h-[1.3em]">
            {recording ? "Listening… say the word, then tap to stop" : pending ? "Did that sound good?" : "Tap the button and say the word"}
          </p>

          {pending && (
            <>
              {pending.quiet && <p className="text-sm text-amber-200">That was very quiet. Try holding the phone a little closer.</p>}
              <div className="flex flex-wrap justify-center gap-2">
                <Button kind="soft" icon={<Play className="w-4 h-4" />} onClick={() => playSegment(pending.blob, pending.start, pending.end, pending.gain).catch(() => {})}>Listen</Button>
                <Button kind="soft" icon={<RotateCcw className="w-4 h-4" />} onClick={start}>Try again</Button>
                <Button kind="primary" icon={<Check className="w-4 h-4" />} disabled={busy} onClick={keep}>{busy ? "Saving…" : "Keep it"}</Button>
              </div>
            </>
          )}
          {!pending && !recording && (
            <div className="flex flex-wrap justify-center gap-2">
              {existing && <Button kind="soft" icon={<Play className="w-4 h-4" />} onClick={playExisting}>Play mine</Button>}
              <Button kind="ghost" icon={<SkipForward className="w-4 h-4" />} onClick={() => go(1)}>Skip</Button>
            </div>
          )}
        </section>
      ) : (
        <Card><p className="text-sm text-[#ADA5D6]">Loading words…</p></Card>
      )}

      <Card>
        <div className="flex flex-wrap items-center gap-3">
          <select className="adm-input !w-auto" value={lang} onChange={(e) => setLang(e.target.value as LanguageCode)} aria-label="Language">
            {LANGS.map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}
          </select>
          <div className="flex-1 min-w-[160px]">
            <div className="flex justify-between text-xs text-[#ADA5D6] mb-1">
              <span>{recordedCount} of {items.length} recorded</span>
              <span>{pct}%</span>
            </div>
            <div className="h-2.5 rounded-full bg-white/8 overflow-hidden">
              <div className="h-full rounded-full bg-gradient-to-r from-[#FF7A2F] to-[#FFC83D] transition-all" style={{ width: `${pct}%` }} />
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm text-[#CFC9EE]">
            <Toggle on={onlyTodo} onChange={setOnlyTodo} label="Skip recorded words" />
            Skip recorded
          </label>
        </div>
        <div className="flex flex-wrap gap-1.5 mt-3">
          {GROUPS.filter((g) => items.some((it) => it.group === g)).map((g) => {
            const inG = items.filter((it) => it.group === g);
            const n = inG.filter((it) => done.has(clipId(lang, it.text))).length;
            return (
              <button
                key={g}
                type="button"
                onClick={() => {
                  setPending(null);
                  const k = items.findIndex((it) => it.group === g && (!onlyTodo || !done.has(clipId(lang, it.text))));
                  setI(k >= 0 ? k : items.findIndex((it) => it.group === g));
                }}
                className={cx("px-3 py-1.5 rounded-full text-xs font-semibold border", item?.group === g ? "bg-[#FF7A2F] border-[#FF7A2F] text-white" : "border-white/15 text-[#CFC9EE] hover:text-white")}
              >
                {g} · {n}/{inG.length}
              </button>
            );
          })}
        </div>
      </Card>

      <Card title="Tips for a great recording">
        <ul className="text-sm text-[#CFC9EE] space-y-1 list-disc pl-5">
          <li>Find a quiet room. Hold the phone about a hand's width from your mouth.</li>
          <li>Say each word once, clearly and a little slowly, like you're teaching a younger child.</li>
          <li>Silence at the start and end is trimmed for you, and the volume is evened out.</li>
          <li>Do 20 or 30 words a day. Your progress is saved after every word.</li>
        </ul>
      </Card>

      {isParent && (
        <Card
          title={`Waiting for approval (${waiting.length})`}
          desc="Recordings by a Recorder appear in the app after you approve them."
          actions={
            waiting.length > 0 && (
              <Button kind="primary" onClick={async () => {
                for (const v of waiting) await setLive(v, true);
                toast(`Approved ${waiting.length} recordings`);
              }}>Approve all</Button>
            )
          }
        >
          {waiting.length === 0 ? (
            <p className="text-sm text-[#ADA5D6]">Nothing waiting.</p>
          ) : (
            <ul className="divide-y divide-white/5">
              {waiting.slice(0, 60).map((v) => (
                <li key={v.id} className="flex items-center gap-3 py-2">
                  <span lang={lang} className="flex-1 text-xl font-bold text-white">{v.word}</span>
                  <Button kind="soft" icon={<Play className="w-4 h-4" />} onClick={async () => {
                    const a = await data.getVoiceAudio(v.id);
                    if (a) playSegment(a, v.start, v.end, v.gain).catch(() => {});
                  }}>Play</Button>
                  <Button kind="primary" onClick={() => setLive(v, true)}>Approve</Button>
                  <button type="button" aria-label={`Delete ${v.word}`} className="p-2 rounded-lg text-[#8F88BD] hover:text-rose-300 hover:bg-white/5" onClick={async () => {
                    await data.deleteVoice(v.id);
                    setDone((m) => { const n = new Map(m); n.delete(v.id); return n; });
                  }}><Trash2 className="w-4 h-4" /></button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}
    </div>
  );
};

export default VoiceStudio;
