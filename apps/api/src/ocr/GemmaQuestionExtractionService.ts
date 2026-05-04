import { chat } from "@tanstack/ai";
import { createGeminiChat } from "@tanstack/ai-gemini";
import { createGroqText } from "@tanstack/ai-groq";
import { GoogleGenAI } from "@google/genai";
import type { ReviewedQuestion } from "@pyq/shared";
import { config } from "../config";
import { extractedQuestionsSchema, type ExtractedQuestions } from "./extractionSchema";
import type { OcrInput, OcrService } from "./OcrService";

export function buildQuestionExtractionSystemPrompts() {
  return [
    "Extract MCQ questions from scanned exam paper images.",
    "Return only structured data matching the schema.",
    "Each question must have exactly four options: A, B, C, D.",
    "Do not include question numbers, serial numbers, prefixes, or labels copied from the paper in questionText.",
    "Remove leading numbering such as 1., 01., (1), Q1, Q.1, or similar layout markers from questionText.",
    "If the answer key is not visible, infer the most likely correct option from the question.",
    "Detect the scan language from the images and preserve that original language and wording after stripping numbering and obvious scan/layout artifacts."
  ];
}

const QUESTION_EXTRACTION_PROMPT = "Extract all MCQ questions from these images in reading order. Include question text and four options for each question.";
const GOOGLE_FALLBACK_JSON_INSTRUCTION = [
  ...buildQuestionExtractionSystemPrompts(),
  QUESTION_EXTRACTION_PROMPT,
  "Return JSON only.",
  "Use this exact shape:",
  "{\"questions\":[{\"questionText\":\"...\",\"optionA\":\"...\",\"optionB\":\"...\",\"optionC\":\"...\",\"optionD\":\"...\",\"correctOption\":\"A\"}]}",
  "If no MCQ questions are visible, return {\"questions\":[]}."
].join("\n");

function nowMs() {
  return performance.now();
}

function durationMs(startedAt: number) {
  return Math.round(nowMs() - startedAt);
}

function bytesFromBase64(value: string) {
  const padding = value.endsWith("==") ? 2 : value.endsWith("=") ? 1 : 0;
  return Math.max(0, Math.floor((value.length * 3) / 4) - padding);
}

function buildImageMessages(images: OcrInput["images"]) {
  return images.map((image) => ({
    type: "image" as const,
    source: {
      type: "data" as const,
      value: image.base64,
      mimeType: image.contentType
    }
  }));
}

function extractJsonObjectFromText(rawText: string) {
  const trimmed = rawText.trim();

  if (trimmed.startsWith("```")) {
    const withoutFence = trimmed.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/, "");
    return withoutFence.trim();
  }

  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");

  if (firstBrace >= 0 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }

  return trimmed;
}

export function parseExtractedQuestionsFromText(rawText: string): ExtractedQuestions {
  const jsonText = extractJsonObjectFromText(rawText);
  return extractedQuestionsSchema.parse(JSON.parse(jsonText));
}

export class GemmaQuestionExtractionService implements OcrService {
  async extractQuestions(input: OcrInput): Promise<ReviewedQuestion[]> {
    const startedAt = nowMs();
    const imagesSummary = input.images.map((image, index) => ({
      index,
      contentType: image.contentType,
      base64Chars: image.base64.length,
      approxBytes: bytesFromBase64(image.base64)
    }));
    const totalImageBytes = imagesSummary.reduce((sum, image) => sum + image.approxBytes, 0);

    console.info("[ocr.extract] request", {
      provider: config.questionExtractionProvider,
      questionSetId: input.questionSetId,
      model: config.questionExtractionModel,
      imageCount: input.images.length,
      totalImageBytes,
      images: imagesSummary
    });

    const messages = [
      {
        role: "user" as const,
        content: [
          { type: "text" as const, content: QUESTION_EXTRACTION_PROMPT },
          ...buildImageMessages(input.images)
        ]
      }
    ];

    const extracted = config.questionExtractionProvider === "groq"
      ? await this.extractWithGroq(messages)
      : await this.extractWithGoogle(messages, input);

    const mappedStartedAt = nowMs();
    const questions = extracted.questions.map((question, index) => ({
      questionSetId: input.questionSetId,
      questionText: question.questionText,
      optionA: question.optionA,
      optionB: question.optionB,
      optionC: question.optionC,
      optionD: question.optionD,
      correctOption: question.correctOption,
      order: index
    }));

    console.info("[ocr.extract] response", {
      provider: config.questionExtractionProvider,
      questionSetId: input.questionSetId,
      model: config.questionExtractionModel,
      questionCount: questions.length,
      mapDurationMs: durationMs(mappedStartedAt),
      totalDurationMs: durationMs(startedAt)
    });

    return questions;
  }

