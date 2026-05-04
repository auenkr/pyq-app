import { describe, expect, test } from "vitest";
import { createAdminRouter } from "./router";
import type { OcrService } from "../ocr/OcrService";

describe("admin router", () => {
  test("can be constructed with extraction interface", () => {
    const ocr: OcrService = { extractQuestions: async () => [] };
    expect(createAdminRouter(ocr)).toBeDefined();
  });

  test("exposes only the supported v0.1 procedures", () => {
    const ocr: OcrService = { extractQuestions: async () => [] };
    const procedures = createAdminRouter(ocr)._def.procedures as Record<string, unknown>;

    expect(procedures["createDraftQuestionSet"]).toBeDefined();
    expect(procedures["saveDraftQuestionSet"]).toBeDefined();
    expect(procedures["publishQuestionSet"]).toBeDefined();
    expect(procedures["movePublishedQuestionSetToDraft"]).toBeDefined();
    expect(procedures["extractQuestionsFromImages"]).toBeDefined();
    expect(procedures["extractQuestionsFromPdf"]).toBeDefined();
    expect(procedures["createExam"]).toBeUndefined();
    expect(procedures["createQuestionSet"]).toBeUndefined();
    expect(procedures["updateQuestionSetMetadata"]).toBeUndefined();
    expect(procedures["updateReviewedQuestion"]).toBeUndefined();
  });
});
