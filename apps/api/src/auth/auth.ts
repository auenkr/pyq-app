import { expo } from "@better-auth/expo";
import { accounts, db, sessions, users, verifications } from "@pyq/db";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { betterAuth } from "better-auth";
import { emailOTP } from "better-auth/plugins";
import { config } from "../config";
import { createEmailService, sendOtpEmail } from "../email";

const emailService = createEmailService();

export const auth = betterAuth({
  appName: "PYQ App",
  baseURL: config.betterAuthUrl,
  advanced: {
    database: {
      generateId: "uuid"
    }
  },
  database: drizzleAdapter(db, {
    provider: "pg",
    schema: {
      users,
      sessions,
      accounts,
      verifications,
      user: users,
      session: sessions,
      account: accounts,
      verification: verifications
    }
  }),
  plugins: [
    expo(),
    emailOTP({
      async sendVerificationOTP({ email, otp, type }) {
        await sendOtpEmail(emailService, email, otp, type);
      }
    })
  ],
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: true,
        defaultValue: "client",
        input: false
      }
    }
  },
  session: {
    expiresIn: 60 * 60 * 24 * 30,
    disableSessionRefresh: true
  }
});
