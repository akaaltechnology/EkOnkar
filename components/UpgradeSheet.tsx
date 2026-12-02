/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import Emoji from "./Emoji";
import { Feature, UPGRADE_COPY } from "../utils/entitlements";

/** Friendly "this needs Premium" sheet. Plans open behind the parent PIN. */
const UpgradeSheet: React.FC<{
  feature: Feature | null;
  onClose: () => void;
  onSeePlans: () => void;
}> = ({ feature, onClose, onSeePlans }) => {
  useEffect(() => {
    if (!feature) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [feature, onClose]);

  return (
    <AnimatePresence>
      {feature && (
        <motion.div
          className="fixed inset-0 z-[60] flex items-end sm:items-center justify-center p-0 sm:p-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="upgrade-title"
        >
          <button type="button" aria-label="Close" className="absolute inset-0 bg-black/50" onClick={onClose} />
          <motion.div
            initial={{ y: 60, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 60, opacity: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
            className="ek-keep relative w-full sm:max-w-md bg-white text-slate-900 rounded-t-[28px] sm:rounded-[28px] p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] text-center shadow-2xl"
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="absolute top-3 right-3 w-11 h-11 rounded-full bg-slate-100 grid place-items-center"
            >
              <X className="w-5 h-5" />
            </button>
            <div className="mx-auto w-20 h-20 rounded-3xl bg-gradient-to-br from-[#FFE7D1] to-[#EDE0FF] grid place-items-center">
              <Emoji e="👑" size={48} />
            </div>
            <h2 id="upgrade-title" className="text-2xl font-extrabold mt-4">
              {UPGRADE_COPY[feature].title}
            </h2>
            <p className="text-slate-600 mt-2">{UPGRADE_COPY[feature].body}</p>
            <ul className="text-left text-sm font-semibold text-slate-700 mt-4 space-y-1.5 bg-[#FFF7EE] rounded-2xl p-4">
              <li>✅ Every level in all 12 languages</li>
              <li>✅ All lessons, the final test and certificates</li>
              <li>✅ Every Picture Quest game and Hard mode</li>
              <li>✅ Family plan: up to 6 players</li>
            </ul>
            <button
              type="button"
              onClick={onSeePlans}
              className="mt-5 w-full min-h-[52px] rounded-2xl font-extrabold text-white bg-gradient-to-b from-[#FFA05C] to-[#FF7A2F] shadow-[0_4px_0_#C9500F]"
            >
              See plans (a grown-up will need the PIN)
            </button>
            <button type="button" onClick={onClose} className="mt-2 w-full min-h-[44px] font-bold text-slate-500">
              Not now
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export default UpgradeSheet;
