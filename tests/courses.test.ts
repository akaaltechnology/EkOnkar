import { describe, expect, test } from "bun:test";
import { LANGUAGE_PACKS } from "../puzzles";
import { availableLessons, makeExam, makeQuestions, teachCards, lessonWords, letterItems, LessonKind } from "../utils/courses";
import { LanguageCode } from "../types";

const langs = Object.keys(LANGUAGE_PACKS) as LanguageCode[];

describe("courses", () => {
  test("every language has all 5 lessons with at least 6 items", () => {
    langs.forEach((l) => {
      const ls = availableLessons(l);
      expect(ls.length).toBe(5);
      ls.forEach((x) => {
        const n = x.id === "letters" ? letterItems(l).length : lessonWords(l, x.id as Exclude<LessonKind, "letters">).length;
        expect(n).toBeGreaterThanOrEqual(6);
      });
    });
  });

  test("quizzes only ask about what the lesson taught, with 4 different choices from the same lesson", () => {
    for (const l of langs) {
      for (const lesson of availableLessons(l)) {
        const cards = teachCards(l, lesson.id);
        const taught = new Set<string>();
        if (lesson.id === "letters") {
          letterItems(l).forEach((i) => [i.letter, i.word, i.emoji].forEach((x) => taught.add(x)));
        } else {
          lessonWords(l, lesson.id as Exclude<LessonKind, "letters">).forEach((i) => [i.word, i.meaning, i.emoji].forEach((x) => taught.add(x)));
        }
        const qs = makeQuestions(l, lesson.id);
        expect(qs.length).toBe(cards.length);
        for (const q of qs) {
          expect(q.options.length).toBe(4);
          expect(new Set(q.options).size).toBe(4);
          expect(q.options).toContain(q.answer);
          q.options.forEach((o) => {
            if (!taught.has(o)) throw new Error(`${l}/${lesson.id}: option "${o}" was not taught (${q.type})`);
          });
        }
      }
    }
  });

  test("question styles vary within a lesson", () => {
    langs.forEach((l) => {
      const types = new Set(makeQuestions(l, "animals").map((q) => q.type));
      expect(types.size).toBeGreaterThanOrEqual(4);
    });
  });

  test("final test has 20 questions covering every lesson", () => {
    langs.forEach((l) => {
      const exam = makeExam(l);
      expect(exam.length).toBe(20);
      expect(new Set(exam.map((q) => q.kind)).size).toBe(5);
    });
  });
});
