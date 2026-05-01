import { expoClient } from "@better-auth/expo/dist/client";
import { emailOTPClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import * as Linking from "expo-linking";
import * as SecureStore from "expo-secure-store";

const apiBaseUrl = (process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:4000/trpc").replace(/\/trpc$/, "");

export const authClient = createAuthClient({
  baseURL: `${apiBaseUrl}/auth`,
  plugins: [
    expoClient({
      storage: SecureStore
    }),
    emailOTPClient()
  ]
});

export function createAuthCallbackUrl(path: string) {
  return Linking.createURL(path, { scheme: "pyq" });
}
