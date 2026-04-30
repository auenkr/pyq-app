# PYQ App

Bun monorepo for an Expo React Native PYQ practice app with a Bun/tRPC backend, Drizzle, PostgreSQL, Better Auth email/password authentication, swappable Gemma extraction/storage services, and mobile tests.

## Setup

```bash
bun install
cp .env.example .env
docker compose up -d postgres
bun run db:generate
bun run db:migrate
bun run dev:api
bun run dev:mobile
```

Client users can sign up from the app. Admin users are not created from the mobile app; create or promote admin accounts directly in the database by setting `users.role = 'admin'`.

Authentication runs through Better Auth on `/auth`. Existing users are migrated into Better Auth credential accounts by the `0003_better_auth.sql` migration.

Question extraction uses TanStack AI with the Gemini adapter. Set `GOOGLE_API_KEY` and `QUESTION_EXTRACTION_MODEL` in `.env`; valid model ids depend on your Google API key. In this project, `gemma-4-31b-it` works, while `gemma-4-27b-it` does not and is automatically remapped.

## Tests

Backend and package tests are colocated with implementation files using `*.test.ts`.

```bash
bun run test:api
bun run test:mobile
```

Mobile E2E flows are in `e2e/` and intended for Maestro local execution once an Expo build/device target is available.
