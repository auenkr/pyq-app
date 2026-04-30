import { describe, expect, test } from "bun:test";
import { createAuthRouter } from "./router";
import type { EmailService } from "../email/EmailService";

describe("auth router", () => {
  test("can be constructed with any email service implementation", () => {
    const emailService: EmailService = { send: async () => undefined };
    expect(createAuthRouter(emailService)).toBeDefined();
  });
});
