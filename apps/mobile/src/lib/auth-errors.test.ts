import { describe, expect, test } from "bun:test";
import { getAuthErrorMessage } from "./auth-errors";

describe("auth error messages", () => {
  test("maps sign-in failures to user-safe copy", () => {
    expect(getAuthErrorMessage("signIn", { code: "INVALID_EMAIL_OR_PASSWORD" })).toBe("Incorrect email or password.");
    expect(getAuthErrorMessage("signIn", { code: "EMAIL_NOT_VERIFIED" })).toBe("Your email is not verified. A verification link has been sent again. Verify it, then sign in.");
  });

  test("maps otp and rate-limit errors", () => {
    expect(getAuthErrorMessage("requestPasswordReset", { code: "INVALID_OTP" })).toBe("The OTP code is incorrect.");
    expect(getAuthErrorMessage("resetPassword", { code: "OTP_EXPIRED" })).toBe("This OTP has expired. Request a new one.");
    expect(getAuthErrorMessage("signUp", { code: "TOO_MANY_ATTEMPTS" })).toBe("Too many attempts. Wait a few minutes and try again.");
  });
});
