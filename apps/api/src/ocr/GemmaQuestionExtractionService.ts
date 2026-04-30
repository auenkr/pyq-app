import { readFile } from "node:fs/promises";
import { extname } from "node:path";
import { chat } from "@tanstack/ai";
import { createGeminiChat } from "@tanstack/ai-gemini";
import type { ReviewedQuestion } from "@pyq/shared";
import { config } from "../config";
import { extractedQuestionsSchema, type ExtractedQuestions } from "./extractionSchema";
import type { OcrInput, OcrService } from "./OcrService";

const mimeTypes: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp"
};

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

export class GemmaQuestionExtractionService implements OcrService {
  async extractQuestions(input: OcrInput): Promise<ReviewedQuestion[]> {
    if (!config.googleApiKey) {
      throw new Error("GOOGLE_API_KEY or GEMINI_API_KEY is required for question extraction");
    }

    const imageParts = await Promise.all(input.imagePaths.map(async (path) => ({
      type: "image" as const,
      source: {
        type: "data" as const,
        value: Buffer.from(await readFile(path)).toString("base64"),
        mimeType: mimeTypes[extname(path).toLowerCase()] ?? "image/jpeg"
      }
    })));

    const adapter = createGeminiChat(config.questionExtractionModel as never, config.googleApiKey) as never;
    const result = await chat({
      adapter,
      outputSchema: extractedQuestionsSchema,
      temperature: 0,
      modelOptions: {
        responseMimeType: "application/json"
      } as never,
      systemPrompts: buildQuestionExtractionSystemPrompts(),
      messages: [
        {
          role: "user",
          content: [
            {
              type: "text",
              content: "Extract all MCQ questions from these images in reading order. Include question text and four options for each question."
            },
            ...imageParts
          ]
        }
      ] as never
    }) as ExtractedQuestions;

    return result.questions.map((question, index: number) => ({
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
  }
}
