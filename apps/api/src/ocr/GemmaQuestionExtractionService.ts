import { chat } from "@tanstack/ai";
import { createGeminiChat } from "@tanstack/ai-gemini";
import { createGroqText } from "@tanstack/ai-groq";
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
    "If the answer key or explanation is not visible, infer the most likely correct option from the question and provide a short explanation. Generate answer explanation in same language as question.",
    "Detect the scan language from the images and preserve that original language and wording after stripping numbering and obvious scan/layout artifacts."
  ];
}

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

export class GemmaQuestionExtractionService implements OcrService {
  async extractQuestions(input: OcrInput): Promise<ReviewedQuestion[]> {
    const startedAt = nowMs();
    const promptText = "Extract all MCQ questions from these images in reading order. Include question text and four options for each question.";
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
          { type: "text" as const, content: promptText },
          ...input.images.map((image) => ({
            type: "image" as const,
            source: {
              type: "data" as const,
              value: image.base64,
              mimeType: image.contentType
            }
          }))
        ]
      }
    ];

    const extracted = (config.questionExtractionProvider === "groq"
      ? await chat({
        adapter: this.createGroqAdapter(),
        systemPrompts: buildQuestionExtractionSystemPrompts(),
        messages: messages as never,
        outputSchema: extractedQuestionsSchema,
        temperature: 0
      })
      : await chat({
        adapter: this.createGoogleAdapter(),
        systemPrompts: buildQuestionExtractionSystemPrompts(),
        messages: messages as never,
        outputSchema: extractedQuestionsSchema,
        temperature: 0
      })) as ExtractedQuestions;

    const mappedStartedAt = nowMs();
    const questions = extracted.questions.map((question, index) => ({
      questionSetId: input.questionSetId,
      questionText: question.questionText,
      optionA: question.optionA,
      optionB: question.optionB,
      optionC: question.optionC,
      optionD: question.optionD,
      correctOption: question.correctOption,
      explanation: question.explanation,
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

  private createGroqAdapter() {
    if (!config.groqApiKey) {
      throw new Error("GROQ_API_KEY is required when MODEL_PROVIDER=groq");
    }

    return createGroqText(config.questionExtractionModel as never, config.groqApiKey);
  }

  private createGoogleAdapter() {
    if (!config.googleApiKey) {
      throw new Error("GOOGLE_API_KEY or GEMINI_API_KEY is required when MODEL_PROVIDER=google");
    }

    return createGeminiChat(config.questionExtractionModel as never, config.googleApiKey);
  }
}
