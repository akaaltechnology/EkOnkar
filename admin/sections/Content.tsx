/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Add words and pictures. "Live" words appear in the app straight away
 * (Picture game and word lists); "Draft" words wait until you publish them.
 */
import React, { useMemo, useRef, useState } from "react";
import { ImagePlus, Plus, Search, Trash2, Upload } from "lucide-react";
import { fluentEmojiUrl } from "../../utils/fluentEmoji";
import { AdminData, ContentWord, newId } from "../types";
import { Badge, Button, Card, Drawer, Empty, Field, Segmented, Toggle, cx, dateStr, useToast } from "../ui";

export const LANGS = [
  { code: "pa", name: "ਪੰਜਾਬੀ · Punjabi" }, { code: "hi", name: "हिन्दी · Hindi" }, { code: "en", name: "English" },
  { code: "es", name: "Español · Spanish" }, { code: "fr", name: "Français · French" }, { code: "de", name: "Deutsch · German" },
  { code: "it", name: "Italiano · Italian" }, { code: "pt", name: "Português · Portuguese" }, { code: "ru", name: "Русский · Russian" },
  { code: "ja", name: "日本語 · Japanese" }, { code: "ko", name: "한국어 · Korean" }, { code: "zh", name: "中文 · Chinese" },
];
const LANG_CODES = new Set(LANGS.map((l) => l.code));
const blank = (lang: string): ContentWord => ({
  id: newId(), lang, word: "", translit: "", meaningEn: "", category: "", emoji: "", image: "", status: "draft", updatedAt: null,
});

/** Shrinks a picture to 256 px and WebP so it loads fast in the app. */
async function resizeImage(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = () => rej(new Error("That file isn't a picture we can read."));
      i.src = url;
    });
    const size = 256;
    const scale = Math.min(size / img.width, size / img.height, 1);
    const w = Math.round(img.width * scale);
    const h = Math.round(img.height * scale);
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    c.getContext("2d")!.drawImage(img, 0, 0, w, h);
    let out = c.toDataURL("image/webp", 0.85);
    if (!out.startsWith("data:image/webp")) out = c.toDataURL("image/png");
    if (out.length > 240000) throw new Error("The picture is still too big after shrinking. Try a simpler image.");
    return out;
  } finally {
    URL.revokeObjectURL(url);
  }
}

const Picture: React.FC<{ w: Pick<ContentWord, "image" | "emoji">; size: number }> = ({ w, size }) =>
  w.image ? (
    <img src={w.image} alt="" width={size} height={size} style={{ width: size, height: size, objectFit: "contain" }} />
  ) : w.emoji ? (
    fluentEmojiUrl(w.emoji) ? (
      <img src={fluentEmojiUrl(w.emoji)!} alt="" width={size} height={size} style={{ width: size, height: size }} />
    ) : (
      <span style={{ fontSize: size * 0.8, lineHeight: 1 }}>{w.emoji}</span>
    )
  ) : (
    <span className="grid place-items-center rounded-xl bg-white/5 text-[#8F88BD] text-xs" style={{ width: size, height: size }}>No picture</span>
  );

