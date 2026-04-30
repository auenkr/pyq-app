import { relations, sql } from "drizzle-orm";
import {
  boolean,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid
} from "drizzle-orm/pg-core";

export const userRole = pgEnum("user_role", ["admin", "client"]);
export const questionSetStatus = pgEnum("question_set_status", ["draft", "published"]);
export const ocrImportStatus = pgEnum("ocr_import_status", ["pending", "processing", "completed", "failed"]);
export const optionKey = pgEnum("option_key", ["A", "B", "C", "D"]);
export const scanLanguage = pgEnum("scan_language", ["english", "hindi"]);

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  username: text("username").notNull().unique(),
  email: text("email").notNull().unique(),
  passwordHash: text("password_hash").notNull(),
  role: userRole("role").notNull().default("client"),
  emailVerified: boolean("email_verified").notNull().default(false),
  emailVerificationToken: text("email_verification_token"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
});

export const sessions = pgTable("sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  tokenHash: text("token_hash").notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
});

export const exams = pgTable("exams", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow()
});

export const questionSets = pgTable("question_sets", {
  id: uuid("id").primaryKey().defaultRandom(),
  examId: uuid("exam_id").notNull().references(() => exams.id, { onDelete: "cascade" }),
  year: integer("year").notNull(),
  setCode: text("set_code").notNull(),
  status: questionSetStatus("status").notNull().default("draft"),
  createdById: uuid("created_by_id").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
}, (table) => ({
  examYearSetUnique: uniqueIndex("question_sets_exam_year_set_unique").on(table.examId, table.year, table.setCode)
}));

export const questions = pgTable("questions", {
  id: uuid("id").primaryKey().defaultRandom(),
  questionSetId: uuid("question_set_id").notNull().references(() => questionSets.id, { onDelete: "cascade" }),
  questionText: text("question_text").notNull(),
  optionA: text("option_a").notNull(),
  optionB: text("option_b").notNull(),
  optionC: text("option_c").notNull(),
  optionD: text("option_d").notNull(),
  correctOption: optionKey("correct_option").notNull(),
  answerMarked: boolean("answer_marked").notNull().default(false),
  explanation: text("explanation"),
  order: integer("order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
});

export const ocrImports = pgTable("ocr_imports", {
  id: uuid("id").primaryKey().defaultRandom(),
  questionSetId: uuid("question_set_id").notNull().references(() => questionSets.id, { onDelete: "cascade" }),
  status: ocrImportStatus("status").notNull().default("pending"),
  language: scanLanguage("language").notNull().default("english"),
  imagePaths: jsonb("image_paths").$type<string[]>().notNull().default(sql`'[]'::jsonb`),
  rawResult: jsonb("raw_result"),
  errorMessage: text("error_message"),
  createdById: uuid("created_by_id").references(() => users.id, { onDelete: "set null" }),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
});

export const practiceAttempts = pgTable("practice_attempts", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  questionSetId: uuid("question_set_id").notNull().references(() => questionSets.id, { onDelete: "cascade" }),
  startedAt: timestamp("started_at", { withTimezone: true }).notNull().defaultNow(),
  completedAt: timestamp("completed_at", { withTimezone: true })
});

export const practiceAnswers = pgTable("practice_answers", {
  id: uuid("id").primaryKey().defaultRandom(),
  attemptId: uuid("attempt_id").references(() => practiceAttempts.id, { onDelete: "cascade" }),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  questionId: uuid("question_id").notNull().references(() => questions.id, { onDelete: "cascade" }),
  selectedOption: optionKey("selected_option"),
  correct: boolean("correct").notNull().default(false),
  skipped: boolean("skipped").notNull().default(false),
  answeredAt: timestamp("answered_at", { withTimezone: true }).notNull().defaultNow()
});

export const usersRelations = relations(users, ({ many }) => ({
  questionSets: many(questionSets),
  attempts: many(practiceAttempts)
}));

export const examsRelations = relations(exams, ({ many }) => ({
  questionSets: many(questionSets)
}));

export const questionSetsRelations = relations(questionSets, ({ one, many }) => ({
  exam: one(exams, { fields: [questionSets.examId], references: [exams.id] }),
  questions: many(questions),
  imports: many(ocrImports)
}));

export const questionsRelations = relations(questions, ({ one }) => ({
  questionSet: one(questionSets, { fields: [questions.questionSetId], references: [questionSets.id] })
}));
