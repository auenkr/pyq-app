import { and, asc, count, eq } from "drizzle-orm";
import { z } from "zod";
import { exams, ocrImports, questions, questionSets } from "@pyq/db";
import {
  createExamInputSchema,
  createQuestionSetInputSchema,
  reviewedQuestionSchema,
  updateQuestionSetMetadataInputSchema,
  uploadQuestionImagesInputSchema
} from "@pyq/shared";
import { TRPCError } from "@trpc/server";
import type { OcrService } from "../ocr/OcrService";
import type { StorageService } from "../storage/StorageService";
import { adminProcedure, router } from "../trpc/trpc";
import { getPublishValidationError } from "./validation";

export function createAdminRouter(ocrService: OcrService, storageService: StorageService) {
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
        setCode: input.setCode,
        createdById: ctx.user.id
      }).returning();
      return set;
    }),

    updateQuestionSetMetadata: adminProcedure.input(updateQuestionSetMetadataInputSchema).mutation(async ({ ctx, input }) => {
      const [draft] = await ctx.db.select().from(questionSets)
        .where(and(eq(questionSets.id, input.questionSetId), eq(questionSets.status, "draft")))
        .limit(1);

      if (!draft) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Draft question paper not found" });
      }

      const [existingExam] = await ctx.db.select().from(exams).where(eq(exams.name, input.examName)).limit(1);
      const examId = existingExam
        ? existingExam.id
        : (await ctx.db.insert(exams).values({ name: input.examName }).returning())[0]?.id;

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

    uploadQuestionImages: adminProcedure.input(uploadQuestionImagesInputSchema).mutation(async ({ ctx, input }) => {
      const imagePaths = await Promise.all(input.images.map((image) => storageService.saveImage(image)));
      const [ocrImport] = await ctx.db.insert(ocrImports).values({
        questionSetId: input.questionSetId,
        imagePaths,
        createdById: ctx.user.id
      }).returning();
      return ocrImport;
    }),

    runOcrImport: adminProcedure.input(z.object({ importId: z.string().uuid() })).mutation(async ({ ctx, input }) => {
      const [ocrImport] = await ctx.db.select().from(ocrImports).where(eq(ocrImports.id, input.importId)).limit(1);
      if (!ocrImport) {
        throw new TRPCError({ code: "NOT_FOUND", message: "Question extraction import not found" });
      }

      await ctx.db.update(ocrImports).set({ status: "processing", updatedAt: new Date() }).where(eq(ocrImports.id, input.importId));
      const extracted = await ocrService.extractQuestions({
        questionSetId: ocrImport.questionSetId,
        imagePaths: ocrImport.imagePaths
      });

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

      await ctx.db.update(ocrImports).set({
        status: "completed",
        rawResult: extracted,
        updatedAt: new Date()
      }).where(eq(ocrImports.id, input.importId));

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
