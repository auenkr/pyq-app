import { createAdminRouter } from "./admin/router";
import { createAuthRouter } from "./auth/router";
import { GemmaQuestionExtractionService } from "./ocr/GemmaQuestionExtractionService";
import { practiceRouter } from "./practice/router";
import { LocalStorageService } from "./storage/LocalStorageService";
import { router } from "./trpc/trpc";

export const appRouter = router({
  auth: createAuthRouter(),
  admin: createAdminRouter(new GemmaQuestionExtractionService(), new LocalStorageService()),
  practice: practiceRouter
});

export type AppRouter = typeof appRouter;
