import { describe, expect, test } from "bun:test";
import { createAdminRouter } from "./router";
import type { OcrService } from "../ocr/OcrService";
import type { StorageService } from "../storage/StorageService";

describe("admin router", () => {
  test("can be constructed with extraction and storage interfaces", () => {
    const ocr: OcrService = { extractQuestions: async () => [] };
    const storage: StorageService = { saveImage: async () => "uploads/scan.jpg" };
    expect(createAdminRouter(ocr, storage)).toBeDefined();
  });
});
