import { and, asc, eq } from "drizzle-orm";
import { z } from "zod";
import { exams, questionReports, questions, questionSets } from "@pyq/db";
import { reportQuestionInputSchema } from "@pyq/shared";
import { TRPCError } from "@trpc/server";
import { protectedProcedure, router } from "../trpc/trpc";

export const practiceRouter = router({
  listPapers: protectedProcedure.query(({ ctx }) => ctx.db.select({
    id: questionSets.id,
    examName: exams.name,
    year: questionSets.year,
    setCode: questionSets.setCode
  })
    .from(questionSets)
    .innerJoin(exams, eq(questionSets.examId, exams.id))
    .where(eq(questionSets.status, "published"))
    .orderBy(asc(exams.name), asc(questionSets.year), asc(questionSets.setCode))),

  listExams: protectedProcedure.query(({ ctx }) => ctx.db.selectDistinct({
    id: exams.id,
    name: exams.name,
    createdAt: exams.createdAt
  })
    .from(questionSets)
    .innerJoin(exams, eq(questionSets.examId, exams.id))
    .where(eq(questionSets.status, "published"))
    .orderBy(asc(exams.name))),

  listYears: protectedProcedure.input(z.object({ examId: z.string().uuid() })).query(async ({ ctx, input }) => {
    const rows = await ctx.db.selectDistinct({ year: questionSets.year })
      .from(questionSets)
      .where(and(eq(questionSets.examId, input.examId), eq(questionSets.status, "published")))
      .orderBy(asc(questionSets.year));
    return rows.map((row) => row.year);
  }),

  listSets: protectedProcedure.input(z.object({
    examId: z.string().uuid(),
    year: z.number().int()
  })).query(({ ctx, input }) => ctx.db.select()
    .from(questionSets)
    .where(and(
      eq(questionSets.examId, input.examId),
      eq(questionSets.year, input.year),
      eq(questionSets.status, "published")
    ))
    .orderBy(asc(questionSets.setCode))),

  getPracticeQuestions: protectedProcedure.input(z.object({ questionSetId: z.string().uuid() })).query(({ ctx, input }) => ctx.db.select()
    .from(questions)
    .where(eq(questions.questionSetId, input.questionSetId))
    .orderBy(asc(questions.order))),

  reportQuestion: protectedProcedure.input(reportQuestionInputSchema).mutation(async ({ ctx, input }) => {
    const [question] = await ctx.db.select({ id: questions.id })
      .from(questions)
      .where(eq(questions.id, input.questionId))
      .limit(1);

    if (!question) {
      throw new TRPCError({ code: "NOT_FOUND", message: "Question not found" });
    }

    const now = new Date();
    const [savedReport] = await ctx.db.insert(questionReports).values({
      questionId: input.questionId,
      reportedByUserId: ctx.user.id,
      comment: input.comment,
      updatedAt: now
    }).onConflictDoUpdate({
      target: [
        questionReports.questionId,
        questionReports.reportedByUserId,
        questionReports.reportType
      ],
      set: {
        comment: input.comment,
        updatedAt: now
      }
    }).returning();

    return savedReport;
  })
});
