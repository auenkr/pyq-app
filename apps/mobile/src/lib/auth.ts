import { expoClient } from "@better-auth/expo/dist/client";
import { emailOTPClient } from "better-auth/client/plugins";
import { createAuthClient } from "better-auth/react";
import * as SecureStore from "expo-secure-store";
import { apiBaseUrl } from "./api-config";

export const authClient = createAuthClient({
  baseURL: `${apiBaseUrl}/auth`,
  plugins: [
    expoClient({
      storage: SecureStore
    }),
    emailOTPClient()
  ]
});
