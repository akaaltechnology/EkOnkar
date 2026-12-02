/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 *
 * Microsoft Fluent Emoji (3D), MIT licence: https://github.com/microsoft/fluentui-emoji
 * The images are self-hosted in public/emoji as 128px WebP so every phone shows the
 * same pictures, and they work offline. Regenerate with: python3 scripts/build-emoji.py
 */

/** Custom cartoon illustrations (scripts/pictures). Filled in by import_pictures.py. */
const ILLUSTRATED = new Set<string>([]);

const AVAILABLE = new Set<string>(["1f004", "1f0cf", "1f300", "1f303", "1f305", "1f306", "1f307", "1f308", "1f309", "1f30a", "1f30b", "1f30d", "1f310", "1f315", "1f317", "1f319", "1f31e", "1f31f", "1f324", "1f326", "1f327", "1f32c", "1f32d", "1f331", "1f332", "1f333", "1f334", "1f336", "1f337", "1f338", "1f339", "1f33a", "1f33b", "1f33c", "1f33d", "1f33e", "1f33f", "1f341", "1f343", "1f344", "1f345", "1f346", "1f347", "1f348", "1f349", "1f34a", "1f34b", "1f34b-200d-1f7e9", "1f34c", "1f34d", "1f34e", "1f34f", "1f350", "1f351", "1f353", "1f356", "1f359", "1f35a", "1f35b", "1f35c", "1f35d", "1f35e", "1f360", "1f363", "1f366", "1f36a", "1f36c", "1f36f", "1f370", "1f371", "1f372", "1f373", "1f375", "1f37d", "1f380", "1f381", "1f382", "1f386", "1f388", "1f389", "1f38b", "1f38f", "1f392", "1f393", "1f3a1", "1f3a3", "1f3a4", "1f3a8", "1f3a9", "1f3ad", "1f3ae", "1f3af", "1f3b2", "1f3b5", "1f3b9", "1f3bb", "1f3c1", "1f3c3", "1f3c5", "1f3c6", "1f3ca", "1f3cb", "1f3d4", "1f3d6", "1f3d7", "1f3d8", "1f3d9", "1f3db", "1f3dc", "1f3dd", "1f3de", "1f3e0", "1f3e1", "1f3e8", "1f3ea", "1f3eb", "1f3ed", "1f3f0", "1f3f4-200d-2620", "1f3f9", "1f3fa", "1f400", "1f402", "1f403", "1f404", "1f407", "1f409", "1f40a", "1f40b", "1f40c", "1f40d", "1f40e", "1f410", "1f411", "1f412", "1f414", "1f418", "1f419", "1f41a", "1f41b", "1f41c", "1f41d", "1f41e", "1f41f", "1f420", "1f422", "1f426", "1f427", "1f428", "1f42b", "1f42c", "1f42d", "1f42f", "1f430", "1f431", "1f434", "1f436", "1f437", "1f438", "1f43a", "1f43b", "1f43c", "1f43e", "1f440", "1f441", "1f442", "1f443", "1f444", "1f445", "1f44b", "1f44e", "1f44f", "1f451", "1f453", "1f455", "1f456", "1f45c", "1f45e", "1f45f", "1f463", "1f465", "1f466", "1f467", "1f468", "1f468-200d-1f33e", "1f469", "1f473", "1f474", "1f475", "1f476", "1f477", "1f478", "1f47c", "1f47d", "1f482", "1f48d", "1f48e", "1f490", "1f497", "1f4a1", "1f4a7", "1f4a8", "1f4aa", "1f4ac", "1f4ad", "1f4b0", "1f4b3", "1f4b5", "1f4bb", "1f4bc", "1f4c4", "1f4c5", "1f4cb", "1f4cc", "1f4cf", "1f4d6", "1f4da", "1f4db", "1f4dc", "1f4dd", "1f4e6", "1f4ee", "1f4f0", "1f4f1", "1f4f7", "1f4fb", "1f4ff", "1f50a", "1f511", "1f512", "1f513", "1f517", "1f518", "1f51c", "1f51d", "1f51f", "1f524", "1f525", "1f527", "1f531", "1f534", "1f535", "1f54a", "1f558", "1f55b", "1f56f", "1f570", "1f577", "1f578", "1f58a", "1f58b", "1f58d", "1f5a5", "1f5a8", "1f5bc", "1f5d1", "1f5f3", "1f5fa", "1f5fc", "1f602", "1f604", "1f607", "1f60a", "1f60b", "1f60c", "1f60d", "1f622", "1f628", "1f62e", "1f631", "1f633", "1f634", "1f642", "1f64c", "1f64f", "1f680", "1f682", "1f683", "1f686", "1f689", "1f68c", "1f68f", "1f690", "1f697", "1f69c", "1f6a2", "1f6a3", "1f6a7", "1f6a8", "1f6a9", "1f6aa", "1f6b0", "1f6b6", "1f6c2", "1f6cb", "1f6cf", "1f6d2", "1f6df", "1f6e0", "1f6e2", "1f6e3", "1f6f6", "1f7e1", "1f7e2", "1f7e6", "1f7e8", "1f7e9", "1f7ea", "1f915", "1f916", "1f91d", "1f921", "1f92b", "1f932", "1f934", "1f941", "1f944", "1f945", "1f947", "1f948", "1f94a", "1f952", "1f954", "1f955", "1f95a", "1f95b", "1f95c", "1f95d", "1f95f", "1f963", "1f964", "1f967", "1f969", "1f96b", "1f96c", "1f96d", "1f96e", "1f973", "1f976", "1f980", "1f981", "1f984", "1f985", "1f986", "1f987", "1f989", "1f98a", "1f98b", "1f98c", "1f98d", "1f991", "1f992", "1f993", "1f994", "1f995", "1f998", "1f99a", "1f99b", "1f99c", "1f99f", "1f9a2", "1f9aa", "1f9ad", "1f9b5", "1f9b6", "1f9b7", "1f9b8", "1f9c0", "1f9c2", "1f9c3", "1f9c5", "1f9c7", "1f9ca", "1f9cd", "1f9d1", "1f9d1-200d-1f393", "1f9d1-200d-1f3a8", "1f9d1-200d-1f3eb", "1f9d1-200d-2695", "1f9d2", "1f9d3", "1f9d8", "1f9d9", "1f9e0", "1f9e2", "1f9e3", "1f9e5", "1f9e6", "1f9e9", "1f9ed", "1f9f1", "1f9f3", "1f9f5", "1f9f6", "1f9f8", "1f9f9", "1f9fa", "1f9fc", "1f9fd", "1fa79", "1fa7b", "1fa80", "1fa81", "1fa86", "1fa90", "1fa91", "1fa94", "1fa9a", "1fa9c", "1fa9e", "1fa9f", "1faa1", "1faa2", "1faa8", "1faad", "1fab0", "1fab1", "1fab4", "1fab5", "1fab6", "1fab7", "1faba", "1fabc", "1fabd", "1fabf", "1facf", "1fad0", "1fad2", "1fad3", "1fadb", "2195", "231a", "231b", "23f0", "23f1", "23f3", "2600", "2601", "2602", "2614", "2615", "261d", "2693", "2694", "2696", "2699", "26a0", "26a1", "26aa", "26ab", "26bd", "26be", "26c4", "26c5", "26c8", "26cf", "26f0", "26f5", "26fa", "26fd", "2705", "2708", "2709", "270b", "270f", "2728", "2744", "2753", "2764", "2795", "2b06", "2b07", "2b1c", "2b50", "2b55", "31-20e3", "32-20e3", "33-20e3", "34-20e3", "38-20e3"]);

/** Codepoint file name for an emoji, ignoring the variation selector (FE0F). */
export function emojiKey(emoji: string): string {
  return Array.from(emoji)
    .map((c) => c.codePointAt(0)!)
    .filter((cp) => cp !== 0xfe0f)
    .map((cp) => cp.toString(16))
    .join("-");
}

/** URL of the Fluent 3D picture for this emoji, or null if we don't ship one. */
export function fluentEmojiUrl(emoji: string | undefined | null): string | null {
  if (!emoji) return null;
  const key = emojiKey(emoji.trim());
  if (ILLUSTRATED.has(key)) return `${import.meta.env.BASE_URL}pictures/${key}.webp`;
  if (!AVAILABLE.has(key)) return null;
  return `${import.meta.env.BASE_URL}emoji/${key}.webp`;
}
