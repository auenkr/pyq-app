import { describe, expect, test } from "bun:test";
import { loginInputSchema, signupFormSchema, signupInputSchema } from "./schemas";

describe("shared schemas", () => {
  test("validates signup input", () => {
    expect(signupInputSchema.parse({
      email: "student@example.com",
      password: "password123"
    }).email).toBe("student@example.com");
  });

  test("validates signup form password confirmation", () => {
    expect(signupFormSchema.parse({
      email: "student@example.com",
      password: "password123",
      confirmPassword: "password123"
    }).email).toBe("student@example.com");
  });

  test("rejects mismatched signup form passwords", () => {
    expect(() => signupFormSchema.parse({
      email: "student@example.com",
      password: "password123",
      confirmPassword: "password124"
    })).toThrow("Passwords do not match");
  });

  test("validates login without exposing roles", () => {
    expect(loginInputSchema.parse({
      email: "admin@example.com",
      password: "password123"
    }).email).toBe("admin@example.com");
  });
});
