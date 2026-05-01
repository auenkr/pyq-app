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

Bun.serve({
  hostname: config.apiHost,
  port: config.apiPort,
  async fetch(req) {
    const startedAt = performance.now();

    try {
      if (req.method === "OPTIONS") {
        const response = new Response(null, { headers: corsHeaders });
        logRequestComplete(req, response.status, startedAt);
        return response;
      }

      const url = new URL(req.url);
      if (url.pathname === "/health") {
        const response = Response.json({ ok: true });
        logRequestComplete(req, response.status, startedAt);
        return response;
      }

      if (url.pathname === "/health/config") {
        const response = Response.json({
          ok: true,
          questionExtractionProvider: config.questionExtractionProvider,
          questionExtractionModel: config.questionExtractionModel,
          rawModelProvider: process.env.MODEL_PROVIDER ?? null,
          rawModelName: process.env.MODEL_NAME ?? process.env.QUESTION_EXTRACTION_MODEL ?? null,
          questionExtractionApiKeySource: config.questionExtractionApiKeySource,
          hasQuestionExtractionApiKey: config.questionExtractionProvider === "groq"
            ? Boolean(config.groqApiKey)
            : Boolean(config.googleApiKey)
        });
        logRequestComplete(req, response.status, startedAt);
        return response;
      }

      if (url.pathname.startsWith("/auth")) {
        let response: Response;

        try {
          response = await auth.handler(req);
        } catch (error) {
          const normalizedResponse = normalizeAuthHandlerError(req, error);
          if (!normalizedResponse) throw error;
          response = normalizedResponse;
        }

        for (const [key, value] of Object.entries(corsHeaders)) {
          response.headers.set(key, value);
        }

        logRequestComplete(req, response.status, startedAt);
        return response;
      }

      if (url.pathname.startsWith("/trpc")) {
        const response = await fetchRequestHandler({
          endpoint: "/trpc",
          req,
          router: appRouter,
          createContext: () => createContext(req)
        });

        for (const [key, value] of Object.entries(corsHeaders)) {
          response.headers.set(key, value);
        }

        logRequestComplete(req, response.status, startedAt);
        return response;
      }

      const response = new Response("Not found", { status: 404, headers: corsHeaders });
      logRequestComplete(req, response.status, startedAt);
      return response;
    } catch (error) {
      console.error(`[api] ${requestLabel(req)} -> 500`, error);
      const response = new Response("Internal server error", { status: 500, headers: corsHeaders });
      logRequestComplete(req, response.status, startedAt);
      return response;
    }
  }
});

const corsHeaders = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET,POST,OPTIONS",
  "access-control-allow-headers": "content-type,authorization,cookie"
};

console.info(`API listening on http://${config.apiHost}:${config.apiPort}`);
