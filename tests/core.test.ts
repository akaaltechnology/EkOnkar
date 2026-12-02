import { describe, expect, test } from "bun:test";
import { recordPlay, viewStreak, EMPTY_STREAK } from "../utils/streak";
import { addReviewItem, gradeReviewItem, getDueItems } from "../utils/review";
import { splitGraphemes, normalizeWord } from "../utils/gurmukhi";
import { buildDailyShareText } from "../utils/shareResult";

describe("streak", () => {
  test("consecutive days grow, 7th day earns a freeze", () => {
    let s = { ...EMPTY_STREAK };
    for (let d = 1; d <= 7; d++) s = recordPlay(s, `2026-12-0${d}`).state;
    expect(s.current).toBe(7);
    expect(s.freezes).toBe(1);
  });
  test("missed day uses a freeze, keeps streak", () => {
    const s = { ...EMPTY_STREAK, current: 7, longest: 7, lastPlayDay: "2026-12-07", freezes: 1 };
    const u = recordPlay(s, "2026-12-09");
    expect(u.freezesUsed).toBe(1);
    expect(u.state.current).toBe(8);
    expect(u.state.freezes).toBe(0);
  });
  test("too many missed days resets", () => {
    const s = { ...EMPTY_STREAK, current: 5, longest: 5, lastPlayDay: "2026-12-01", freezes: 1 };
    const u = recordPlay(s, "2026-12-05");
    expect(u.reset).toBe(true);
    expect(u.state.current).toBe(1);
    expect(u.state.longest).toBe(5);
  });
  test("same day is a no-op; view shows at-risk", () => {
    const s = recordPlay(EMPTY_STREAK, "2026-12-01").state;
    expect(recordPlay(s, "2026-12-01").changed).toBe(false);
    expect(viewStreak(s, "2026-12-02").atRisk).toBe(true);
    expect(viewStreak(s, "2026-12-04").current).toBe(0);
  });
});

describe("review", () => {
  const entry = { language: "pa" as const, word: "ਕਮਲ", translit: "kamal", meaningEn: "lotus" };
  test("solved word due tomorrow, hinted word due today", () => {
    expect(addReviewItem([], entry, false, "2026-12-01")[0].dueDay).toBe("2026-12-02");
    expect(addReviewItem([], entry, true, "2026-12-01")[0].dueDay).toBe("2026-12-01");
  });
  test("grading moves boxes and intervals", () => {
    const [item] = addReviewItem([], entry, false, "2026-12-01");
    const ok = gradeReviewItem(item, true, "2026-12-02");
    expect(ok.box).toBe(2);
    expect(ok.dueDay).toBe("2026-12-05");
    const bad = gradeReviewItem(ok, false, "2026-12-05");
    expect(bad.box).toBe(0);
    expect(getDueItems([bad], "pa", "2026-12-05").length).toBe(1);
  });
});

describe("gurmukhi", () => {
  test("keeps subjoined conjuncts on one tile", () => {
    expect(splitGraphemes("ਪ੍ਰੀਤ", "pa")).toEqual(["ਪ੍ਰੀ", "ਤ"]);
    expect(splitGraphemes("ਸ੍ਵਰ", "pa")).toEqual(["ਸ੍ਵ", "ਰ"]);
    expect(splitGraphemes("ਕੰਮ", "pa")).toEqual(["ਕੰ", "ਮ"]);
  });
  test("precomposed and decomposed nukta letters match", () => {
    expect(normalizeWord("ਸ਼ੇਰ", "pa")).toBe(normalizeWord("ਸ਼ੇਰ", "pa"));
    expect(normalizeWord("ਕਮਲ‍", "pa")).toBe("ਕਮਲ");
  });
});

test("share text has no spoilers", () => {
  const text = buildDailyShareText({
    progress: {
      dateKey: "2026-12-01", language: "pa", puzzleId: "p1",
      foundWords: ["ਕਮਲ", "ਘਰ"], foundBonusWords: [], revealedCells: [], revealedClueWords: ["ਘਰ"],
      score: 120, hintsUsed: 1, startedAtMs: 0, elapsedSeconds: 75, completed: true,
    },
    puzzle: { id: "p1", letters: [], difficulty: 1, themeLocal: "", themeEn: "",
      words: [{ word: "ਕਮਲ" }, { word: "ਘਰ" }, { word: "ਰਸ" }] as never },
    languageNative: "ਪੰਜਾਬੀ", streakDays: 4, url: "https://ekonkar.app",
  });
  expect(text).toContain("🟩🟨⬜");
  expect(text).not.toContain("ਕਮਲ");
  expect(text).toContain("🔥 4-day streak");
});
