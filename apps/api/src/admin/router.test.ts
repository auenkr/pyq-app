import { describe, expect, test } from "bun:test";
import { createAdminRouter } from "./router";
import type { OcrService } from "../ocr/OcrService";

describe("admin router", () => {
  test("can be constructed with extraction interface", () => {
    const ocr: OcrService = { extractQuestions: async () => [] };
    expect(createAdminRouter(ocr)).toBeDefined();
  });
});