  private async extractWithGroq(messages: Array<{ role: "user"; content: Array<{ type: "text"; content: string } | ReturnType<typeof buildImageMessages>[number]> }>) {
    return await chat({
      adapter: this.createGroqAdapter(),
      systemPrompts: buildQuestionExtractionSystemPrompts(),
      messages: messages as never,
      outputSchema: extractedQuestionsSchema,
      temperature: 0
    }) as ExtractedQuestions;
  }

  private async extractWithGoogle(messages: Array<{ role: "user"; content: Array<{ type: "text"; content: string } | ReturnType<typeof buildImageMessages>[number]> }>, input: OcrInput) {
    let primaryError: Error | null = null;

    try {
      const structured = await chat({
        adapter: this.createGoogleAdapter(),
        systemPrompts: buildQuestionExtractionSystemPrompts(),
        messages: messages as never,
        outputSchema: extractedQuestionsSchema,
        temperature: 0
      }) as ExtractedQuestions;

      if (structured.questions.length > 0) {
        return structured;
      }

      console.warn("[ocr.extract] google structured output returned no questions; retrying with raw JSON fallback", {
        questionSetId: input.questionSetId,
        model: config.questionExtractionModel,
        imageCount: input.images.length
      });
    } catch (error) {
      primaryError = error instanceof Error ? error : new Error("Google structured extraction failed");
      console.warn("[ocr.extract] google structured output failed; retrying with raw JSON fallback", {
        questionSetId: input.questionSetId,
        model: config.questionExtractionModel,
        imageCount: input.images.length,
        error: primaryError.message
      });
    }

    try {
      const rawText = await this.extractWithGoogleJsonFallback(input);
      const fallback = parseExtractedQuestionsFromText(rawText);

      console.info("[ocr.extract] google fallback response", {
        questionSetId: input.questionSetId,
        model: config.questionExtractionModel,
        questionCount: fallback.questions.length,
        rawChars: rawText.length,
        preview: rawText.slice(0, 240)
      });

      return fallback;
    } catch (fallbackError) {
      if (primaryError) {
        throw new Error(`${primaryError.message}; fallback failed: ${fallbackError instanceof Error ? fallbackError.message : "unknown error"}`);
      }

      throw fallbackError;
    }
  }

  private async extractWithGoogleJsonFallback(input: OcrInput) {
    const client = new GoogleGenAI({ apiKey: config.googleApiKey });
    const response = await client.models.generateContent({
      model: config.questionExtractionModel,
      contents: [{
        role: "user",
        parts: [
          { text: GOOGLE_FALLBACK_JSON_INSTRUCTION },
          ...input.images.map((image) => ({
            inlineData: {
              data: image.base64,
              mimeType: image.contentType
            }
          }))
        ]
      }],
      config: {
        temperature: 0,
        responseMimeType: "text/plain"
      }
    });

    if (typeof response.text === "string" && response.text.trim().length > 0) {
      return response.text;
    }

    let text = "";

    if (response.candidates?.[0]?.content?.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.text) {
          text += part.text;
        }
      }
    }

    if (!text.trim()) {
      throw new Error("Google fallback returned an empty response");
    }

    return text;
  }

  private createGroqAdapter() {
    if (!config.groqApiKey) {
      throw new Error("GROQ_API_KEY is required when MODEL_PROVIDER=groq");
    }

    return createGroqText(config.questionExtractionModel as never, config.groqApiKey);
  }

  private createGoogleAdapter() {
    if (!config.googleApiKey) {
      throw new Error("GOOGLE_API_KEY is required when MODEL_PROVIDER=google");
    }

    return createGeminiChat(config.questionExtractionModel as never, config.googleApiKey);
  }
}
