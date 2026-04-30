import { config } from "../config";
import type { EmailService, SendEmailInput } from "./EmailService";

export class BrevoEmailService implements EmailService {
  async send(input: SendEmailInput): Promise<void> {
    if (!config.brevoApiKey) {
      console.info("[email:brevo:dry-run]", input);
      return;
    }

    const response = await fetch("https://api.brevo.com/v3/smtp/email", {
      method: "POST",
      headers: {
        "api-key": config.brevoApiKey,
        "content-type": "application/json",
        accept: "application/json"
      },
      body: JSON.stringify({
        sender: { email: config.brevoFromEmail, name: config.brevoFromName },
        to: [{ email: input.to }],
        subject: input.subject,
        htmlContent: input.html,
        textContent: input.text
      })
    });

    if (!response.ok) {
      throw new Error(`Brevo email failed: ${response.status} ${await response.text()}`);
    }
  }
}
