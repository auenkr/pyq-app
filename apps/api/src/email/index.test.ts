import { describe, expect, test } from "bun:test";
import { sendVerificationEmail } from "./index";
import type { EmailService, SendEmailInput } from "./EmailService";

class FakeEmailService implements EmailService {
  sent: SendEmailInput[] = [];
  async send(input: SendEmailInput) {
    this.sent.push(input);
  }
}

describe("email service", () => {
  test("sends verification email through interface", async () => {
    const email = new FakeEmailService();
    await sendVerificationEmail(email, "user@example.com", "token-123");
    expect(email.sent[0].to).toBe("user@example.com");
    expect(email.sent[0].text).toContain("token-123");
  });
});
