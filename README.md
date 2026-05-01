# PYQ App

`pnpm` monorepo for an Expo React Native PYQ practice app with a Node/tRPC backend, Drizzle, PostgreSQL, Better Auth email/password authentication, OCR-based question extraction, and mobile tests.

## Setup

```bash
pnpm install
cp .env.example .env
docker compose up -d postgres
pnpm run db:generate
pnpm run db:migrate
pnpm run dev:api
pnpm run dev:mobile
```

Client users can sign up from the app. Admin users are not created from the mobile app; create or promote admin accounts directly in the database by setting `users.role = 'admin'`.

Authentication runs through Better Auth on `/auth`. Existing users are migrated into Better Auth credential accounts by the `0003_better_auth.sql` migration.

Question extraction uses TanStack AI with either the Google Gemini adapter or Groq, selected through `MODEL_PROVIDER`. Set:

- `MODEL_PROVIDER=google` with `GOOGLE_API_KEY`
- `MODEL_PROVIDER=groq` with `GROQ_API_KEY`
- `QUESTION_EXTRACTION_MODEL` for the exact model id to use

Email delivery uses Brevo and requires `BREVO_API_KEY`.

## Build

```bash
pnpm run build
```

This produces the API bundle at `apps/api/dist/server.js`.

## Tests

Backend and package tests are colocated with implementation files using `*.test.ts` and run through Vitest.

```bash
pnpm run test:api
pnpm run test:mobile
```

Mobile E2E flows are in `e2e/` and intended for Maestro local execution once an Expo build/device target is available.

## Production API URL

Set the mobile app environment variable below when you want the app to talk to the deployed backend instead of localhost:

```bash
EXPO_PUBLIC_API_BASE_URL=https://pyq-api.auenkr.com
```

The full API deployment guide and Docker assets are in [deploy/README.md](/Users/golden/github.com/AuenKr/a-temp/pyq-app/deploy/README.md).
