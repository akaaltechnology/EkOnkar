/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * "What's new" messages: shown once at the top of the app to the chosen players.
 */
import React, { useState } from "react";
import { Megaphone, Plus, Trash2 } from "lucide-react";
import { AdminData, AnnouncementRow, newId } from "../types";
import { Badge, Button, Card, Drawer, Empty, Field, Segmented, Toggle, dateStr, useToast } from "../ui";

const AUDIENCE = { all: "Everyone", free: "Free players", paid: "Paying families" } as const;

const Editor: React.FC<{ note: AnnouncementRow; data: AdminData; onClose: () => void; onSaved: () => void }> = ({ note, data, onClose, onSaved }) => {
  const toast = useToast();
  const [n, setN] = useState(note);
  const [busy, setBusy] = useState(false);
  const linkOk = !n.link || /^https:\/\/\S+$/.test(n.link);
  const valid = n.title.trim().length > 0 && n.title.length <= 80 && n.body.length <= 600 && linkOk;
  const save = async () => {
    setBusy(true);
    try {
      await data.saveAnnouncement({ ...n, title: n.title.trim(), body: n.body.trim() });
      toast(n.live ? "Published. Players see it next time they open the app." : "Saved (not shown yet).");
      onSaved();
      onClose();
    } catch (e) {
      toast((e as Error).message || "Couldn't save", "err");
    } finally {
      setBusy(false);
    }
  };
  return (
    <Drawer title={note.title ? "Edit message" : "New message"} onClose={onClose}>
      <Field label={`Title (${n.title.length}/80)`}>
        <input className="adm-input" maxLength={80} value={n.title} onChange={(e) => setN({ ...n, title: e.target.value })} placeholder="New: Vaisakhi word pack" />
      </Field>
      <Field label={`Message (${n.body.length}/600)`}>
        <textarea className="adm-input min-h-[110px]" maxLength={600} value={n.body} onChange={(e) => setN({ ...n, body: e.target.value })} />
      </Field>
      <Field label="Link (optional)" hint={linkOk ? "Must start with https://" : "The link must start with https://"}>
        <input className="adm-input" value={n.link} onChange={(e) => setN({ ...n, link: e.target.value.trim() })} placeholder="https://" />
      </Field>
      <Field label="Who sees it">
        <Segmented label="Who sees it" value={n.audience} onChange={(v) => setN({ ...n, audience: v })} options={(Object.keys(AUDIENCE) as (keyof typeof AUDIENCE)[]).map((k) => ({ id: k, label: AUDIENCE[k] }))} />
      </Field>
      <div className="flex items-center justify-between gap-3">
        <span>
          <span className="block text-sm font-semibold text-white">Show in the app</span>
          <span className="block text-xs text-[#ADA5D6]">Each player sees it once, until they close it.</span>
        </span>
        <Toggle on={n.live} onChange={(v) => setN({ ...n, live: v })} label="Show in the app" />
      </div>
      <Card title="Preview">
        <div className="flex gap-3 rounded-2xl border border-[#FF7A2F]/40 bg-[#1B1640] p-3">
          <span className="w-9 h-9 rounded-xl bg-[#FF7A2F] grid place-items-center shrink-0"><Megaphone className="w-5 h-5 text-white" /></span>
          <span>
            <span className="block text-sm font-bold text-white">{n.title || "Title"}</span>
            <span className="block text-sm text-[#CFC9EE] whitespace-pre-line">{n.body}</span>
            {n.link && <span className="block text-sm font-semibold text-[#FFAA70] underline mt-1">Learn more</span>}
          </span>
        </div>
      </Card>
      <div className="flex justify-end gap-2">
        <Button kind="ghost" onClick={onClose}>Cancel</Button>
        <Button kind="primary" disabled={!valid || busy} onClick={save}>{busy ? "Saving…" : n.live ? "Publish" : "Save"}</Button>
      </div>
    </Drawer>
  );
};

const Updates: React.FC<{ data: AdminData; notes: AnnouncementRow[]; reload: () => void }> = ({ data, notes, reload }) => {
  const toast = useToast();
  const [edit, setEdit] = useState<AnnouncementRow | null>(null);
  return (
    <div className="space-y-4">
      <Card
        title="What's new messages"
        desc="Tell players about new words, features or offers. Live messages appear at the top of the app."
        actions={<Button kind="primary" icon={<Plus className="w-4 h-4" />} onClick={() => setEdit({ id: newId(), title: "", body: "", audience: "all", link: "", live: true, updatedAt: null })}>New message</Button>}
      >
        {notes.length === 0 ? (
          <Empty>No messages yet.</Empty>
        ) : (
          <ul className="divide-y divide-white/5">
            {notes.map((n) => (
              <li key={n.id} className="flex flex-wrap items-center gap-3 py-3">
                <button type="button" onClick={() => setEdit(n)} className="flex-1 min-w-[200px] text-left">
                  <span className="block font-semibold text-white">{n.title}</span>
                  <span className="block text-sm text-[#ADA5D6] line-clamp-2">{n.body}</span>
                </button>
                <Badge tone={n.live ? "green" : "grey"}>{n.live ? "Live" : "Hidden"}</Badge>
                <Badge tone="purple">{AUDIENCE[n.audience]}</Badge>
                <span className="text-xs text-[#8F88BD] w-24">{dateStr(n.updatedAt)}</span>
                <Toggle
                  on={n.live}
                  label={`${n.title} live`}
                  onChange={async (v) => {
                    await data.saveAnnouncement({ ...n, live: v });
                    toast(v ? "Message is live" : "Message hidden");
                    reload();
                  }}
                />
                <button
                  type="button"
                  aria-label={`Delete ${n.title}`}
                  onClick={async () => {
                    if (!confirm(`Delete “${n.title}”?`)) return;
                    await data.deleteAnnouncement(n.id);
                    reload();
                  }}
                  className="p-1.5 rounded-lg text-[#8F88BD] hover:text-rose-300 hover:bg-white/5"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Card>
      {edit && <Editor note={edit} data={data} onClose={() => setEdit(null)} onSaved={reload} />}
    </div>
  );
};

export default Updates;
