import { describe, expect, test } from "bun:test";
import { getPublishValidationError } from "./validation";

const validQuestion = {
  id: "7d79836a-47f1-4a44-9ca8-6bb564c86784"
};

describe("publish validation", () => {
  test("requires at least one question", () => {
    expect(getPublishValidationError([])).toContain("at least one");
  });

  test("accepts non-empty question sets", () => {
    expect(getPublishValidationError([validQuestion])).toBeNull();
  });
});
