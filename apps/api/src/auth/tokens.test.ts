import { describe, expect, test } from "bun:test";
import { createRandomToken, hashToken } from "./tokens";

describe("auth tokens", () => {
  test("creates unique opaque tokens", () => {
    expect(createRandomToken()).not.toBe(createRandomToken());
  });

  test("hashes tokens deterministically", async () => {
    expect(await hashToken("abc")).toBe(await hashToken("abc"));
    expect(await hashToken("abc")).not.toBe(await hashToken("def"));
  });
});
