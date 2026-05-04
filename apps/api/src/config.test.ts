import { describe, expect, test } from "vitest";
import {
  defaultModelNameForProvider,
  resolveApiKeySource,
  resolveModelProvider,
  resolveQuestionExtractionModel
} from "./config";

function restoreEnv(name: "QUESTION_EXTRACTION_MODEL" | "MODEL_NAME" | "GROQ_API_KEY" | "GOOGLE_API_KEY" | "GEMINI_API_KEY", value: string | undefined) {
  if (typeof value === "undefined") {
    delete process.env[name];
    return;
  }

  process.env[name] = value;
}

describe("resolveQuestionExtractionModel", () => {
  test("defaults to groq when provider is unset", () => {
    expect(resolveModelProvider(undefined)).toBe("groq");
  });

  test("uses provider-specific default model names", () => {
    expect(defaultModelNameForProvider("google")).toBe("gemini-2.5-flash-lite");
    expect(defaultModelNameForProvider("groq")).toBe("meta-llama/llama-4-scout-17b-16e-instruct");
  });

  test("passes through explicit model names", () => {
    expect(resolveQuestionExtractionModel("google", "gemini-2.5-flash")).toBe("gemini-2.5-flash");
    expect(resolveQuestionExtractionModel("groq", "meta-llama/llama-4-scout-17b-16e-instruct")).toBe("meta-llama/llama-4-scout-17b-16e-instruct");
  });

  test("falls back to MODEL_NAME when QUESTION_EXTRACTION_MODEL is unset", () => {
    const originalQuestionExtractionModel = process.env.QUESTION_EXTRACTION_MODEL;
    const originalModelName = process.env.MODEL_NAME;

    process.env.QUESTION_EXTRACTION_MODEL = "";
    process.env.MODEL_NAME = "gemini-2.0-flash-lite";
    expect(resolveQuestionExtractionModel("google")).toBe("gemini-2.0-flash-lite");

    restoreEnv("QUESTION_EXTRACTION_MODEL", originalQuestionExtractionModel);
    restoreEnv("MODEL_NAME", originalModelName);
  });

  test("falls back to provider default when model is empty", () => {
    expect(resolveQuestionExtractionModel("groq", "   ")).toBe("meta-llama/llama-4-scout-17b-16e-instruct");
  });
});

describe("resolveApiKeySource", () => {
  test("uses provider-specific key source", () => {
    const originalGroq = process.env.GROQ_API_KEY;
    const originalGoogle = process.env.GOOGLE_API_KEY;
    const originalGemini = process.env.GEMINI_API_KEY;

    process.env.GROQ_API_KEY = "groq-key";
    process.env.GOOGLE_API_KEY = "";
    process.env.GEMINI_API_KEY = "";
    expect(resolveApiKeySource("groq")).toBe("GROQ_API_KEY");

    process.env.GROQ_API_KEY = "";
    process.env.GOOGLE_API_KEY = "google-key";
    expect(resolveApiKeySource("google")).toBe("GOOGLE_API_KEY");

    process.env.GOOGLE_API_KEY = "";
    process.env.GEMINI_API_KEY = "gemini-key";
    expect(resolveApiKeySource("google")).toBe("GEMINI_API_KEY");

    process.env.GOOGLE_API_KEY = "";
    process.env.GEMINI_API_KEY = "";
    expect(resolveApiKeySource("google")).toBe("missing");

    restoreEnv("GROQ_API_KEY", originalGroq);
    restoreEnv("GOOGLE_API_KEY", originalGoogle);
    restoreEnv("GEMINI_API_KEY", originalGemini);
  });
});
