# PYQ App

Bun monorepo for an Expo React Native PYQ practice app with a Bun/tRPC backend, Drizzle, PostgreSQL, Docker Compose, role-based auth, swappable email/Gemma extraction/storage services, and mobile tests.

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

Question extraction uses TanStack AI with the Gemini adapter. Set `GOOGLE_API_KEY` and `QUESTION_EXTRACTION_MODEL` in `.env`; the default model value is configurable so you can point it at the Gemma/Gemini model available to your Google API key.

## Tests

Backend and package tests are colocated with implementation files using `*.test.ts`.

```bash
bun run test:api
bun run test:mobile
```

Mobile E2E flows are in `e2e/` and intended for Maestro local execution once an Expo build/device target is available.
