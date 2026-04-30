import { describe, expect, test } from "bun:test";
import { getTableColumns } from "drizzle-orm";
import { questions, users } from "./schema";

describe("database schema", () => {
  test("users include role and email verification fields", () => {
    const columns = getTableColumns(users);
    expect(columns.role).toBeDefined();
    expect(columns.emailVerified).toBeDefined();
    expect(columns.emailVerificationToken).toBeDefined();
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
