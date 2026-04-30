import { describe, expect, test } from "bun:test";
import { extractedQuestionsSchema } from "./extractionSchema";

describe("Gemma question extraction schema", () => {
  test("validates structured MCQ extraction output", () => {
    const parsed = extractedQuestionsSchema.parse({
      questions: [
        {
          questionText: "What is 2 + 2?",
          optionA: "1",
          optionB: "2",
          optionC: "4",
          optionD: "5",
          correctOption: "C",
          explanation: "Basic addition"
        }
      ]
    });

    expect(parsed.questions[0].optionC).toBe("4");
  });
});
