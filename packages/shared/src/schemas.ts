import { z } from "zod";

export const userRoleSchema = z.enum(["admin", "client"]);
export type UserRole = z.infer<typeof userRoleSchema>;

export const optionKeySchema = z.enum(["A", "B", "C", "D"]);
export type OptionKey = z.infer<typeof optionKeySchema>;

export const signupInputSchema = z.object({
  email: z.email(),
  password: z.string().min(8).max(128)
});

export const signupFormSchema = signupInputSchema.extend({
  confirmPassword: z.string().min(1, "Please confirm your password")
}).refine((data) => data.password === data.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"]
});

export const loginInputSchema = z.object({
  email: z.email(),
  password: z.string().min(1)
});

export const createExamInputSchema = z.object({
  name: z.string().min(2).max(120)
});

export const createQuestionSetInputSchema = z.object({
  examId: z.string().uuid(),
  year: z.number().int().min(1900).max(2200),
  setCode: z.string().min(1).max(40)
});

export const createDraftQuestionSetInputSchema = z.object({
  examName: z.string().min(2).max(120),
  year: z.number().int().min(1900).max(2200),
  setCode: z.string().min(1).max(40)
});

export const uploadQuestionImagesInputSchema = z.object({
  questionSetId: z.string().uuid(),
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
  questionText: z.string().trim().min(1),
  optionA: z.string().trim().min(1),
  optionB: z.string().trim().min(1),
  optionC: z.string().trim().min(1),
  optionD: z.string().trim().min(1),
  correctOption: optionKeySchema,
  explanation: z.string().trim().optional(),
  order: z.number().int().min(0)
});

export const updateQuestionSetMetadataInputSchema = z.object({
  questionSetId: z.string().uuid(),
  examName: z.string().min(2).max(120),
  year: z.number().int().min(1900).max(2200),
  setCode: z.string().min(1).max(40)
});

export const saveDraftQuestionSetInputSchema = updateQuestionSetMetadataInputSchema.extend({
  questions: z.array(reviewedQuestionSchema).min(1)
});

export type SignupInput = z.infer<typeof signupInputSchema>;
export type SignupFormInput = z.infer<typeof signupFormSchema>;
export type LoginInput = z.infer<typeof loginInputSchema>;
export type ReviewedQuestion = z.infer<typeof reviewedQuestionSchema>;
