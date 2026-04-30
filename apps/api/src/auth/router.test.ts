import { describe, expect, test } from "bun:test";
import { createAuthRouter } from "./router";

describe("auth router", () => {
  test("can be constructed", () => {
    expect(createAuthRouter()).toBeDefined();
  });
});
