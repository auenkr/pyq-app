ALTER TABLE "practice_answers" DROP CONSTRAINT IF EXISTS "practice_answers_attempt_id_practice_attempts_id_fk";--> statement-breakpoint
ALTER TABLE "practice_answers" DROP COLUMN IF EXISTS "attempt_id";--> statement-breakpoint
DROP TABLE IF EXISTS "practice_attempts";--> statement-breakpoint
ALTER TABLE "users" DROP COLUMN IF EXISTS "password_hash";--> statement-breakpoint
ALTER TABLE "users" DROP COLUMN IF EXISTS "email_verification_token";
