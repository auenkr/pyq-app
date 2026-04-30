import { describe, expect, test } from "bun:test";
import { appRouter } from "./router";

describe("app router", () => {
  test("mounts auth, admin, and practice routers", () => {
    const procedures = appRouter._def.procedures as Record<string, unknown>;
    expect(procedures["auth.login"]).toBeDefined();
    expect(procedures["admin.createExam"]).toBeDefined();
    expect(procedures["admin.listDraftQuestionPapers"]).toBeDefined();
    expect(procedures["admin.getDraftQuestionPaper"]).toBeDefined();
    expect(procedures["admin.deleteQuestion"]).toBeDefined();
    expect(procedures["practice.listExams"]).toBeDefined();
  });
});
