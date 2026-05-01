import { describe, expect, test } from "bun:test";
import {
  defaultModelNameForProvider,
  resolveApiKeySource,
  resolveModelProvider,
  resolveQuestionExtractionModel
} from "./config";

describe("resolveQuestionExtractionModel", () => {
  test("defaults to groq when provider is unset", () => {
    expect(resolveModelProvider(undefined)).toBe("groq");
  });

  test("uses provider-specific default model names", () => {
    expect(defaultModelNameForProvider("google")).toBe("gemini-flash-lite-latest");
    expect(defaultModelNameForProvider("groq")).toBe("meta-llama/llama-4-scout-17b-16e-instruct");
  });

  test("passes through explicit model names", () => {
    expect(resolveQuestionExtractionModel("google", "gemini-2.5-flash")).toBe("gemini-2.5-flash");
    expect(resolveQuestionExtractionModel("groq", "meta-llama/llama-4-scout-17b-16e-instruct")).toBe("meta-llama/llama-4-scout-17b-16e-instruct");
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

    process.env.GROQ_API_KEY = originalGroq;
    process.env.GOOGLE_API_KEY = originalGoogle;
    process.env.GEMINI_API_KEY = originalGemini;
  });
});
