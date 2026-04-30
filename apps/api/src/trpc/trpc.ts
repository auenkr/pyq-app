import { initTRPC, TRPCError } from "@trpc/server";
import { eq } from "drizzle-orm";
import { sessions } from "@pyq/db";
import { sessionExpiry } from "../auth/tokens";
import type { Context } from "./context";

const t = initTRPC.context<Context>().create();

export const router = t.router;
export const publicProcedure = t.procedure;

export const protectedProcedure = t.procedure.use(async ({ ctx, next }) => {
  if (!ctx.user) {
    throw new TRPCError({ code: "UNAUTHORIZED" });
  }
  if (ctx.sessionId) {
    await ctx.db.update(sessions).set({ expiresAt: sessionExpiry() }).where(eq(sessions.id, ctx.sessionId));
  }
  return next({ ctx: { ...ctx, user: ctx.user } });
});

export const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== "admin") {
    throw new TRPCError({ code: "FORBIDDEN" });
  }
  return next();
});
