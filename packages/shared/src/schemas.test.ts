import { describe, expect, test } from "bun:test";
import { loginInputSchema, signupInputSchema } from "./schemas";

describe("shared schemas", () => {
  test("validates signup input", () => {
    expect(signupInputSchema.parse({
      username: "student",
      email: "student@example.com",
      password: "password123"
    }).email).toBe("student@example.com");
  });

  test("validates login without exposing roles", () => {
    expect(loginInputSchema.parse({
      username: "admin",
      password: "password123"
    }).username).toBe("admin");
  });
});
