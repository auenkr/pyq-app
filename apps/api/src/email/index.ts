import { config } from "../config";
import { BrevoEmailService } from "./BrevoEmailService";
import type { EmailService } from "./EmailService";

export function createEmailService(): EmailService {
  switch (config.emailProvider) {
    case "brevo":
      return new BrevoEmailService();
    default:
      throw new Error(`Unsupported email provider: ${config.emailProvider}`);
  }
}

export async function sendVerificationEmail(emailService: EmailService, to: string, token: string) {
  const verifyUrl = `${config.appBaseUrl}/auth/verify-email?token=${encodeURIComponent(token)}`;
  await emailService.send({
    to,
    subject: "Verify your PYQ App email",
    html: `<p>Verify your email to finish signup.</p><p><a href="${verifyUrl}">Verify email</a></p>`,
    text: `Verify your email: ${verifyUrl}`
  });
}
