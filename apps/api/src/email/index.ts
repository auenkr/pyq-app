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

export async function sendVerificationLinkEmail(emailService: EmailService, to: string, verificationUrl: string) {
  await emailService.send({
    to,
    subject: "Verify your PYQ App account",
    html: `<p>Verify your PYQ App account to finish signing up.</p><p><a href="${verificationUrl}" style="display:inline-block;padding:12px 18px;background:#2563eb;color:#ffffff;text-decoration:none;border-radius:8px;font-weight:700">Verify email</a></p><p>If the button does not work, open this link:</p><p>${verificationUrl}</p>`,
    text: `Verify your PYQ App account: ${verificationUrl}`
  });
}

export async function sendOtpEmail(emailService: EmailService, to: string, otp: string, type: "sign-in" | "email-verification" | "forget-password" | "change-email") {
  const subject = type === "forget-password" ? "Your PYQ App password reset OTP" : "Your PYQ App verification OTP";
  const action = type === "forget-password" ? "reset your password" : "continue";

  await emailService.send({
    to,
    subject,
    html: `<p>Use this one-time password to ${action}.</p><p style="font-size:24px;font-weight:700;letter-spacing:4px">${otp}</p><p>This code expires soon.</p>`,
    text: `Use this OTP to ${action}: ${otp}`
  });
}
