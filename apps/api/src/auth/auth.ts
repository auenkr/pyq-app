import { expo } from "@better-auth/expo";
import { accounts, db, sessions, users, verifications } from "@pyq/db";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { betterAuth } from "better-auth";
import { emailOTP } from "better-auth/plugins";
import { config } from "../config";
import { createEmailService, sendOtpEmail, sendVerificationLinkEmail } from "../email";

const emailService = createEmailService();

export const auth = betterAuth({
  appName: "PYQ App",
  baseURL: config.betterAuthUrl,
  trustedOrigins: [
    "exp://**",
    "pyq://**",
    "http://localhost:*",
    "http://127.0.0.1:*"
  ],
  advanced: {
    database: {
      generateId: "uuid"
    }
  },
  rateLimit: {
    enabled: true,
    window: 60,
    max: 30,
    customRules: {
      "/sign-in/email": {
        window: 60,
        max: 5
      },
      "/sign-up/email": {
        window: 60 * 10,
        max: 5
      },
      "/email-otp/request-password-reset": {
        window: 60 * 10,
        max: 3
      },
      "/email-otp/reset-password": {
        window: 60 * 10,
        max: 5
      }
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
      rateLimit: {
        window: 60 * 10,
        max: 3
      },
      async sendVerificationOTP({ email, otp, type }) {
        await sendOtpEmail(emailService, email, otp, type);
      }
    })
  ],
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: true
  },
  emailVerification: {
    sendOnSignUp: true,
    sendOnSignIn: true,
    autoSignInAfterVerification: false,
    async sendVerificationEmail({ user, url }) {
      await sendVerificationLinkEmail(emailService, user.email, url);
    }
  },
  user: {
    changeEmail: {
      enabled: false
    },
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
