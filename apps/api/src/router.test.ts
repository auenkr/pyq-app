import { describe, expect, test } from "vitest";
import { appRouter } from "./router";

describe("app router", () => {
  test("mounts auth, admin, and practice routers", () => {
    const procedures = appRouter._def.procedures as Record<string, unknown>;
    expect(procedures["auth.me"]).toBeDefined();
    expect(procedures["admin.createDraftQuestionSet"]).toBeDefined();
    expect(procedures["admin.saveDraftQuestionSet"]).toBeDefined();
    expect(procedures["admin.listDraftQuestionPapers"]).toBeDefined();
    expect(procedures["admin.getDraftQuestionPaper"]).toBeDefined();
    expect(procedures["admin.deleteQuestion"]).toBeDefined();
    expect(procedures["admin.extractQuestionsFromPdf"]).toBeDefined();
    expect(procedures["practice.listExams"]).toBeDefined();
    expect(procedures["admin.createExam"]).toBeUndefined();
    expect(procedures["admin.createQuestionSet"]).toBeUndefined();
    expect(procedures["admin.updateQuestionSetMetadata"]).toBeUndefined();
    expect(procedures["admin.updateReviewedQuestion"]).toBeUndefined();
  });
});
