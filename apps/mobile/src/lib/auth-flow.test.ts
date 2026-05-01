import { describe, expect, test } from "bun:test";
import {
  createSignupRedirect,
  getPostSignInRoute,
  validateLoginForm,
  validatePasswordReset,
  validatePasswordResetRequest,
  validateProfileName,
  validateSignupForm
} from "./auth-flow";

describe("auth flow helpers", () => {
  test("routes users to the correct post-sign-in screen", () => {
    expect(getPostSignInRoute("client")).toBe("/practice");
    expect(getPostSignInRoute("admin")).toBe("/admin");
  });

  test("validates login input", () => {
    expect(validateLoginForm("student@example.com", "secret123")).toBeNull();
    expect(validateLoginForm("bad-email", "secret123")).toBe("Invalid email address");
  });

  test("validates signup input and builds verify-email redirect", () => {
    expect(validateSignupForm("student@example.com", "password123", "password123")).toBeNull();
    expect(validateSignupForm("student@example.com", "password123", "nope")).toBe("Passwords do not match");
    expect(createSignupRedirect("student@example.com")).toEqual({
      pathname: "/auth/verify-email",
      params: { email: "student@example.com" }
    });
  });

  test("validates forgot-password flow input", () => {
    expect(validatePasswordResetRequest("")).toBe("Email is required.");
    expect(validatePasswordReset("user@example.com", "", "newpass123", "newpass123")).toBe("Email, OTP, new password, and confirm password are required.");
    expect(validatePasswordReset("user@example.com", "123456", "newpass123", "different")).toBe("New password and confirm password must match.");
    expect(validatePasswordReset("user@example.com", "123456", "newpass123", "newpass123")).toBeNull();
  });

  test("validates profile updates", () => {
    expect(validateProfileName("")).toBe("Name is required.");
    expect(validateProfileName("Student")).toBeNull();
  });
});
