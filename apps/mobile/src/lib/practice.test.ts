import { describe, expect, test } from "bun:test";
import { gradeAnswer, nextQuestionIndex } from "./practice";

describe("practice logic", () => {
  test("grades selected options", () => {
    expect(gradeAnswer({ id: "q1", correctOption: "C" }, "C").correct).toBe(true);
    expect(gradeAnswer({ id: "q1", correctOption: "C" }, "A").correct).toBe(false);
  });

  test("keeps previous/next navigation inside bounds", () => {
    expect(nextQuestionIndex(0, -1, 3)).toBe(0);
    expect(nextQuestionIndex(1, 1, 3)).toBe(2);
    expect(nextQuestionIndex(2, 1, 3)).toBe(2);
  });
});
