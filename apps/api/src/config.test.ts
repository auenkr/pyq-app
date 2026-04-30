import { describe, expect, test } from "bun:test";
import { resolveQuestionExtractionModel } from "./config";

describe("resolveQuestionExtractionModel", () => {
  test("defaults to a working Gemma model when unset", () => {
    expect(resolveQuestionExtractionModel(undefined)).toBe("gemma-4-26b-a4b-it");
  });

  test("passes through valid Gemini and Gemma model names", () => {
    expect(resolveQuestionExtractionModel("gemini-flash-latest")).toBe("gemini-flash-latest");
    expect(resolveQuestionExtractionModel("gemma-4-31b-it")).toBe("gemma-4-31b-it");
    expect(resolveQuestionExtractionModel("gemma-4-26b-a4b-it")).toBe("gemma-4-26b-a4b-it");
  });

  test("falls back when an unavailable Gemma alias is configured", () => {
    expect(resolveQuestionExtractionModel("gemma-4-27b-it")).toBe("gemma-4-26b-a4b-it");
  });
});