const WordEditor: React.FC<{ word: ContentWord; data: AdminData; onClose: () => void; onSaved: () => void }> = ({ word, data, onClose, onSaved }) => {
  const toast = useToast();
  const [w, setW] = useState<ContentWord>(word);
  const [busy, setBusy] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const set = <K extends keyof ContentWord>(k: K, v: ContentWord[K]) => setW((x) => ({ ...x, [k]: v }));
  const valid = w.word.trim().length > 0 && w.word.trim().length <= 40;

  const save = async (status?: "draft" | "live") => {
    if (!valid) return;
    setBusy(true);
    try {
      await data.saveWord({ ...w, status: status || w.status });
      toast(status === "live" || w.status === "live" ? "Saved. It's live in the app." : "Saved as a draft.");
      onSaved();
      onClose();
    } catch (e) {
      toast((e as Error).message || "Couldn't save", "err");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Drawer title={word.word ? `Edit “${word.word}”` : "Add a word"} onClose={onClose}>
      <div className="grid sm:grid-cols-2 gap-3">
        <Field label="Language">
          <select className="adm-input" value={w.lang} onChange={(e) => set("lang", e.target.value)}>
            {LANGS.map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}
          </select>
        </Field>
        <Field label="Group (optional)" hint="e.g. Animals, Food, Vaisakhi">
          <input className="adm-input" maxLength={40} value={w.category} onChange={(e) => set("category", e.target.value)} />
        </Field>
        <Field label="Word" className="sm:col-span-2">
          <input className="adm-input !text-2xl" lang={w.lang} maxLength={40} value={w.word} onChange={(e) => set("word", e.target.value)} placeholder="ਸੇਬ" />
        </Field>
        <Field label="How to say it" hint="In English letters, e.g. seb">
          <input className="adm-input" maxLength={80} value={w.translit} onChange={(e) => set("translit", e.target.value)} />
        </Field>
        <Field label="Meaning in English">
          <input className="adm-input" maxLength={160} value={w.meaningEn} onChange={(e) => set("meaningEn", e.target.value)} placeholder="Apple" />
        </Field>
      </div>

      <div>
        <span className="block text-xs font-semibold text-[#CFC9EE] mb-1">Picture</span>
        <div className="flex flex-wrap items-center gap-4">
          <div className="w-28 h-28 rounded-2xl bg-white grid place-items-center shrink-0">
            <Picture w={w} size={88} />
          </div>
          <div className="flex-1 min-w-[200px] space-y-2">
            <Field label="Emoji" hint="Paste one emoji, or upload your own picture instead.">
              <input className="adm-input !w-28 text-xl" maxLength={16} value={w.emoji} onChange={(e) => set("emoji", e.target.value.trim())} placeholder="🍎" />
            </Field>
            <div className="flex flex-wrap gap-2">
              <input
                ref={file}
                type="file"
                accept="image/png,image/jpeg,image/webp,image/svg+xml"
                className="hidden"
                onChange={async (e) => {
                  const f = e.target.files?.[0];
                  e.target.value = "";
                  if (!f) return;
                  try {
                    set("image", await resizeImage(f));
                  } catch (err) {
                    toast((err as Error).message, "err");
                  }
                }}
              />
              <Button kind="soft" icon={<ImagePlus className="w-4 h-4" />} onClick={() => file.current?.click()}>
                {w.image ? "Replace picture" : "Upload picture"}
              </Button>
              {w.image && <Button kind="ghost" onClick={() => set("image", "")}>Remove picture</Button>}
            </div>
            <p className="text-[11px] text-[#8F88BD]">Square cartoon pictures on a plain or clear background work best. They're shrunk to 256 px.</p>
          </div>
        </div>
      </div>

      <Card title="Preview in the Picture game">
        <div className="flex items-center gap-4">
          <div className="w-24 h-24 rounded-2xl bg-white grid place-items-center"><Picture w={w} size={72} /></div>
          <div>
            <div className="text-3xl font-bold text-white" lang={w.lang}>{w.word || "—"}</div>
            <div className="text-sm text-[#ADA5D6]">{[w.translit, w.meaningEn].filter(Boolean).join(" · ") || "—"}</div>
          </div>
        </div>
        {!w.image && !w.emoji && <p className="text-xs text-amber-200 mt-3">Without a picture, this word won't appear in the Picture game.</p>}
      </Card>

      <div className="flex flex-wrap justify-end gap-2 pt-1">
        <Button kind="ghost" onClick={onClose}>Cancel</Button>
        <Button kind="soft" disabled={!valid || busy} onClick={() => save("draft")}>Save as draft</Button>
        <Button kind="primary" disabled={!valid || busy} onClick={() => save("live")}>{busy ? "Saving…" : "Publish live"}</Button>
      </div>
    </Drawer>
  );
};

function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let q = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) {
      if (ch === '"' && text[i + 1] === '"') { cell += '"'; i++; }
      else if (ch === '"') q = false;
      else cell += ch;
    } else if (ch === '"') q = true;
    else if (ch === ",") { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(cell); rows.push(row); row = []; cell = "";
    } else cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim()));
}

