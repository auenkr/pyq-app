import { eq } from "drizzle-orm";
import { sessions, users } from "@pyq/db";
import {
  loginInputSchema,
  signupInputSchema,
  verifyEmailInputSchema
} from "@pyq/shared";
import { TRPCError } from "@trpc/server";
import { createRandomToken, hashToken, sessionExpiry } from "./tokens";
import { sendVerificationEmail } from "../email";
import type { EmailService } from "../email/EmailService";
import { protectedProcedure, publicProcedure, router } from "../trpc/trpc";

export function createAuthRouter(emailService: EmailService) {
  return router({
    signup: publicProcedure.input(signupInputSchema).mutation(async ({ ctx, input }) => {
      const emailVerificationToken = createRandomToken();
      const [user] = await ctx.db.insert(users).values({
        username: input.username,
        email: input.email,
        passwordHash: await Bun.password.hash(input.password),
        role: "client",
        emailVerificationToken
      }).returning({
        id: users.id,
        email: users.email,
        username: users.username
      });

      await sendVerificationEmail(emailService, user.email, emailVerificationToken);
      return { userId: user.id, username: user.username, email: user.email };
    }),

    verifyEmail: publicProcedure.input(verifyEmailInputSchema).mutation(async ({ ctx, input }) => {
      const [user] = await ctx.db.select().from(users).where(eq(users.emailVerificationToken, input.token)).limit(1);
      if (!user) {
        throw new TRPCError({ code: "BAD_REQUEST", message: "Invalid verification token" });
      }

      await ctx.db.update(users).set({
        emailVerified: true,
        emailVerificationToken: null,
        updatedAt: new Date()
      }).where(eq(users.id, user.id));

      return { verified: true };
    }),

    login: publicProcedure.input(loginInputSchema).mutation(async ({ ctx, input }) => {
      const [user] = await ctx.db.select().from(users).where(eq(users.username, input.username)).limit(1);
      if (!user || !(await Bun.password.verify(input.password, user.passwordHash))) {
        throw new TRPCError({ code: "UNAUTHORIZED", message: "Invalid credentials" });
      }
      if (!user.emailVerified) {
        throw new TRPCError({ code: "FORBIDDEN", message: "Email verification required" });
      }

      const token = createRandomToken();
      await ctx.db.insert(sessions).values({
        userId: user.id,
        tokenHash: await hashToken(token),
        expiresAt: sessionExpiry()
      });

      return {
        token,
        user: {
          id: user.id,
          username: user.username,
          email: user.email,
          role: user.role
        }
      };
    }),

    me: protectedProcedure.query(({ ctx }) => ctx.user),

    logout: protectedProcedure.mutation(async ({ ctx }) => {
      await ctx.db.delete(sessions).where(eq(sessions.userId, ctx.user.id));
      return { ok: true };
    })
  });
}
