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

export const uploadQuestionPdfInputSchema = z.object({
  questionSetId: z.string().uuid(),
  filename: z.string().min(1),
  contentType: z.literal("application/pdf"),
  base64: z.string().min(1)
});

export const questionExtractionStreamInputSchema = z.union([
  uploadQuestionImagesInputSchema,
  uploadQuestionPdfInputSchema
]);

export const reviewedQuestionSchema = z.object({
  id: z.string().uuid().optional(),
  questionSetId: z.string().uuid(),
  questionText: z.string().trim().min(1),
  optionA: z.string().trim().min(1),
  optionB: z.string().trim().min(1),
  optionC: z.string().trim().min(1),
  optionD: z.string().trim().min(1),
  correctOption: optionKeySchema,
  order: z.number().int().min(0)
});

export const reportQuestionInputSchema = z.object({
  questionId: z.string().uuid(),
  comment: z.string().trim().min(3).max(1000)
});

export const saveDraftQuestionSetInputSchema = z.object({
  questionSetId: z.string().uuid(),
  examName: z.string().min(2).max(120),
  year: z.number().int().min(1900).max(2200),
  setCode: z.string().min(1).max(40),
  questions: z.array(reviewedQuestionSchema).min(1)
});

const persistedReviewedQuestionSchema = reviewedQuestionSchema.extend({
  id: z.string().uuid(),
  answerMarked: z.boolean().default(true)
});

export const questionExtractionStreamStartedEventSchema = z.object({
  type: z.literal("started"),
  questionSetId: z.string().uuid(),
  source: z.enum(["images", "pdf"]),
  totalItems: z.number().int().min(1),
  completedItems: z.number().int().min(0),
  insertedQuestionCount: z.number().int().min(0),
  message: z.string().min(1)
});

export const questionExtractionStreamProgressEventSchema = z.object({
  type: z.literal("progress"),
  questionSetId: z.string().uuid(),
  source: z.enum(["images", "pdf"]),
  totalItems: z.number().int().min(1),
  completedItems: z.number().int().min(1),
  itemIndex: z.number().int().min(0),
  insertedQuestionCount: z.number().int().min(0),
  questions: z.array(persistedReviewedQuestionSchema),
  message: z.string().min(1)
});

export const questionExtractionStreamCompletedEventSchema = z.object({
  type: z.literal("completed"),
  questionSetId: z.string().uuid(),
  source: z.enum(["images", "pdf"]),
  totalItems: z.number().int().min(1),
  completedItems: z.number().int().min(1),
  insertedQuestionCount: z.number().int().min(0),
  message: z.string().min(1)
});

export const questionExtractionStreamErrorEventSchema = z.object({
  type: z.literal("error"),
  questionSetId: z.string().uuid(),
  source: z.enum(["images", "pdf"]),
  totalItems: z.number().int().min(0),
  completedItems: z.number().int().min(0),
  insertedQuestionCount: z.number().int().min(0),
  message: z.string().min(1)
});

export const questionExtractionStreamEventSchema = z.discriminatedUnion("type", [
  questionExtractionStreamStartedEventSchema,
  questionExtractionStreamProgressEventSchema,
  questionExtractionStreamCompletedEventSchema,
  questionExtractionStreamErrorEventSchema
]);

export type SignupInput = z.infer<typeof signupInputSchema>;
export type SignupFormInput = z.infer<typeof signupFormSchema>;
export type LoginInput = z.infer<typeof loginInputSchema>;
export type ReviewedQuestion = z.infer<typeof reviewedQuestionSchema>;
export type ReportQuestionInput = z.infer<typeof reportQuestionInputSchema>;
export type UploadQuestionImagesInput = z.infer<typeof uploadQuestionImagesInputSchema>;
export type UploadQuestionPdfInput = z.infer<typeof uploadQuestionPdfInputSchema>;
export type QuestionExtractionStreamInput = z.infer<typeof questionExtractionStreamInputSchema>;
export type QuestionExtractionStreamEvent = z.infer<typeof questionExtractionStreamEventSchema>;
