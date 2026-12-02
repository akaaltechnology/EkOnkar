/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { AccountTab } from "./AccountCenter";
import { getActiveMember, loadMembers } from "../utils/familyProfiles";

interface AccountMenuProps {
  signedIn: boolean;
  displayName: string;
  onOpen: (tab: AccountTab) => void;
  onSignOut: () => void;
  onSwitchProfile: (id: string) => void;
}

const ITEMS: { tab: AccountTab; label: string; icon: string }[] = [
  { tab: "profile", label: "My profile", icon: "🙂" },
  { tab: "family", label: "Family & kids", icon: "👨‍👩‍👧" },
  { tab: "certificates", label: "Courses & certificates", icon: "🎓" },
  { tab: "settings", label: "Settings", icon: "⚙️" },
  { tab: "security", label: "Sign-in & security", icon: "🔒" },
  { tab: "integrations", label: "Schools & integrations", icon: "🏫" },
  { tab: "plan", label: "Plan & billing", icon: "💳" },
  { tab: "help", label: "Help & privacy", icon: "❓" },
];

const AccountMenu: React.FC<AccountMenuProps> = ({ signedIn, displayName, onOpen, onSignOut, onSwitchProfile }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  const active = getActiveMember();
  const members = loadMembers(displayName);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const go = (tab: AccountTab) => {
    setOpen(false);
    onOpen(tab);
  };

  return (
    <div className="relative shrink-0" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={active && active.id !== "main" ? `Account: ${active.name}` : signedIn ? `Account: ${displayName}` : "Sign in and account"}
        className="ek-tap inline-flex items-center gap-2 pl-1.5 pr-2.5 py-1.5 rounded-lg text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-slate-950 transition-colors whitespace-nowrap"
      >
        <span className="w-6 h-6 rounded-full bg-white/80 flex items-center justify-center text-sm" aria-hidden="true">
          {active?.avatar || "🙂"}
        </span>
        <span className="ek-acct-label max-w-[110px] truncate">
          {active && active.id !== "main" ? active.name : signedIn ? displayName : "Sign In"}
        </span>
        <ChevronDown className="w-3.5 h-3.5" />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute right-0 mt-2 w-72 rounded-2xl bg-[#14171F] border border-slate-700 shadow-2xl z-50 overflow-hidden animate-[pop_0.2s_ease-out]"
        >
          <div className="px-4 py-3 border-b border-slate-800">
            <div className="text-sm font-semibold text-white truncate">
              {signedIn ? displayName : "Not signed in"}
            </div>
            <div className="text-xs text-slate-400">
              {active && active.id !== "main" ? `Playing as ${active.name}` : signedIn ? "Progress syncs to your account" : "Progress is saved on this device"}
            </div>
          </div>

          {members.length > 1 && (
            <div className="px-2 py-2 border-b border-slate-800">
              <div className="px-2 pb-1 text-[11px] font-semibold text-slate-500 uppercase tracking-wide">Switch player</div>
              {members.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    if (m.id === active?.id) return;
                    setOpen(false);
                    onSwitchProfile(m.id);
                  }}
                  className={`w-full flex items-center gap-2.5 px-2 py-1.5 rounded-lg text-sm text-left ${
                    m.id === active?.id ? "bg-amber-400/15 text-amber-200" : "text-slate-200 hover:bg-[#1E222D]"
                  }`}
                >
                  <span className="text-lg" aria-hidden="true">{m.avatar}</span>
                  <span className="flex-1 truncate">{m.name}</span>
                  {m.id === active?.id && <span className="text-xs">✓</span>}
                </button>
              ))}
            </div>
          )}

          <div className="p-2">
            {ITEMS.map((it) => (
              <button
                key={it.tab}
                type="button"
                role="menuitem"
                onClick={() => go(it.tab)}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-slate-200 hover:bg-[#1E222D] text-left"
              >
                <span className="w-5 text-center" aria-hidden="true">{it.icon}</span>
                {it.label}
              </button>
            ))}
          </div>
          <div className="p-2 border-t border-slate-800">
            {signedIn ? (
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  onSignOut();
                }}
                className="w-full px-3 py-2 rounded-lg text-sm text-rose-300 hover:bg-rose-500/10 text-left"
              >
                Sign out
              </button>
            ) : (
              <button
                type="button"
                role="menuitem"
                onClick={() => go("security")}
                className="w-full px-3 py-2 rounded-lg text-sm font-semibold bg-amber-400 hover:bg-amber-300 text-slate-950"
              >
                Sign in or create account
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default AccountMenu;
