import { describe, expect, test } from "bun:test";
import { practiceRouter } from "./router";

describe("practice router", () => {
  test("exposes practice procedures", () => {
    expect(practiceRouter._def.procedures.listExams).toBeDefined();
    expect(practiceRouter._def.procedures.getPracticeQuestions).toBeDefined();
  });
});
