import { describe, expect, test } from "vitest";
import { getTableColumns } from "drizzle-orm";
import { accounts, questionReports, questions, sessions, users, verifications } from "./schema";

describe("database schema", () => {
  test("users include better auth-compatible profile fields", () => {
    const columns = getTableColumns(users);
    expect("username" in columns).toBe(false);
    expect("passwordHash" in columns).toBe(false);
    expect("emailVerificationToken" in columns).toBe(false);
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

  test("question reports store user feedback", () => {
    const columns = getTableColumns(questionReports);
    expect(columns.questionId).toBeDefined();
    expect(columns.reportedByUserId).toBeDefined();
    expect(columns.reportType).toBeDefined();
    expect(columns.comment).toBeDefined();
  });
});
