import { beforeEach, describe, expect, test } from "vitest";
import {
  applyPracticeQuestionLayout,
  clearStoredPracticeResult,
  createPracticeQuestionLayout,
  getStoredPracticeResult,
  gradeAnswer,
  isValidPracticeQuestionLayout,
  nextQuestionIndex,
  savePracticeResult
} from "./practice";

describe("practice logic", () => {
  beforeEach(async () => {
    await clearStoredPracticeResult("set-1");
  });

  test("grades selected options", () => {
    expect(gradeAnswer({ id: "q1", correctOption: "C" }, "C").correct).toBe(true);
    expect(gradeAnswer({ id: "q1", correctOption: "C" }, "A").correct).toBe(false);
  });

  test("keeps previous/next navigation inside bounds", () => {
    expect(nextQuestionIndex(0, -1, 3)).toBe(0);
    expect(nextQuestionIndex(1, 1, 3)).toBe(2);
    expect(nextQuestionIndex(2, 1, 3)).toBe(2);
  });

  test("stores and clears saved practice attempts", async () => {
    const layout = createPracticeQuestionLayout([{ id: "q1" }, { id: "q2" }, { id: "q3" }]);
    await savePracticeResult({
      questionSetId: "set-1",
      examName: "SSC",
      year: 2024,
      setCode: "A",
      completedAt: new Date().toISOString(),
      totalQuestions: 3,
      correctCount: 2,
      answeredCount: 2,
      skippedCount: 1,
      completed: true,
      layout,
      answers: {
        q1: { selectedOption: "A", correct: true, skipped: false }
      }
    });

    expect((await getStoredPracticeResult("set-1"))?.examName).toBe("SSC");
    await clearStoredPracticeResult("set-1");
    expect(await getStoredPracticeResult("set-1")).toBeNull();
  });

  test("creates and applies a stable shuffled question layout", () => {
    const questions = [
      { id: "q1", correctOption: "A" as const },
      { id: "q2", correctOption: "B" as const },
      { id: "q3", correctOption: "C" as const }
    ];

    const layout = createPracticeQuestionLayout(questions);
    expect(isValidPracticeQuestionLayout(layout, questions)).toBe(true);

    const orderedQuestions = applyPracticeQuestionLayout(questions, layout);
    expect(orderedQuestions).toHaveLength(3);
    expect(orderedQuestions.every((question) => question.optionOrder.length === 4)).toBe(true);
  });

  test("keeps grading tied to original option keys after option shuffling", () => {
    const questions = [
      { id: "q1", correctOption: "A" as const }
    ];
    const orderedQuestions = applyPracticeQuestionLayout(questions, {
      questionIds: ["q1"],
      optionOrderByQuestionId: {
        q1: ["D", "B", "C", "A"]
      }
    });

    expect(orderedQuestions[0]?.optionOrder).toEqual(["D", "B", "C", "A"]);
    expect(gradeAnswer(orderedQuestions[0], "A").correct).toBe(true);
    expect(gradeAnswer(orderedQuestions[0], "D").correct).toBe(false);
  });
});
