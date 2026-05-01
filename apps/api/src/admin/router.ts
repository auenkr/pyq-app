import { and, asc, count, eq, inArray, sql } from "drizzle-orm";
import { z } from "zod";
import { exams, questions, questionSets } from "@pyq/db";
import {
  createExamInputSchema,
  createDraftQuestionSetInputSchema,
  createQuestionSetInputSchema,
  reviewedQuestionSchema,
  saveDraftQuestionSetInputSchema,
  updateQuestionSetMetadataInputSchema,
  uploadQuestionImagesInputSchema
} from "@pyq/shared";
import { TRPCError } from "@trpc/server";
import type { OcrService } from "../ocr/OcrService";
import { adminProcedure, router } from "../trpc/trpc";
import { getPublishValidationError } from "./validation";

async function resolveExamId(ctx: { db: { select: any; insert: any } }, examName: string) {
  const [existingExam] = await ctx.db.select().from(exams).where(eq(exams.name, examName)).limit(1);
  if (existingExam) {
    return existingExam.id;
  }

  return (await ctx.db.insert(exams).values({ name: examName }).returning())[0]?.id;
}

function buildCaseSql<T extends string | number | null>(
  targetColumnName: string,
  entries: Array<{ id: string; value: T }>
) {
  const qualifiedTargetColumn = sql.raw(`"questions"."${targetColumnName}"`);
  const qualifiedIdColumn = sql.raw(`"questions"."id"`);

  return sql<T>`case ${sql.join(entries.map((entry) => sql`when ${qualifiedIdColumn} = ${entry.id} then ${entry.value}`), sql` `)} else ${qualifiedTargetColumn} end`;
}

