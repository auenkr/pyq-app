CREATE TYPE "public"."scan_language" AS ENUM('english', 'hindi');--> statement-breakpoint
ALTER TABLE "ocr_imports" ADD COLUMN "language" "scan_language" DEFAULT 'english' NOT NULL;