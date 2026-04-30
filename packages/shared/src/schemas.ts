import { z } from "zod";

export const userRoleSchema = z.enum(["admin", "client"]);
export type UserRole = z.infer<typeof userRoleSchema>;

export const optionKeySchema = z.enum(["A", "B", "C", "D"]);
export type OptionKey = z.infer<typeof optionKeySchema>;

export const scanLanguageSchema = z.enum(["english", "hindi"]);
export type ScanLanguage = z.infer<typeof scanLanguageSchema>;

export const signupInputSchema = z.object({
  username: z.string().min(3).max(40),
  email: z.email(),
  password: z.string().min(8).max(128)
});

export const loginInputSchema = z.object({
  username: z.string().min(1),
  password: z.string().min(1)
});

export const verifyEmailInputSchema = z.object({
  token: z.string().min(16)
});

export const createExamInputSchema = z.object({
  name: z.string().min(2).max(120)
});

export const createQuestionSetInputSchema = z.object({
  examId: z.string().uuid(),
  year: z.number().int().min(1900).max(2200),
  setCode: z.string().min(1).max(40)
});

export const uploadQuestionImagesInputSchema = z.object({
  questionSetId: z.string().uuid(),
  language: scanLanguageSchema.default("english"),
  images: z.array(
    z.object({
      filename: z.string().min(1),
      contentType: z.string().regex(/^image\//),
      base64: z.string().min(1)
    })
  ).min(1)
});

export const reviewedQuestionSchema = z.object({
  id: z.string().uuid().optional(),
  questionSetId: z.string().uuid(),
  questionText: z.string().min(1),
  optionA: z.string().min(1),
  optionB: z.string().min(1),
  optionC: z.string().min(1),
  optionD: z.string().min(1),
  correctOption: optionKeySchema,
  explanation: z.string().optional(),
  order: z.number().int().min(0)
});

export const submitAnswerInputSchema = z.object({
  questionId: z.string().uuid(),
  selectedOption: optionKeySchema
});

export const skipQuestionInputSchema = z.object({
  questionId: z.string().uuid()
});

export type SignupInput = z.infer<typeof signupInputSchema>;
export type LoginInput = z.infer<typeof loginInputSchema>;
export type ReviewedQuestion = z.infer<typeof reviewedQuestionSchema>;
