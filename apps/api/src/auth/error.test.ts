import { describe, expect, test } from "bun:test";
import { normalizeAuthHandlerError } from "./error";

describe("normalizeAuthHandlerError", () => {
  test("maps invalid password hash errors on email sign-in to a safe auth response", async () => {
    const response = normalizeAuthHandlerError(new Request("http://localhost:4000/auth/sign-in/email"), new Error("Invalid password hash"));

    expect(response?.status).toBe(401);
    await expect(response?.json()).resolves.toEqual({
      code: "INVALID_EMAIL_OR_PASSWORD",
      message: "Incorrect email or password."
    });
  });

  test("ignores unrelated auth handler errors", () => {
    const response = normalizeAuthHandlerError(new Request("http://localhost:4000/auth/sign-up/email"), new Error("Invalid password hash"));

    expect(response).toBeNull();
  });
});
