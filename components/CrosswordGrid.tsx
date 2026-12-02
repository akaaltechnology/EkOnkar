/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo } from "react";
import { LanguageCode, Puzzle, RevealedCell } from "../types";
import { splitGraphemes } from "../utils/gurmukhi";

interface CrosswordGridProps {
  puzzle: Puzzle;
  language: LanguageCode;
  foundWords: string[];
  revealedCells?: RevealedCell[];
  onWordClick?: (word: string) => void;
  /** A found word to light up on the grid (tap a word in the list to find it). */
  highlightWord?: string | null;
}

const CrosswordGrid: React.FC<CrosswordGridProps> = ({
  puzzle,
  language,
  foundWords,
  revealedCells = [],
  onWordClick,
  highlightWord,
}) => {
  const { grid, masks, width, height, minX, minY } = useMemo(() => {
    if (!puzzle.words || puzzle.words.length === 0) {
      return { grid: [], masks: [], width: 0, height: 0, minX: 0, minY: 0 };
    }

    let cMinX = Infinity;
    let cMaxX = -Infinity;
    let cMinY = Infinity;
    let cMaxY = -Infinity;

    const tokenized = puzzle.words.map((pw) => ({
      ...pw,
      tokens: splitGraphemes(pw.word, language),
    }));

    tokenized.forEach((pw) => {
      for (let i = 0; i < pw.tokens.length; i++) {
        const curX = pw.direction === "h" ? pw.x + i : pw.x;
        const curY = pw.direction === "v" ? pw.y + i : pw.y;
        cMinX = Math.min(cMinX, curX);
        cMaxX = Math.max(cMaxX, curX);
        cMinY = Math.min(cMinY, curY);
        cMaxY = Math.max(cMaxY, curY);
      }
    });

    const w = cMaxX - cMinX + 1;
    const h = cMaxY - cMinY + 1;

    const g: (string | null)[][] = Array.from({ length: h }, () =>
      Array(w).fill(null)
    );
    const m: boolean[][] = Array.from({ length: h }, () =>
      Array(w).fill(false)
    );

    tokenized.forEach((pw) => {
      for (let i = 0; i < pw.tokens.length; i++) {
        const curX = (pw.direction === "h" ? pw.x + i : pw.x) - cMinX;
        const curY = (pw.direction === "v" ? pw.y + i : pw.y) - cMinY;
        if (curX >= 0 && curX < w && curY >= 0 && curY < h) {
          g[curY][curX] = pw.tokens[i];
          m[curY][curX] = true;
        }
      }
    });

    return { grid: g, masks: m, width: w, height: h, minX: cMinX, minY: cMinY };
  }, [puzzle, language]);

  if (width === 0 || height === 0) return null;

  const highlightSet = useMemo(() => {
    const set = new Set<string>();
    const hw = puzzle.words.find((w) => w.word === highlightWord);
    if (!hw) return set;
    splitGraphemes(hw.word, language).forEach((_, i) => {
      set.add(hw.direction === "h" ? `${hw.x + i},${hw.y}` : `${hw.x},${hw.y + i}`);
    });
    return set;
  }, [highlightWord, puzzle, language]);

  const getSolvedWordAt = (relX: number, relY: number): string | null => {
    const absoluteX = relX + minX;
    const absoluteY = relY + minY;
    const match = puzzle.words.find((pw) => {
      if (!foundWords.includes(pw.word)) return false;
      const tokens = splitGraphemes(pw.word, language);
      for (let i = 0; i < tokens.length; i++) {
        const curX = pw.direction === "h" ? pw.x + i : pw.x;
        const curY = pw.direction === "v" ? pw.y + i : pw.y;
        if (curX === absoluteX && curY === absoluteY) return true;
      }
      return false;
    });
    return match ? match.word : null;
  };

  const isCellHinted = (relX: number, relY: number): boolean => {
    const absoluteX = relX + minX;
    const absoluteY = relY + minY;
    return revealedCells.some(
      (c) => c.x === absoluteX && c.y === absoluteY
    );
  };

  const maxDim = Math.max(width, height);
  // Cells size themselves to the space available (see .ek-grid in index.css): never wider
  // than the card on small phones, never bigger than a comfortable maximum on desktops.
  const maxCell = maxDim >= 8 ? 46 : maxDim >= 6 ? 52 : 60;
  const gapPx = maxDim >= 8 ? 4 : 6;
  const cellSize = `min(calc(${maxCell}px * var(--ek-game-scale, 1)), calc((100cqw - ${(width - 1) * gapPx + 8}px) / ${width}))`;
  const cellClass = "";

  return (
    <div
      key={puzzle.id}
      className="ek-grid-wrap flex justify-center items-center max-w-full max-h-full min-w-0 min-h-0"
    >
      <div
        className="ek-grid p-1 justify-center items-center"
        style={{
          gridTemplateColumns: `repeat(${width}, auto)`,
          gridTemplateRows: `repeat(${height}, auto)`,
          width: "fit-content",
          ["--ek-cell" as string]: cellSize,
          ["--ek-cell-gap" as string]: `${gapPx}px`,
          ["--ek-rows" as string]: String(height),
        } as React.CSSProperties}
      >
        {grid.map((row, y) =>
          row.map((char, x) => {
            const solvedWord = getSolvedWordAt(x, y);
            const revealed = Boolean(solvedWord);
            const hinted = !revealed && isCellHinted(x, y);
            const isMasked = masks[y][x];
            const lit = highlightSet.has(`${x + minX},${y + minY}`);

            return (
              <button
                key={`${x}-${y}`}
                type="button"
                disabled={!revealed || !onWordClick}
                title={
                  solvedWord
                    ? `Describe meaning of "${solvedWord}"`
                    : undefined
                }
                onClick={() => {
                  if (solvedWord && onWordClick) onWordClick(solvedWord);
                }}
                className={`${cellClass} ${lit ? "ek-cell-lit" : ""} rounded-[22%] flex items-center justify-center transition-all duration-200
                  ${
                    !isMasked
                      ? "invisible pointer-events-none"
                      : revealed
                      ? "bg-gradient-to-b from-[#FFA05C] to-[#F2691E] text-white shadow-[inset_0_-4px_0_rgba(0,0,0,0.18),inset_0_2px_0_rgba(255,255,255,0.3),0_6px_14px_-6px_rgba(242,105,30,0.7)] [text-shadow:0_1px_0_rgba(0,0,0,0.2)] cursor-pointer hover:brightness-105 ek-cell-pop"
                      : hinted
                      ? "bg-[#1A2434] border border-sky-400/70 text-sky-300 cursor-default"
                      : "bg-[#171A21] border-2 border-slate-700/70 shadow-[inset_0_-3px_0_rgba(0,0,0,0.07)] text-transparent cursor-default"
                  }
                `}
                style={{
                  transitionDelay: revealed ? `${((x + y) % 4) * 35}ms` : "0ms",
                }}
              >
                {isMasked && (
                  <span
                    className={`font-extrabold leading-none select-none transition-opacity duration-200 ${
                      revealed || hinted ? "opacity-100" : "opacity-0"
                    }`}
                  >
                    {char}
                  </span>
                )}
              </button>
            );
          })
        )}
      </div>
    </div>
  );
};

export default CrosswordGrid;
