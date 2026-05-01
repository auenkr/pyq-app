import { relations } from "drizzle-orm";
import {
  boolean,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid
} from "drizzle-orm/pg-core";

export const userRole = pgEnum("user_role", ["admin", "client"]);
export const questionSetStatus = pgEnum("question_set_status", ["draft", "published"]);
export const optionKey = pgEnum("option_key", ["A", "B", "C", "D"]);
export const questionReportType = pgEnum("question_report_type", ["wrong_answer_marked"]);

export const users = pgTable("users", {
  id: uuid("id").primaryKey().defaultRandom(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  role: userRole("role").notNull().default("client"),
  emailVerified: boolean("email_verified").notNull().default(false),
  image: text("image"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
});

export const sessions = pgTable("sessions", {
  id: uuid("id").primaryKey().defaultRandom(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  token: text("token").notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent")
});

export const accounts = pgTable("accounts", {
  id: uuid("id").primaryKey().defaultRandom(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at", { withTimezone: true }),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at", { withTimezone: true }),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
}, (table) => ({
  providerAccountUnique: uniqueIndex("accounts_provider_id_account_id_unique").on(table.providerId, table.accountId)
}));

export const verifications = pgTable("verifications", {
  id: uuid("id").primaryKey().defaultRandom(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
}, (table) => ({
  identifierValueUnique: uniqueIndex("verifications_identifier_value_unique").on(table.identifier, table.value)
}));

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
  order: integer("order").notNull().default(0),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
});

export const questionReports = pgTable("question_reports", {
  id: uuid("id").primaryKey().defaultRandom(),
  questionId: uuid("question_id").notNull().references(() => questions.id, { onDelete: "cascade" }),
  reportedByUserId: uuid("reported_by_user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  reportType: questionReportType("report_type").notNull().default("wrong_answer_marked"),
  comment: text("comment").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow()
}, (table) => ({
  userQuestionReportUnique: uniqueIndex("question_reports_user_question_report_type_unique").on(
    table.questionId,
    table.reportedByUserId,
    table.reportType
  )
}));

export const usersRelations = relations(users, ({ many }) => ({
  questionSets: many(questionSets),
  questionReports: many(questionReports)
}));

export const examsRelations = relations(exams, ({ many }) => ({
  questionSets: many(questionSets)
}));

export const questionSetsRelations = relations(questionSets, ({ one, many }) => ({
  exam: one(exams, { fields: [questionSets.examId], references: [exams.id] }),
  questions: many(questions)
}));

export const questionsRelations = relations(questions, ({ one, many }) => ({
  questionSet: one(questionSets, { fields: [questions.questionSetId], references: [questionSets.id] }),
  reports: many(questionReports)
}));

export const questionReportsRelations = relations(questionReports, ({ one }) => ({
  question: one(questions, { fields: [questionReports.questionId], references: [questions.id] }),
  reportedByUser: one(users, { fields: [questionReports.reportedByUserId], references: [users.id] })
}));
