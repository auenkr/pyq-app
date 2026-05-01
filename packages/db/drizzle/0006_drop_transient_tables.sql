DROP TABLE IF EXISTS "ocr_imports";--> statement-breakpoint
DROP TABLE IF EXISTS "practice_answers";--> statement-breakpoint
ALTER TABLE "question_sets" DROP COLUMN IF EXISTS "created_by_id";--> statement-breakpoint
DROP TYPE IF EXISTS "ocr_import_status";
