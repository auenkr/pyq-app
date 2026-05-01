import { describe, expect, test } from "vitest";
import { practiceRouter } from "./router";

describe("practice router", () => {
  test("exposes practice procedures", () => {
    expect(practiceRouter._def.procedures.listPapers).toBeDefined();
    expect(practiceRouter._def.procedures.listExams).toBeDefined();
    expect(practiceRouter._def.procedures.getPracticeQuestions).toBeDefined();
    expect(practiceRouter._def.procedures.reportQuestion).toBeDefined();
  });
});
