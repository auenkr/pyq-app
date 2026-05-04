import { and, count, eq } from "drizzle-orm";
import { questions, questionSets } from "@pyq/db";
import type { ReviewedQuestion } from "@pyq/shared";
import { TRPCError } from "@trpc/server";
import { extractQuestionsInBatches } from "../ocr/extractQuestionsInBatches";
import type { OcrService } from "../ocr/OcrService";

export type ExtractionImageInput = {
  contentType: string;
  base64: string;
};

export async function ensureDraftQuestionSetExists(ctx: { db: any }, questionSetId: string) {
  const [draft] = await ctx.db.select({ id: questionSets.id })
    .from(questionSets)
    .where(and(eq(questionSets.id, questionSetId), eq(questionSets.status, "draft")))
    .limit(1);

  if (!draft) {
    throw new TRPCError({ code: "NOT_FOUND", message: "Draft question paper not found" });
  }
}

async function insertExtractedQuestions(
  ctx: { db: any },
  extracted: ReviewedQuestion[],
  nextOrder: number
) {
  if (extracted.length === 0) {
    return [];
  }

  return ctx.db.insert(questions).values(extracted.map((question, index) => ({
    questionSetId: question.questionSetId,
    questionText: question.questionText,
    optionA: question.optionA,
    optionB: question.optionB,
    optionC: question.optionC,
    optionD: question.optionD,
    correctOption: question.correctOption,
    answerMarked: true,
    order: nextOrder + index
  }))).returning();
}

async function getExistingQuestionCount(ctx: { db: any }, questionSetId: string) {
  const [existingQuestionCount] = await ctx.db.select({ value: count(questions.id) })
    .from(questions)
    .where(eq(questions.questionSetId, questionSetId));

  return Number(existingQuestionCount?.value ?? 0);
}

export async function extractAndInsertQuestions(
  ctx: { db: any },
  ocrService: OcrService,
  questionSetId: string,
  images: ExtractionImageInput[]
) {
  await ensureDraftQuestionSetExists(ctx, questionSetId);

  const extracted = await extractQuestionsInBatches(ocrService, {
    questionSetId,
    images
  });

  const orderOffset = await getExistingQuestionCount(ctx, questionSetId);
  return insertExtractedQuestions(ctx, extracted, orderOffset);
}
