/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Shows the newest "What's new" message published from the admin portal,
 * once per message, until the player closes it.
 */
import React, { useState } from "react";
import { Sparkles, X } from "lucide-react";
import { markAnnouncementSeen, seenAnnouncements, useLiveContent } from "../utils/liveContent";

const WhatsNew: React.FC<{ paid: boolean }> = ({ paid }) => {
  const { announcements } = useLiveContent();
  const [seen, setSeen] = useState<string[]>(seenAnnouncements());
  const note = announcements.find(
    (a) => !seen.includes(a.id) && (a.audience === "all" || (a.audience === "paid") === paid)
  );
  if (!note) return null;
  const close = () => {
    markAnnouncementSeen(note.id);
    setSeen([...seen, note.id]);
  };
  const safeLink = note.link && /^https:\/\//.test(note.link) ? note.link : null;
  return (
    <div className="ek-wide max-w-[1200px] mx-auto px-4 sm:px-6 pt-3">
      <div role="status" className="flex items-start gap-3 rounded-2xl border border-amber-400/40 bg-[#12151C] px-4 py-3">
        <span className="w-9 h-9 rounded-xl bg-amber-400 grid place-items-center shrink-0">
          <Sparkles className="w-5 h-5" />
        </span>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold text-white">{note.title}</p>
          {note.body && <p className="text-sm text-slate-300 mt-0.5 whitespace-pre-line">{note.body}</p>}
          {safeLink && (
            <a href={safeLink} target="_blank" rel="noopener noreferrer" className="inline-block mt-1 text-sm font-semibold text-amber-300 underline">
              Learn more
            </a>
          )}
        </div>
        <button type="button" onClick={close} aria-label="Close message" className="ek-tap p-1.5 rounded-lg text-slate-400 hover:text-white">
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

export default WhatsNew;
