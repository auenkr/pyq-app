import { describe, expect, test } from "vitest";
import { extractedQuestionsSchema } from "./extractionSchema";
import { buildQuestionExtractionSystemPrompts, parseExtractedQuestionsFromText } from "./GemmaQuestionExtractionService";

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
          correctOption: "C"
        }
      ]
    });

    expect(parsed.questions[0].optionC).toBe("4");
  });

  test("prompts remove numbering and require inferred answers when missing", () => {
    const prompts = buildQuestionExtractionSystemPrompts().join(" ");

    expect(prompts).toContain("Do not include question numbers");
    expect(prompts).toContain("infer the most likely correct option");
    expect(prompts).toContain("Detect the scan language from the images");
  });

  test("parses JSON wrapped in markdown fences", () => {
    const parsed = parseExtractedQuestionsFromText(`
\`\`\`json
{"questions":[{"questionText":"What is 2 + 2?","optionA":"1","optionB":"2","optionC":"4","optionD":"5","correctOption":"C"}]}
\`\`\`
`);

    expect(parsed.questions).toHaveLength(1);
    expect(parsed.questions[0]?.correctOption).toBe("C");
  });
});
