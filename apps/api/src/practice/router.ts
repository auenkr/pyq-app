import { and, asc, eq } from "drizzle-orm";
import { z } from "zod";
import { exams, questions, questionSets } from "@pyq/db";
import { protectedProcedure, router } from "../trpc/trpc";

export const practiceRouter = router({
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
    .orderBy(asc(questions.order)))
});
