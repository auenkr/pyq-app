import type { ReviewedQuestion } from "@pyq/shared";
import type { OcrInput, OcrService } from "./OcrService";

export const MAX_OCR_IMAGES_PER_BATCH = 5;

export async function extractQuestionsInBatches(
  ocrService: OcrService,
  input: OcrInput,
  batchSize = MAX_OCR_IMAGES_PER_BATCH
): Promise<ReviewedQuestion[]> {
  const questions: ReviewedQuestion[] = [];
  let nextOrder = 0;

  for (let index = 0; index < input.images.length; index += batchSize) {
    const batch = input.images.slice(index, index + batchSize);
    const batchStartedAt = performance.now();
    const extracted = await ocrService.extractQuestions({
      questionSetId: input.questionSetId,
      images: batch
    });
    console.info("[ocr.extractQuestionsInBatches] batch done", {
      questionSetId: input.questionSetId,
      batchIndex: Math.floor(index / batchSize),
      batchImageCount: batch.length,
      extractedQuestionCount: extracted.length,
      durationMs: Math.round(performance.now() - batchStartedAt)
    });

    for (const question of extracted) {
      questions.push({
        ...question,
        order: nextOrder
      });
      nextOrder += 1;
    }
  }

  return questions;
}
