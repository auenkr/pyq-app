import { describe, expect, test } from "bun:test";
import { sendOtpEmail } from "./index";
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
});
