/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { Flame, Snowflake } from "lucide-react";
import { StreakState, viewStreak } from "../utils/streak";

interface StreakBadgeProps {
  streak: StreakState;
  onClick?: () => void;
}

const StreakBadge: React.FC<StreakBadgeProps> = ({ streak, onClick }) => {
  const view = viewStreak(streak);
  const tone = view.playedToday
    ? "text-orange-300 border-orange-500/40 bg-orange-500/10"
    : view.atRisk
    ? "text-amber-200 border-amber-400/50 bg-amber-400/10 animate-pulse"
    : "text-slate-400 border-slate-800 bg-[#171A21]";

  const title = view.playedToday
    ? `${view.current}-day streak — done for today`
    : view.atRisk
    ? `Play today to keep your ${view.current}-day streak`
    : "Solve a word to start a streak";

  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-label={title}
      className={`ek-tap h-9 px-2.5 rounded-lg border inline-flex items-center gap-1.5 text-xs font-bold tabular-nums transition-colors ${tone}`}
    >
      <Flame className="w-4 h-4" />
      <span>{view.current}</span>
      {streak.freezes > 0 && (
        <span className="inline-flex items-center gap-0.5 text-sky-300 font-semibold">
          <Snowflake className="w-3.5 h-3.5" />
          {streak.freezes}
        </span>
      )}
    </button>
  );
};

export default StreakBadge;
