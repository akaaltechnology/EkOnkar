/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo } from "react";

const COLORS = ["#F59E0B", "#EF4444", "#10B981", "#3B82F6", "#EC4899", "#A855F7", "#FACC15"];

/** Lightweight CSS confetti burst. Hidden for people who prefer reduced motion. */
const Confetti: React.FC<{ pieces?: number }> = ({ pieces = 70 }) => {
  const bits = useMemo(
    () =>
      Array.from({ length: pieces }, (_, i) => ({
        left: Math.random() * 100,
        delay: Math.random() * 0.6,
        duration: 1.8 + Math.random() * 1.6,
        size: 6 + Math.random() * 8,
        rotate: Math.random() * 360,
        color: COLORS[i % COLORS.length],
        round: i % 3 === 0,
      })),
    [pieces]
  );
  return (
    <div className="ek-confetti pointer-events-none fixed inset-0 overflow-hidden z-[60]" aria-hidden="true">
      {bits.map((b, i) => (
        <span
          key={i}
          style={{
            left: `${b.left}%`,
            width: b.size,
            height: b.round ? b.size : b.size * 0.45,
            background: b.color,
            borderRadius: b.round ? "50%" : 2,
            animationDelay: `${b.delay}s`,
            animationDuration: `${b.duration}s`,
            transform: `rotate(${b.rotate}deg)`,
          }}
        />
      ))}
    </div>
  );
};

export default Confetti;

const CELEBRATIONS = ["🎉", "🌟", "🏆", "🦁", "🎈", "🥳", "🚀", "🌈", "👏", "💪"];
export function levelCelebrationEmoji(level: number): string {
  return CELEBRATIONS[(level - 1) % CELEBRATIONS.length];
}
