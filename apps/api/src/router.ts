import { createAdminRouter } from "./admin/router";
import { createAuthRouter } from "./auth/router";
import { GemmaQuestionExtractionService } from "./ocr/GemmaQuestionExtractionService";
import { practiceRouter } from "./practice/router";
import { router } from "./trpc/trpc";

export const appRouter = router({
  auth: createAuthRouter(),
  admin: createAdminRouter(new GemmaQuestionExtractionService()),
  practice: practiceRouter
});

export type AppRouter = typeof appRouter;
