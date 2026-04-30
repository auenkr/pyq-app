import { and, asc, eq } from "drizzle-orm";
import { z } from "zod";
import { exams, practiceAnswers, questions, questionSets } from "@pyq/db";
import { skipQuestionInputSchema, submitAnswerInputSchema } from "@pyq/shared";
import { protectedProcedure, router } from "../trpc/trpc";

export const practiceRouter = router({
  listExams: protectedProcedure.query(({ ctx }) => ctx.db.select().from(exams).orderBy(asc(exams.name))),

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

  submitAnswer: protectedProcedure.input(submitAnswerInputSchema).mutation(async ({ ctx, input }) => {
    const [question] = await ctx.db.select().from(questions).where(eq(questions.id, input.questionId)).limit(1);
    const correct = question?.correctOption === input.selectedOption;
    await ctx.db.insert(practiceAnswers).values({
      userId: ctx.user.id,
      questionId: input.questionId,
      selectedOption: input.selectedOption,
      correct,
      skipped: false
    });
    return {
      correct,
      correctOption: question?.correctOption,
      explanation: question?.explanation ?? null
    };
  }),

  recordSkip: protectedProcedure.input(skipQuestionInputSchema).mutation(async ({ ctx, input }) => {
    await ctx.db.insert(practiceAnswers).values({
      userId: ctx.user.id,
      questionId: input.questionId,
      skipped: true,
      correct: false
    });
    return { skipped: true };
  })
});
