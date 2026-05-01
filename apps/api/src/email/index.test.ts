import { describe, expect, test } from "bun:test";
import { sendOtpEmail, sendVerificationLinkEmail } from "./index";
import type { EmailService, SendEmailInput } from "./EmailService";

class FakeEmailService implements EmailService {
  sent: SendEmailInput[] = [];
  async send(input: SendEmailInput) {
    this.sent.push(input);
  }
}

describe("email service", () => {
  test("sends otp email through interface", async () => {
    const email = new FakeEmailService();
    await sendOtpEmail(email, "user@example.com", "123456", "forget-password");
    expect(email.sent[0].to).toBe("user@example.com");
    expect(email.sent[0].text).toContain("123456");
  });

  test("sends verification link email through interface", async () => {
    const email = new FakeEmailService();
    await sendVerificationLinkEmail(email, "user@example.com", "https://example.com/verify");
    expect(email.sent[0].subject).toContain("Verify");
    expect(email.sent[0].html).toContain("https://example.com/verify");
  });
});
