/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { LanguageCode } from "../types";
import { getWordBank } from "../data/wordBanks";

/**
 * Finds a picture (emoji) for a word:
 *   1. the word's own entry in the language's word bank
 *   2. otherwise a match on its English meaning ("Moon", "Lotus / Flower" …),
 *      learned from every bank plus a small extra list
 * Returns undefined when nothing fits, so abstract words stay picture-free
 * rather than getting a misleading picture.
 */

const EXTRA: Record<string, string> = {
  sun: "☀️", moon: "🌙", star: "⭐", sky: "🌤️", cloud: "☁️", rain: "🌧️", snow: "❄️",
  wind: "💨", fire: "🔥", water: "💧", sea: "🌊", ocean: "🌊", lake: "🏞️", river: "🏞️",
  mountain: "⛰️", tree: "🌳", forest: "🌲", flower: "🌸", rose: "🌹", lotus: "🪷", leaf: "🍃",
  garden: "🏡", home: "🏠", house: "🏠", door: "🚪", window: "🪟", bed: "🛏️", chair: "🪑",
  book: "📖", pen: "🖊️", school: "🏫", teacher: "🧑‍🏫", friend: "🤝", love: "❤️", heart: "❤️",
  king: "👑", queen: "👸", crown: "👑", mother: "👩", father: "👨", child: "🧒", baby: "👶",
  cat: "🐱", dog: "🐶", bird: "🐦", fish: "🐟", horse: "🐎", cow: "🐄", lion: "🦁",
  tiger: "🐯", elephant: "🐘", bear: "🐻", duck: "🦆", parrot: "🦜", peacock: "🦚",
  snake: "🐍", cobra: "🐍", deer: "🦌", monkey: "🐒", mouse: "🐭", rabbit: "🐰",
  apple: "🍎", mango: "🥭", banana: "🍌", pear: "🍐", grape: "🍇", orange: "🍊",
  bread: "🍞", milk: "🥛", tea: "🍵", rice: "🍚", salt: "🧂", honey: "🍯", cake: "🎂",
  fruit: "🍎", juice: "🧃", soup: "🍲", egg: "🥚", cheese: "🧀",
  hand: "✋", eye: "👁️", ear: "👂", nose: "👃", mouth: "👄", foot: "🦶", head: "🙂",
  car: "🚗", bus: "🚌", train: "🚆", boat: "⛵", ship: "🚢", plane: "✈️",
  music: "🎵", song: "🎵", drum: "🥁", game: "🎲", ball: "⚽", kite: "🪁", gift: "🎁",
  gold: "🥇", jewel: "💎", gem: "💎", money: "💰", wealth: "💰", time: "⌛", clock: "🕰️",
  night: "🌃", morning: "🌅", evening: "🌆", day: "🌞", summer: "☀️", winter: "⛄",
  spring: "🌸", autumn: "🍁", world: "🌍", earth: "🌍", city: "🏙️", village: "🏘️",
  road: "🛣️", journey: "🧳", map: "🗺️", happy: "😊", sad: "😢", fear: "😨",
  light: "💡", idea: "💡", smile: "😊", tear: "💧", wheat: "🌾", crop: "🌾", harvest: "🌾",
  prayer: "🙏", god: "🙏", faith: "🙏", peace: "🕊️", art: "🎨", colour: "🎨", color: "🎨",
  red: "🔴", blue: "🔵", green: "🟢", yellow: "🟡", black: "⚫", white: "⚪",
};

let index: Map<string, string> | null = null;

function keyOf(meaning: string): string[] {
  return meaning
    .toLowerCase()
    .split(/[\/;,()]/)
    .map((s) => s.trim().replace(/^(a|an|the|to)\s+/, ""))
    .filter(Boolean);
}

function buildIndex(): Map<string, string> {
  const m = new Map<string, string>(Object.entries(EXTRA));
  (["en", "pa", "hi", "es", "fr", "de", "it", "pt", "ru", "ja", "ko", "zh"] as LanguageCode[]).forEach(
    (lang) => {
      getWordBank(lang).forEach((b) => {
        if (!b.emoji) return;
        keyOf(b.meaningEn).forEach((k) => {
          if (!m.has(k) && k.split(" ").length <= 2) m.set(k, b.emoji!);
        });
      });
    }
  );
  return m;
}

const byWord = new Map<string, Map<string, string>>();

export function getWordEmoji(
  lang: LanguageCode,
  word: string,
  meaningEn?: string,
  explicit?: string
): string | undefined {
  if (explicit) return explicit;
  if (!byWord.has(lang)) {
    const m = new Map<string, string>();
    getWordBank(lang).forEach((b) => b.emoji && m.set(b.word.normalize("NFC"), b.emoji));
    byWord.set(lang, m);
  }
  const direct = byWord.get(lang)!.get(word.normalize("NFC"));
  if (direct) return direct;
  if (!meaningEn) return undefined;
  if (!index) index = buildIndex();
  for (const k of keyOf(meaningEn)) {
    const hit =
      index.get(k) ||
      (k.endsWith("es") ? index.get(k.slice(0, -2)) : undefined) ||
      (k.endsWith("s") ? index.get(k.slice(0, -1)) : undefined);
    if (hit) return hit;
  }
  return undefined;
}
