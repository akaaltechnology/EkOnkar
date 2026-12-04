/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect } from "react";
import confetti from "canvas-confetti";

const COLORS = ["#FF7A2F", "#7C4DFF", "#22C58B", "#FFC53D", "#FF5C8A", "#36B5FF"];

/**
 * Celebration burst using canvas-confetti (ISC licence). Two side cannons and a shower of
 * stars. Skipped for people who prefer reduced motion.
 */
const Confetti: React.FC<{ pieces?: number }> = ({ pieces = 70 }) => {
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
    const fire = confetti;
    const base = { colors: COLORS, ticks: 220, zIndex: 70, disableForReducedMotion: true };
    fire({ ...base, particleCount: Math.round(pieces * 0.6), angle: 60, spread: 70, origin: { x: 0, y: 0.75 } });
    fire({ ...base, particleCount: Math.round(pieces * 0.6), angle: 120, spread: 70, origin: { x: 1, y: 0.75 } });
    const t = window.setTimeout(() => {
      fire({ ...base, particleCount: pieces, spread: 120, startVelocity: 28, scalar: 1.2, shapes: ["star", "circle"], origin: { x: 0.5, y: 0.3 } });
    }, 250);
    return () => {
      window.clearTimeout(t);
      fire.reset();
    };
  }, [pieces]);
  return null;
};

export default Confetti;

const CELEBRATIONS = ["🎉", "🌟", "🏆", "🦁", "🎈", "🥳", "🚀", "🌈", "👏", "💪"];
export function levelCelebrationEmoji(level: number): string {
  return CELEBRATIONS[(level - 1) % CELEBRATIONS.length];
}
