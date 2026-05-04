import { createAdminRouter } from "./admin/router";
import { createAuthRouter } from "./auth/router";
import { GemmaQuestionExtractionService } from "./ocr/GemmaQuestionExtractionService";
import { practiceRouter } from "./practice/router";
import { router } from "./trpc/trpc";

export const ocrService = new GemmaQuestionExtractionService();

export const appRouter = router({
  auth: createAuthRouter(),
  admin: createAdminRouter(ocrService),
  practice: practiceRouter
});

export type AppRouter = typeof appRouter;
