import { describe, expect, test } from "vitest";
import {
  loginInputSchema,
  signupFormSchema,
  signupInputSchema,
  uploadQuestionPdfInputSchema
} from "./schemas";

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

  test("accepts pdf uploads for question extraction", () => {
    expect(uploadQuestionPdfInputSchema.parse({
      questionSetId: "11111111-1111-4111-8111-111111111111",
      filename: "paper.pdf",
      contentType: "application/pdf",
      base64: "JVBERi0xLjQ="
    }).filename).toBe("paper.pdf");
  });

  test("rejects non-pdf uploads for question extraction", () => {
    expect(() => uploadQuestionPdfInputSchema.parse({
      questionSetId: "11111111-1111-4111-8111-111111111111",
      filename: "paper.png",
      contentType: "image/png",
      base64: "abcd"
    })).toThrow();
  });
});
