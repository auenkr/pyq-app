import { beforeEach, describe, expect, test } from "bun:test";
import { clearStoredPracticeResult, getStoredPracticeResult, gradeAnswer, nextQuestionIndex, savePracticeResult } from "./practice";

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
      answers: {
        q1: { selectedOption: "A", correct: true, skipped: false }
      }
    });

    expect((await getStoredPracticeResult("set-1"))?.examName).toBe("SSC");
    await clearStoredPracticeResult("set-1");
    expect(await getStoredPracticeResult("set-1")).toBeNull();
  });
});
