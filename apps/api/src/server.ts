import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { config } from "./config";
import { appRouter } from "./router";
import { createContext } from "./trpc/context";

Bun.serve({
  port: config.apiPort,
  async fetch(req) {
    if (req.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    const url = new URL(req.url);
    if (url.pathname === "/health") {
      return Response.json({ ok: true });
    }

    if (url.pathname === "/health/config") {
      return Response.json({
        ok: true,
        questionExtractionModel: config.questionExtractionModel,
        googleApiKeySource: config.googleApiKeySource,
        hasGoogleApiKey: Boolean(config.googleApiKey)
      });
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
      return response;
    }

    return new Response("Not found", { status: 404, headers: corsHeaders });
  }
});

const corsHeaders = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET,POST,OPTIONS",
  "access-control-allow-headers": "content-type,authorization"
};

console.info(`API listening on http://localhost:${config.apiPort}`);
