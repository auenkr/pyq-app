ALTER TABLE "users" ADD COLUMN "name" text;
UPDATE "users"
SET "name" = COALESCE(NULLIF("username", ''), split_part("email", '@', 1))
WHERE "name" IS NULL;
ALTER TABLE "users" ALTER COLUMN "name" SET NOT NULL;
ALTER TABLE "users" ALTER COLUMN "username" DROP NOT NULL;
ALTER TABLE "users" ALTER COLUMN "password_hash" DROP NOT NULL;
ALTER TABLE "users" ADD COLUMN "image" text;

ALTER TABLE "sessions" RENAME COLUMN "token_hash" TO "token";
ALTER TABLE "sessions" ADD COLUMN "updated_at" timestamp with time zone DEFAULT now() NOT NULL;
ALTER TABLE "sessions" ADD COLUMN "ip_address" text;
ALTER TABLE "sessions" ADD COLUMN "user_agent" text;

CREATE TABLE "accounts" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "account_id" text NOT NULL,
  "provider_id" text NOT NULL,
  "user_id" uuid NOT NULL,
  "access_token" text,
  "refresh_token" text,
  "id_token" text,
  "access_token_expires_at" timestamp with time zone,
  "refresh_token_expires_at" timestamp with time zone,
  "scope" text,
  "password" text,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE UNIQUE INDEX "accounts_provider_id_account_id_unique" ON "accounts" USING btree ("provider_id","account_id");
ALTER TABLE "accounts" ADD CONSTRAINT "accounts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;

INSERT INTO "accounts" ("account_id", "provider_id", "user_id", "password", "created_at", "updated_at")
SELECT "id"::text, 'credential', "id", "password_hash", "created_at", "updated_at"
FROM "users"
WHERE "password_hash" IS NOT NULL
  AND NOT EXISTS (
    SELECT 1
    FROM "accounts"
    WHERE "accounts"."provider_id" = 'credential'
      AND "accounts"."account_id" = "users"."id"::text
  );

CREATE TABLE "verifications" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "identifier" text NOT NULL,
  "value" text NOT NULL,
  "expires_at" timestamp with time zone NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
CREATE UNIQUE INDEX "verifications_identifier_value_unique" ON "verifications" USING btree ("identifier","value");
