import { describe, expect, test } from "bun:test";
import { getPublishValidationError } from "./validation";

const validQuestion = {
  questionText: "Question?",
  optionA: "A",
  optionB: "B",
  optionC: "C",
  optionD: "D",
  correctOption: "A",
  answerMarked: true
};

describe("publish validation", () => {
  test("requires at least one question", () => {
    expect(getPublishValidationError([])).toContain("at least one");
  });

  test("requires marked answers", () => {
    expect(getPublishValidationError([{ ...validQuestion, answerMarked: false }])).toContain("marked answer");
  });

  test("accepts complete reviewed questions", () => {
    expect(getPublishValidationError([validQuestion])).toBeNull();
  });
});
