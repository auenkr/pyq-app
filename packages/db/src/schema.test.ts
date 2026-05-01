import { describe, expect, test } from "bun:test";
import { getTableColumns } from "drizzle-orm";
import { accounts, questions, sessions, users, verifications } from "./schema";

describe("database schema", () => {
  test("users include better auth-compatible profile fields", () => {
    const columns = getTableColumns(users);
    expect("username" in columns).toBeFalse();
    expect("passwordHash" in columns).toBeFalse();
    expect("emailVerificationToken" in columns).toBeFalse();
    expect(columns.name).toBeDefined();
    expect(columns.role).toBeDefined();
    expect(columns.emailVerified).toBeDefined();
    expect(columns.image).toBeDefined();
  });

  test("auth tables include better auth fields", () => {
    expect(getTableColumns(sessions).token).toBeDefined();
    expect(getTableColumns(sessions).ipAddress).toBeDefined();
    expect(getTableColumns(accounts).providerId).toBeDefined();
    expect(getTableColumns(accounts).password).toBeDefined();
    expect(getTableColumns(verifications).identifier).toBeDefined();
  });

  test("questions include four options and correct option", () => {
    const columns = getTableColumns(questions);
    expect(columns.optionA).toBeDefined();
    expect(columns.optionB).toBeDefined();
    expect(columns.optionC).toBeDefined();
    expect(columns.optionD).toBeDefined();
    expect(columns.correctOption).toBeDefined();
    expect(columns.answerMarked).toBeDefined();
  });
});
