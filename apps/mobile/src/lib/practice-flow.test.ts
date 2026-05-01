import { describe, expect, test } from "bun:test";
import { createPracticeResultMetrics, createPracticeResultRoute, createPracticeTestRoute, filterExams, summarizePracticeAnswers } from "./practice-flow";

describe("practice flow helpers", () => {
  test("filters exams by search term", () => {
    expect(filterExams([
      { id: "1", name: "SSC" },
      { id: "2", name: "Bank PO" }
    ], "ssc")).toEqual([{ id: "1", name: "SSC" }]);
  });

  test("creates practice routes", () => {
    expect(createPracticeTestRoute("set-1", "SSC", 2024, "A")).toEqual({
      pathname: "/practice/test",
      params: { questionSetId: "set-1", examName: "SSC", year: "2024", setCode: "A" }
    });
    expect(createPracticeResultRoute("set-1", "SSC", 2024, "A")).toEqual({
      pathname: "/practice/result",
      params: { questionSetId: "set-1", examName: "SSC", year: "2024", setCode: "A" }
    });
  });

  test("summarizes answer counts and score metrics", () => {
    const answers = {
      q1: { selectedOption: "A" as const, correct: true, skipped: false },
      q2: { selectedOption: "B" as const, correct: false, skipped: false },
      q3: { correct: false, skipped: true }
    };

    expect(summarizePracticeAnswers(answers)).toEqual({
      answeredCount: 2,
      skippedCount: 1,
      correctCount: 1
    });

    expect(createPracticeResultMetrics({
      questionSetId: "set-1",
      examName: "SSC",
      year: 2024,
      setCode: "A",
      completedAt: new Date().toISOString(),
      totalQuestions: 4,
      correctCount: 1,
      answeredCount: 2,
      skippedCount: 1,
      completed: true,
      answers
    }, 4)).toEqual({
      accuracy: 50,
      answeredCount: 2,
      skippedCount: 1,
      correctCount: 1,
      wrongCount: 1,
      unansweredCount: 1,
      completion: 75
    });
  });
});
