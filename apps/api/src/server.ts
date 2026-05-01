import { serve } from "@hono/node-server";
import { Hono } from "hono";
import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { auth } from "./auth/auth";
import { normalizeAuthHandlerError } from "./auth/error";
import { config } from "./config";
import { appRouter } from "./router";
import { createContext } from "./trpc/context";

function requestLabel(req: Request) {
  const url = new URL(req.url);
  return `${req.method} ${url.pathname}${url.search}`;
}

function logRequestComplete(req: Request, status: number, startedAt: number) {
  const durationMs = Math.round(performance.now() - startedAt);
  console.info(`[api] ${requestLabel(req)} -> ${status} ${durationMs}ms`);
}

const app = new Hono();

app.use("*", async (c, next) => {
  if (c.req.method === "OPTIONS") {
    return new Response(null, {
      headers: corsHeaders,
      status: 204
    });
  }

  const startedAt = performance.now();

  try {
    await next();
    for (const [key, value] of Object.entries(corsHeaders)) {
      c.res.headers.set(key, value);
    }
    logRequestComplete(c.req.raw, c.res.status, startedAt);
  } catch (error) {
    console.error(`[api] ${requestLabel(c.req.raw)} -> 500`, error);
    throw error;
  }
});

app.get("/health", () => Response.json({ ok: true }));

app.get("/health/config", () =>
  Response.json({
    ok: true,
    questionExtractionProvider: config.questionExtractionProvider,
    questionExtractionModel: config.questionExtractionModel,
    rawModelProvider: process.env.MODEL_PROVIDER ?? null,
    rawModelName: process.env.QUESTION_EXTRACTION_MODEL ?? null,
    questionExtractionApiKeySource: config.questionExtractionApiKeySource,
    hasQuestionExtractionApiKey: config.questionExtractionProvider === "groq"
      ? Boolean(config.groqApiKey)
      : Boolean(config.googleApiKey)
  })
);

async function handleAuth(req: Request) {
  try {
    return await auth.handler(req);
  } catch (error) {
    const normalizedResponse = normalizeAuthHandlerError(req, error);
    if (!normalizedResponse) throw error;
    return normalizedResponse;
  }
}

app.all("/auth", (c) => handleAuth(c.req.raw));
app.all("/auth/*", (c) => handleAuth(c.req.raw));

app.all("/trpc", (c) =>
  fetchRequestHandler({
    endpoint: "/trpc",
    req: c.req.raw,
    router: appRouter,
    createContext: () => createContext(c.req.raw)
  })
);

app.all("/trpc/*", (c) =>
  fetchRequestHandler({
    endpoint: "/trpc",
    req: c.req.raw,
    router: appRouter,
    createContext: () => createContext(c.req.raw)
  })
);

app.notFound(() => new Response("Not found", { headers: corsHeaders, status: 404 }));

app.onError((error, c) => {
  console.error(`[api] ${requestLabel(c.req.raw)} -> 500`, error);
  return new Response("Internal server error", { headers: corsHeaders, status: 500 });
});

const corsHeaders = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET,POST,OPTIONS",
  "access-control-allow-headers": "content-type,authorization,cookie"
};

serve({
  fetch: app.fetch,
  hostname: config.apiHost,
  port: config.apiPort
});

console.info(`API listening on http://${config.apiHost}:${config.apiPort}`);
