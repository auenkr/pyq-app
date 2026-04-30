import { expo } from "@better-auth/expo";
import { accounts, db, sessions, users, verifications } from "@pyq/db";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { betterAuth } from "better-auth";
import { config } from "../config";

export const auth = betterAuth({
  appName: "PYQ App",
  baseURL: config.betterAuthUrl,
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
  plugins: [expo()],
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
