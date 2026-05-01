import { describe, expect, test } from "bun:test";
import { TRPCError } from "@trpc/server";
import { createAuthRouter } from "./router";

describe("auth router", () => {
  test("can be constructed", () => {
    expect(createAuthRouter()).toBeDefined();
  });

  test("returns the authenticated user for auth.me", async () => {
    const caller = createAuthRouter().createCaller({
      db: {} as never,
      sessionId: "session-1",
      user: {
        id: "user-1",
        name: "Student",
        email: "student@example.com",
        role: "client",
        emailVerified: true
      }
    });

    await expect(caller.me()).resolves.toMatchObject({
      id: "user-1",
      role: "client"
    });
  });

  test("rejects auth.me without a session", async () => {
    const caller = createAuthRouter().createCaller({
      db: {} as never,
      sessionId: null,
      user: null
    });

    await expect(caller.me()).rejects.toBeInstanceOf(TRPCError);
  });
});