export function createAdminRouter(ocrService: OcrService) {
  return router({
    listDraftQuestionPapers: adminProcedure.query(async ({ ctx }) => {
      return ctx.db.select({
        id: questionSets.id,
        year: questionSets.year,
        setCode: questionSets.setCode,
        status: questionSets.status,
        updatedAt: questionSets.updatedAt,
        examName: exams.name,
        questionCount: count(questions.id)
      })
        .from(questionSets)
        .innerJoin(exams, eq(questionSets.examId, exams.id))
        .leftJoin(questions, eq(questions.questionSetId, questionSets.id))
        .where(eq(questionSets.status, "draft"))
        .groupBy(questionSets.id, exams.name)
        .orderBy(asc(exams.name), asc(questionSets.year), asc(questionSets.setCode));
    }),

    listPublishedQuestionPapers: adminProcedure.query(async ({ ctx }) => {
      return ctx.db.select({
        id: questionSets.id,
        year: questionSets.year,
        setCode: questionSets.setCode,
        status: questionSets.status,
        updatedAt: questionSets.updatedAt,
        examName: exams.name,
        questionCount: count(questions.id)
      })
        .from(questionSets)
        .innerJoin(exams, eq(questionSets.examId, exams.id))
        .leftJoin(questions, eq(questions.questionSetId, questionSets.id))
        .where(eq(questionSets.status, "published"))
        .groupBy(questionSets.id, exams.name)
        .orderBy(asc(exams.name), asc(questionSets.year), asc(questionSets.setCode));
    }),

    getDraftQuestionPaper: adminProcedure.input(z.object({ questionSetId: z.string().uuid() })).query(async ({ ctx, input }) => {
      const [paper] = await ctx.db.select({
        id: questionSets.id,
        year: questionSets.year,
        setCode: questionSets.setCode,
        status: questionSets.status,
        examName: exams.name
      })
        .from(questionSets)
        .innerJoin(exams, eq(questionSets.examId, exams.id))
        .where(and(eq(questionSets.id, input.questionSetId), eq(questionSets.status, "draft")))
        .limit(1);

      if (!paper) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Draft question paper not found" });
      }

      const draftQuestions = await ctx.db.select()
        .from(questions)
        .where(eq(questions.questionSetId, input.questionSetId))
        .orderBy(asc(questions.order));

      return { paper, questions: draftQuestions };
    }),

    getPublishedQuestionPaper: adminProcedure.input(z.object({ questionSetId: z.string().uuid() })).query(async ({ ctx, input }) => {
      const [paper] = await ctx.db.select({
        id: questionSets.id,
        year: questionSets.year,
        setCode: questionSets.setCode,
        status: questionSets.status,
        examName: exams.name
      })
        .from(questionSets)
        .innerJoin(exams, eq(questionSets.examId, exams.id))
        .where(and(eq(questionSets.id, input.questionSetId), eq(questionSets.status, "published")))
        .limit(1);

      if (!paper) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Published question paper not found" });
      }

      const publishedQuestions = await ctx.db.select()
        .from(questions)
        .where(eq(questions.questionSetId, input.questionSetId))
        .orderBy(asc(questions.order));

      return { paper, questions: publishedQuestions };
    }),

    createExam: adminProcedure.input(createExamInputSchema).mutation(async ({ ctx, input }) => {
      const [existing] = await ctx.db.select().from(exams).where(eq(exams.name, input.name)).limit(1);
      if (existing) {
        return existing;
      }

      const [exam] = await ctx.db.insert(exams).values({ name: input.name }).returning();
      return exam;
    }),

    createQuestionSet: adminProcedure.input(createQuestionSetInputSchema).mutation(async ({ ctx, input }) => {
      const [set] = await ctx.db.insert(questionSets).values({
        examId: input.examId,
        year: input.year,
        setCode: input.setCode
      }).returning();
      return set;
    }),

    createDraftQuestionSet: adminProcedure.input(createDraftQuestionSetInputSchema).mutation(async ({ ctx, input }) => {
      const examId = await resolveExamId(ctx, input.examName);

      if (!examId) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Unable to resolve paper name" });
      }

      try {
        const [set] = await ctx.db.insert(questionSets).values({
          examId,
          year: input.year,
          setCode: input.setCode
        }).returning();
        return set;
      } catch (error) {
        if (error instanceof Error && error.message.includes("question_sets_exam_year_set_unique")) {
          throw new TRPCError({
            code: "CONFLICT",
            message: "A paper with the same name, year, and set already exists"
          });
        }
        throw error;
      }
    }),

    updateQuestionSetMetadata: adminProcedure.input(updateQuestionSetMetadataInputSchema).mutation(async ({ ctx, input }) => {
      const [draft] = await ctx.db.select().from(questionSets)
        .where(and(eq(questionSets.id, input.questionSetId), eq(questionSets.status, "draft")))
        .limit(1);

      if (!draft) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Draft question paper not found" });
      }

      const examId = await resolveExamId(ctx, input.examName);

      if (!examId) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Unable to resolve paper name" });
      }

      try {
        const [updated] = await ctx.db.update(questionSets).set({
          examId,
          year: input.year,
          setCode: input.setCode,
          updatedAt: new Date()
        }).where(eq(questionSets.id, input.questionSetId)).returning();
        return updated;
      } catch (error) {
        if (error instanceof Error && error.message.includes("question_sets_exam_year_set_unique")) {
          throw new TRPCError({
            code: "CONFLICT",
            message: "A paper with the same name, year, and set already exists"
          });
        }
        throw error;
      }
    }),

    saveDraftQuestionSet: adminProcedure.input(saveDraftQuestionSetInputSchema).mutation(async ({ ctx, input }) => {
      const [draft] = await ctx.db.select().from(questionSets)
        .where(and(eq(questionSets.id, input.questionSetId), eq(questionSets.status, "draft")))
        .limit(1);

      if (!draft) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Draft question paper not found" });
      }

      const examId = await resolveExamId(ctx, input.examName);
      if (!examId) {
        throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Unable to resolve paper name" });
      }

      if (input.questions.some((question) => question.questionSetId !== input.questionSetId)) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Question does not belong to this paper" });
      }

      const newQuestions = input.questions.filter((question) => !question.id);
      const existingQuestions = input.questions.filter((question): question is typeof input.questions[number] & { id: string } => typeof question.id === "string");

      try {
        await ctx.db.transaction(async (tx) => {
          await tx.update(questionSets).set({
            examId,
            year: input.year,
            setCode: input.setCode,
            updatedAt: new Date()
          }).where(eq(questionSets.id, input.questionSetId));

          if (newQuestions.length) {
            await tx.insert(questions).values(newQuestions.map((question) => ({
              questionSetId: question.questionSetId,
              questionText: question.questionText,
              optionA: question.optionA,
              optionB: question.optionB,
              optionC: question.optionC,
              optionD: question.optionD,
              correctOption: question.correctOption,
              explanation: question.explanation,
              order: question.order,
              answerMarked: true
            })));
          }

          if (existingQuestions.length) {
            const existingIds = existingQuestions.map((question) => question.id);
            const matchingQuestions = await tx.select({ id: questions.id })
              .from(questions)
              .where(and(
                eq(questions.questionSetId, input.questionSetId),
                inArray(questions.id, existingIds)
              ));

            if (matchingQuestions.length !== existingIds.length) {
              throw new TRPCError({ code: "BAD_REQUEST", message: "Question does not belong to this paper" });
            }

            const updatedAt = new Date();
            await tx.update(questions).set({
              questionText: buildCaseSql("question_text", existingQuestions.map((question) => ({
                id: question.id,
                value: question.questionText
              }))),
              optionA: buildCaseSql("option_a", existingQuestions.map((question) => ({
                id: question.id,
                value: question.optionA
              }))),
              optionB: buildCaseSql("option_b", existingQuestions.map((question) => ({
                id: question.id,
                value: question.optionB
              }))),
              optionC: buildCaseSql("option_c", existingQuestions.map((question) => ({
                id: question.id,
                value: question.optionC
              }))),
              optionD: buildCaseSql("option_d", existingQuestions.map((question) => ({
                id: question.id,
                value: question.optionD
              }))),
              correctOption: buildCaseSql("correct_option", existingQuestions.map((question) => ({
                id: question.id,
                value: question.correctOption
              }))),
              answerMarked: true,
              explanation: buildCaseSql("explanation", existingQuestions.map((question) => ({
                id: question.id,
                value: question.explanation ?? null
              }))),
              order: buildCaseSql("order", existingQuestions.map((question) => ({
                id: question.id,
                value: question.order
              }))),
              updatedAt
            }).where(and(
              eq(questions.questionSetId, input.questionSetId),
              inArray(questions.id, existingIds)
            ));
          }
        });
      } catch (error) {
        if (error instanceof Error && error.message.includes("question_sets_exam_year_set_unique")) {
          throw new TRPCError({
            code: "CONFLICT",
            message: "A paper with the same name, year, and set already exists"
          });
        }
        throw error;
      }

      const savedQuestions = await ctx.db.select()
        .from(questions)
        .where(eq(questions.questionSetId, input.questionSetId))
        .orderBy(asc(questions.order));

      return { questions: savedQuestions };
    }),

    extractQuestionsFromImages: adminProcedure.input(uploadQuestionImagesInputSchema).mutation(async ({ ctx, input }) => {
      const startedAt = performance.now();
      console.info("[ocr.extractQuestionsFromImages] start", {
        questionSetId: input.questionSetId,
        imageCount: input.images.length
      });

      const extractStartedAt = performance.now();
      const extracted = await ocrService.extractQuestions({
        questionSetId: input.questionSetId,
        images: input.images.map((image) => ({
          contentType: image.contentType,
          base64: image.base64
        }))
      });
      const extractDurationMs = Math.round(performance.now() - extractStartedAt);

      const insertStartedAt = performance.now();
      const inserted = extracted.length
        ? await ctx.db.insert(questions).values(extracted.map((question) => ({
          questionSetId: question.questionSetId,
          questionText: question.questionText,
          optionA: question.optionA,
          optionB: question.optionB,
          optionC: question.optionC,
          optionD: question.optionD,
          correctOption: question.correctOption,
          answerMarked: true,
          explanation: question.explanation,
          order: question.order
        }))).returning()
        : [];
      const insertDurationMs = Math.round(performance.now() - insertStartedAt);

      console.info("[ocr.extractQuestionsFromImages] done", {
        questionSetId: input.questionSetId,
        extractedQuestionCount: extracted.length,
        insertedQuestionCount: inserted.length,
        extractDurationMs,
        insertDurationMs,
        totalDurationMs: Math.round(performance.now() - startedAt)
      });

      return { questions: inserted };
    }),

    updateReviewedQuestion: adminProcedure.input(reviewedQuestionSchema).mutation(async ({ ctx, input }) => {
      if (!input.id) {
        const [created] = await ctx.db.insert(questions).values({ ...input, answerMarked: true }).returning();
        return created;
      }

      const [updated] = await ctx.db.update(questions).set({
        questionText: input.questionText,
        optionA: input.optionA,
        optionB: input.optionB,
        optionC: input.optionC,
        optionD: input.optionD,
        correctOption: input.correctOption,
        answerMarked: true,
        explanation: input.explanation,
        order: input.order,
        updatedAt: new Date()
      }).where(eq(questions.id, input.id)).returning();
      return updated;
    }),

    deleteQuestion: adminProcedure.input(z.object({ questionId: z.string().uuid() })).mutation(async ({ ctx, input }) => {
      const [deleted] = await ctx.db.delete(questions).where(eq(questions.id, input.questionId)).returning();
      if (!deleted) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Question not found" });
      }
      return { deleted: true };
    }),

    deleteDraftQuestionSet: adminProcedure.input(z.object({ questionSetId: z.string().uuid() })).mutation(async ({ ctx, input }) => {
      const [deleted] = await ctx.db.delete(questionSets)
        .where(and(eq(questionSets.id, input.questionSetId), eq(questionSets.status, "draft")))
        .returning();

      if (!deleted) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Draft question paper not found" });
      }

      return { deleted: true };
    }),

    publishQuestionSet: adminProcedure.input(z.object({ questionSetId: z.string().uuid() })).mutation(async ({ ctx, input }) => {
      const draftQuestions = await ctx.db.select()
        .from(questions)
        .where(eq(questions.questionSetId, input.questionSetId))
        .orderBy(asc(questions.order));

      const validationError = getPublishValidationError(draftQuestions);
      if (validationError) {
        throw new TRPCError({ code: "BAD_REQUEST", message: validationError });
      }

      const [published] = await ctx.db.update(questionSets).set({
        status: "published",
        updatedAt: new Date()
      }).where(eq(questionSets.id, input.questionSetId)).returning();
      return published;
    }),

    movePublishedQuestionSetToDraft: adminProcedure.input(z.object({ questionSetId: z.string().uuid() })).mutation(async ({ ctx, input }) => {
      const [draft] = await ctx.db.update(questionSets).set({
        status: "draft",
        updatedAt: new Date()
      }).where(and(eq(questionSets.id, input.questionSetId), eq(questionSets.status, "published"))).returning();

      if (!draft) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Published question paper not found" });
      }

      return draft;
    })
  });
}
