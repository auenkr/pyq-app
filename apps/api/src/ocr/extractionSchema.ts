import { z } from "zod";

export const extractedQuestionSchema = z.object({
  questionText: z.string().min(1),
  optionA: z.string().min(1),
  optionB: z.string().min(1),
  optionC: z.string().min(1),
  optionD: z.string().min(1),
  correctOption: z.enum(["A", "B", "C", "D"]).default("A"),
  explanation: z.string().optional().default("")
});

export const extractedQuestionsSchema = z.object({
  questions: z.array(extractedQuestionSchema)
});

export type ExtractedQuestions = z.output<typeof extractedQuestionsSchema>;
