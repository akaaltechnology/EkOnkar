/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { LanguageCode, Puzzle } from "../types";
import { getAlternativePuzzle, getLevelPuzzle } from "../utils/levels";

/**
 * Returns the puzzle for a level. Each level number is a fixed puzzle (so
 * friends can compare "Level 37"); when the current puzzle is excluded
 * ("Another puzzle"), a different puzzle of the same difficulty is chosen.
 */
export async function generatePuzzle(
  language: LanguageCode,
  level: number,
  excludePuzzleIds: string[] = []
): Promise<Puzzle> {
  const fixed = getLevelPuzzle(language, level);
  if (!excludePuzzleIds.includes(fixed.id)) return fixed;
  return getAlternativePuzzle(language, level, excludePuzzleIds);
}
