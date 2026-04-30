import { protectedProcedure, router } from "../trpc/trpc";

export function createAuthRouter() {
  return router({
    me: protectedProcedure.query(({ ctx }) => ctx.user)
  });
}
