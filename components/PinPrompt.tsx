/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { checkParentPin } from "../utils/familyProfiles";

/** Asks for the parent PIN before a protected action. */
const PinPrompt: React.FC<{ title: string; onOk: () => void; onCancel: () => void }> = ({ title, onOk, onCancel }) => {
  const [pin, setPin] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const ok = await checkParentPin(pin);
    setBusy(false);
    if (ok) onOk();
    else {
      setErr("That PIN is not right. Ask a parent.");
      setPin("");
    }
  };

  return (
    <div className="fixed inset-0 z-[90] bg-black/75 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label={title}>
      <form onSubmit={submit} className="w-full max-w-xs rounded-2xl bg-[#14171F] border border-slate-700 p-6 text-center space-y-4 shadow-2xl">
        <div className="text-4xl" aria-hidden="true">🔒</div>
        <h2 className="text-lg font-semibold text-white">{title}</h2>
        <p className="text-sm text-slate-400">Enter the parent PIN</p>
        <input
          value={pin}
          onChange={(e) => {
            setPin(e.target.value.replace(/\D/g, "").slice(0, 6));
            setErr("");
          }}
          inputMode="numeric"
          type="password"
          autoFocus
          aria-label="Parent PIN"
          className="w-full text-center tracking-[0.5em] text-2xl bg-[#171B24] border border-slate-700 rounded-xl px-3 py-3 text-white"
        />
        {err && <p className="text-sm text-rose-300" role="alert">{err}</p>}
        <div className="flex gap-2">
          <button type="button" onClick={onCancel} className="flex-1 py-2.5 rounded-xl bg-[#1E222D] text-slate-200 text-sm font-semibold">
            Cancel
          </button>
          <button type="submit" disabled={pin.length < 4 || busy} className="flex-1 py-2.5 rounded-xl bg-amber-400 disabled:opacity-40 text-slate-950 text-sm font-semibold">
            Unlock
          </button>
        </div>
      </form>
    </div>
  );
};

export default PinPrompt;
