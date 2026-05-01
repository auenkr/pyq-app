import { describe, expect, test } from "vitest";
import {
  canPublishDraft,
  findDuplicateQuestionIds,
  isDraftComplete,
  normalizeDraftQuestions,
  type EditableDraftQuestion
} from "./admin-flow";

const completeDraft: EditableDraftQuestion = {
  id: "q1",
  questionSetId: "set-1",
  questionText: "What is 2 + 2?",
  optionA: "1",
  optionB: "2",
  optionC: "4",
  optionD: "5",
  correctOption: "C",
  answerMarked: true,
  order: 0
};

describe("admin flow helpers", () => {
  test("checks whether drafts are publishable", () => {
    expect(isDraftComplete(completeDraft)).toBe(true);
    expect(isDraftComplete({ ...completeDraft, optionD: "" })).toBe(false);
    expect(canPublishDraft("set-1", [completeDraft])).toBe(true);
    expect(canPublishDraft(null, [completeDraft])).toBe(false);
  });

  test("keeps reviewed questions stable during normalization", () => {
    expect(normalizeDraftQuestions([completeDraft])[0]).toEqual(completeDraft);
  });

  test("detects duplicate saved questions by normalized text", () => {
    const duplicateIds = findDuplicateQuestionIds([
      completeDraft,
      { ...completeDraft, id: "q2", questionText: "  What   is 2 + 2? " },
      { ...completeDraft, id: "q3", questionText: "What is 3 + 3?" }
    ]);

    expect(Array.from(duplicateIds)).toEqual(["q2"]);
  });
});