const Content: React.FC<{ data: AdminData; words: ContentWord[]; reload: () => void }> = ({ data, words, reload }) => {
  const toast = useToast();
  const [lang, setLang] = useState("pa");
  const [status, setStatus] = useState<"all" | "live" | "draft">("all");
  const [q, setQ] = useState("");
  const [edit, setEdit] = useState<ContentWord | null>(null);
  const csv = useRef<HTMLInputElement>(null);

  const list = useMemo(
    () =>
      words.filter(
        (w) =>
          (lang === "all" || w.lang === lang) &&
          (status === "all" || w.status === status) &&
          (!q || `${w.word} ${w.translit} ${w.meaningEn} ${w.category}`.toLowerCase().includes(q.toLowerCase()))
      ),
    [words, lang, status, q]
  );
  const counts = useMemo(() => ({ live: words.filter((w) => w.status === "live").length, draft: words.filter((w) => w.status === "draft").length }), [words]);

  const toggleLive = async (w: ContentWord) => {
    try {
      await data.saveWord({ ...w, status: w.status === "live" ? "draft" : "live" });
      toast(w.status === "live" ? `“${w.word}” is hidden from the app` : `“${w.word}” is live`);
      reload();
    } catch (e) {
      toast((e as Error).message || "Couldn't update", "err");
    }
  };
  const remove = async (w: ContentWord) => {
    if (!confirm(`Delete “${w.word}”? It disappears from the app.`)) return;
    await data.deleteWord(w.id);
    toast("Deleted");
    reload();
  };
  const importCsv = async (f: File) => {
    const rows = parseCsv(await f.text());
    const head = rows[0].map((h) => h.trim().toLowerCase());
    const col = (n: string) => head.indexOf(n);
    if (col("word") < 0) {
      toast("The CSV needs a 'word' column (and ideally lang, translit, meaning, category, emoji).", "err");
      return;
    }
    let n = 0;
    for (const r of rows.slice(1)) {
      const g = (k: string) => (col(k) >= 0 ? (r[col(k)] || "").trim() : "");
      const word = g("word");
      if (!word || word.length > 40) continue;
      const l = g("lang") || lang;
      if (!LANG_CODES.has(l)) continue;
      await data.saveWord({
        ...blank(l), word, translit: g("translit"), meaningEn: g("meaning") || g("meaningen"), category: g("category"),
        emoji: g("emoji"), status: g("status") === "live" ? "live" : "draft",
      });
      n++;
    }
    toast(`Imported ${n} words`);
    reload();
  };

  return (
    <div className="space-y-4">
      <Card
        title="Words and pictures"
        desc={`${counts.live} live in the app · ${counts.draft} drafts. New live words show up in the Picture game and word lists, without an app update.`}
        actions={
          <>
            <input ref={csv} type="file" accept=".csv,text/csv" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) importCsv(f); }} />
            <Button kind="soft" icon={<Upload className="w-4 h-4" />} onClick={() => csv.current?.click()}>Import CSV</Button>
            <Button kind="primary" icon={<Plus className="w-4 h-4" />} onClick={() => setEdit(blank(lang === "all" ? "pa" : lang))}>Add word</Button>
          </>
        }
      >
        <div className="flex flex-wrap gap-2 items-center">
          <select className="adm-input !w-auto" value={lang} onChange={(e) => setLang(e.target.value)} aria-label="Language">
            <option value="all">All languages</option>
            {LANGS.map((l) => <option key={l.code} value={l.code}>{l.name}</option>)}
          </select>
          <Segmented label="Status" value={status} onChange={setStatus} options={[{ id: "all", label: "All" }, { id: "live", label: "Live" }, { id: "draft", label: "Drafts" }]} />
          <div className="relative flex-1 min-w-[180px]">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#8F88BD]" />
            <input className="adm-input !pl-9" placeholder="Search words" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search words" />
          </div>
        </div>
        <p className="text-[11px] text-[#8F88BD] mt-2">CSV columns: lang, word, translit, meaning, category, emoji, status (live or draft).</p>
      </Card>

      {list.length === 0 ? (
        <Card><Empty>No words here yet. Tap “Add word” to add the first one.</Empty></Card>
      ) : (
        <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-3">
          {list.map((w) => (
            <div key={w.id} className="adm-glass rounded-2xl p-3 flex gap-3 items-center">
              <button type="button" onClick={() => setEdit(w)} className="w-16 h-16 rounded-xl bg-white grid place-items-center shrink-0" aria-label={`Edit ${w.word}`}>
                <Picture w={w} size={48} />
              </button>
              <button type="button" onClick={() => setEdit(w)} className="flex-1 min-w-0 text-left">
                <span className="block text-xl font-bold text-white truncate" lang={w.lang}>{w.word}</span>
                <span className="block text-xs text-[#ADA5D6] truncate">{[w.translit, w.meaningEn].filter(Boolean).join(" · ")}</span>
                <span className="flex flex-wrap gap-1 mt-1">
                  <Badge tone={w.status === "live" ? "green" : "grey"}>{w.status === "live" ? "Live" : "Draft"}</Badge>
                  <Badge>{w.lang.toUpperCase()}</Badge>
                  {w.category && <Badge tone="purple">{w.category}</Badge>}
                </span>
              </button>
              <div className="flex flex-col items-end gap-2">
                <Toggle on={w.status === "live"} onChange={() => toggleLive(w)} label={`${w.word} live`} />
                <button type="button" onClick={() => remove(w)} aria-label={`Delete ${w.word}`} className="p-1.5 rounded-lg text-[#8F88BD] hover:text-rose-300 hover:bg-white/5">
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
      {edit && <WordEditor word={edit} data={data} onClose={() => setEdit(null)} onSaved={reload} />}
      <p className={cx("text-[11px] text-[#8F88BD]")}>Last change: {dateStr(words[0]?.updatedAt)}</p>
    </div>
  );
};

export default Content;
