import { describe, expect, test } from "vitest";
import type { OcrService } from "./OcrService";
import { extractQuestionsInBatches } from "./extractQuestionsInBatches";

describe("extractQuestionsInBatches", () => {
  test("splits image extraction into deterministic batches and preserves order", async () => {
    const batches: number[] = [];
    const ocrService: OcrService = {
      async extractQuestions(input) {
        batches.push(input.images.length);

        return input.images.map((image, index) => ({
          questionSetId: input.questionSetId,
          questionText: image.base64,
          optionA: `A-${index}`,
          optionB: `B-${index}`,
          optionC: `C-${index}`,
          optionD: `D-${index}`,
          correctOption: "A",
          order: index
        }));
      }
    };

    const questions = await extractQuestionsInBatches(ocrService, {
      questionSetId: "11111111-1111-1111-1111-111111111111",
      images: Array.from({ length: 12 }, (_, index) => ({
        contentType: "image/png",
        base64: `page-${index + 1}`
      }))
    });

    expect(batches).toEqual([5, 5, 2]);
    expect(questions.map((question) => question.questionText)).toEqual([
      "page-1",
      "page-2",
      "page-3",
      "page-4",
      "page-5",
      "page-6",
      "page-7",
      "page-8",
      "page-9",
      "page-10",
      "page-11",
      "page-12"
    ]);
    expect(questions.map((question) => question.order)).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  });
});
