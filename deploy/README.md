# API deployment

This directory contains the deployment assets for `apps/api` and assumes the backend will be exposed at `https://pyq-api.auenkr.com`.

## Files

- `Dockerfile.api`: builds the Node API image with `pnpm`
- `docker-compose.api.yml`: runs the API container
- `.env.api.example`: production environment template
- `Caddyfile`: optional TLS reverse proxy config for `pyq-api.auenkr.com`

## 1. Prepare the server

Install Docker and Docker Compose on the host, then place this repo on the server.

Create the production env file:

```bash
cd deploy
cp .env.api.example .env.api
```

Edit `.env.api` and set:

- `DATABASE_URL` to your production Postgres instance
- `JWT_SECRET` to a strong random value
- `BETTER_AUTH_URL=https://pyq-api.auenkr.com/auth`
- `BREVO_API_KEY` and the selected LLM provider key

## 2. Start the API

From `deploy/`:

```bash
docker compose -f docker-compose.api.yml up -d --build
```

The API will listen on port `4000` inside the container and on the host.

## 3. Put the domain in front of it

Point DNS for `pyq-api.auenkr.com` to your server.

If you use Caddy on the same Docker network, you can use the included `Caddyfile`:

```caddyfile
pyq-api.auenkr.com {
	reverse_proxy api:4000
}
```

Caddy will handle HTTPS automatically once DNS is in place.

## 4. Health checks

After deploy, verify:

- `https://pyq-api.auenkr.com/health`
- `https://pyq-api.auenkr.com/health/config`

## 5. Database migrations

Run migrations before first production traffic:

```bash
docker compose -f docker-compose.api.yml run --rm api pnpm --filter @pyq/db migrate
```

That runs against the same `DATABASE_URL` defined in `.env.api`.

## Mobile app configuration

To make the app use the deployed backend, set:

```bash
EXPO_PUBLIC_API_BASE_URL=https://pyq-api.auenkr.com
```

That is the only app-side change required. The mobile code now derives:

- tRPC endpoint: `https://pyq-api.auenkr.com/trpc`
- auth endpoint: `https://pyq-api.auenkr.com/auth`

## Notes

- `TRUSTED_ORIGINS` should include `exp://**` and `pyq://**` for Expo/native auth redirects.
- Keep `API_HOST=0.0.0.0` inside Docker.
- If you already have a reverse proxy, route `pyq-api.auenkr.com` to port `4000` instead of using the sample `Caddyfile`.
