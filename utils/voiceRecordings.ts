/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Family voice recordings, made in the admin portal's Voice studio and stored in
 * Firestore:
 *   voiceClipsMeta/{id}  small: word, language, trim points, volume, live
 *   voiceClips/{id}      the sound itself (a data URL, a few KB)
 * The app keeps the list of recorded words, fetches a sound the first time it is
 * needed, and plays only the spoken part (silence trimmed, volume evened out).
 */
import { collection, doc, getDoc, onSnapshot, query, where } from "firebase/firestore";
import { db } from "../services/firebase";

export interface VoiceMeta {
  id: string;
  lang: string;
  word: string;
  start: number; // seconds
  end: number;
  gain: number;
  live: boolean;
  by?: string | null;
  at?: number | null;
}

export const clipId = (lang: string, word: string) =>
  `${lang}_${Array.from(new TextEncoder().encode(word.normalize("NFC").trim()))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("")}`;

// ---------- sound helpers (shared with the admin portal) ----------
let ctx: AudioContext | null = null;
export function audioContext(): AudioContext {
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    ctx = new AC();
  }
  if (ctx.state === "suspended") ctx.resume().catch(() => {});
  return ctx;
}

async function toBuffer(src: Blob | string): Promise<AudioBuffer> {
  const ab = typeof src === "string" ? await (await fetch(src)).arrayBuffer() : await src.arrayBuffer();
  const c = audioContext();
  return await new Promise<AudioBuffer>((res, rej) => {
    const p = c.decodeAudioData(ab, res, rej);
    if (p && typeof (p as Promise<AudioBuffer>).then === "function") (p as Promise<AudioBuffer>).then(res, rej);
  });
}

/** Finds where the speech starts and ends, and how much to turn it up. */
export async function analyse(blob: Blob): Promise<{ start: number; end: number; gain: number; duration: number; peak: number }> {
  const buf = await toBuffer(blob);
  const data = buf.getChannelData(0);
  const sr = buf.sampleRate;
  const frame = Math.max(1, Math.round(sr * 0.01));
  const rms: number[] = [];
  let peak = 0;
  for (let i = 0; i < data.length; i += frame) {
    let s = 0;
    const n = Math.min(frame, data.length - i);
    for (let j = 0; j < n; j++) {
      const v = data[i + j];
      s += v * v;
      if (Math.abs(v) > peak) peak = Math.abs(v);
    }
    rms.push(Math.sqrt(s / n));
  }
  const loud = Math.max(...rms, 1e-6);
  const thresh = Math.max(loud * 0.12, 0.008);
  let a = rms.findIndex((v) => v >= thresh);
  let b = rms.length - 1 - [...rms].reverse().findIndex((v) => v >= thresh);
  if (a < 0) {
    a = 0;
    b = rms.length - 1;
  }
  const start = Math.max(0, a * 0.01 - 0.06);
  const end = Math.min(buf.duration, (b + 1) * 0.01 + 0.15);
  const gain = Math.min(6, Math.max(0.5, 0.85 / Math.max(peak, 1e-3)));
  return { start, end, gain, duration: buf.duration, peak };
}

let playing: AudioBufferSourceNode | null = null;
export function stopPlayback() {
  try {
    playing?.stop();
  } catch {
    /* already stopped */
  }
  playing = null;
}

/** Plays the spoken part of a recording. Resolves when it ends. */
export async function playSegment(src: Blob | string | AudioBuffer, start: number, end: number, gain: number): Promise<void> {
  const buf = src instanceof AudioBuffer ? src : await toBuffer(src);
  const c = audioContext();
  stopPlayback();
  const node = c.createBufferSource();
  node.buffer = buf;
  const g = c.createGain();
  g.gain.value = gain;
  node.connect(g).connect(c.destination);
  playing = node;
  const dur = Math.max(0.05, Math.min(buf.duration, end) - start);
  return new Promise((res) => {
    node.onended = () => res();
    node.start(0, start, dur);
  });
}

// ---------- the app's side ----------
const metas = new Map<string, VoiceMeta>();
const buffers = new Map<string, Promise<AudioBuffer>>();
let started = false;

export function startVoiceRecordings(): void {
  if (started || typeof window === "undefined") return;
  started = true;
  try {
    onSnapshot(
      query(collection(db, "voiceClipsMeta"), where("live", "==", true)),
      (snap) => {
        if (snap.empty && snap.metadata.fromCache) return;
        metas.clear();
        snap.docs.forEach((d) => metas.set(d.id, { id: d.id, ...(d.data() as Omit<VoiceMeta, "id">) }));
      },
      () => {}
    );
  } catch {
    /* Firebase not available */
  }
}

export function hasRecording(word: string, lang: string): boolean {
  return metas.has(clipId(lang, word));
}

function bufferFor(id: string): Promise<AudioBuffer> {
  let p = buffers.get(id);
  if (!p) {
    p = getDoc(doc(db, "voiceClips", id)).then((s) => {
      const audio = s.exists() ? (s.data().audio as string) : null;
      if (!audio) throw new Error("missing");
      return toBuffer(audio);
    });
    p.catch(() => buffers.delete(id));
    buffers.set(id, p);
  }
  return p;
}

/**
 * Plays a family recording for a word ("ੳ, ਊਠ" plays both parts).
 * Returns false straight away when any part has no recording.
 */
export function playRecording(word: string, lang: string, onFail?: () => void): boolean {
  const parts = word.split(/,\s*/).map((w) => metas.get(clipId(lang, w)));
  if (!parts.length || parts.some((m) => !m)) return false;
  (async () => {
    try {
      for (let i = 0; i < parts.length; i++) {
        const m = parts[i]!;
        await playSegment(await bufferFor(m.id), m.start, m.end, m.gain);
        if (i + 1 < parts.length) await new Promise((r) => setTimeout(r, 160));
      }
    } catch {
      onFail?.();
    }
  })();
  return true;
}
