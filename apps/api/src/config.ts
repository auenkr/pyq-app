export const supportedModelProviders = ["google", "groq"] as const;
export type ModelProvider = typeof supportedModelProviders[number];

const DEFAULT_MODEL_PROVIDER: ModelProvider = "groq";
const DEFAULT_GOOGLE_MODEL = "gemini-2.5-flash-lite";
const DEFAULT_GROQ_MODEL = "meta-llama/llama-4-scout-17b-16e-instruct";

export function resolveModelProvider(provider = process.env.MODEL_PROVIDER): ModelProvider {
  const trimmedProvider = provider?.trim().toLowerCase();

  if (trimmedProvider === "groq" || trimmedProvider === "google") {
    return trimmedProvider;
  }

  return DEFAULT_MODEL_PROVIDER;
}

export function defaultModelNameForProvider(provider: ModelProvider) {
  return provider === "groq" ? DEFAULT_GROQ_MODEL : DEFAULT_GOOGLE_MODEL;
}

function normalizeOptionalEnv(value?: string) {
  const trimmed = value?.trim();

  if (!trimmed || trimmed === "undefined" || trimmed === "null") {
    return "";
  }

  return trimmed;
}

export function resolveQuestionExtractionModel(
  provider = resolveModelProvider(),
  model = process.env.QUESTION_EXTRACTION_MODEL
) {
  const trimmedModel = normalizeOptionalEnv(model);

  if (!trimmedModel) {
    const legacyModelName = normalizeOptionalEnv(process.env.MODEL_NAME);
    return legacyModelName || defaultModelNameForProvider(provider);
  }

  return trimmedModel;
}

export function resolveApiKeySource(provider: ModelProvider) {
  if (provider === "groq") {
    return process.env.GROQ_API_KEY ? "GROQ_API_KEY" : "missing";
  }

  if (process.env.GOOGLE_API_KEY) return "GOOGLE_API_KEY";
  if (process.env.GEMINI_API_KEY) return "GEMINI_API_KEY";
  return "missing";
}

function resolveTrustedOrigins(origins: string): string[] {
  if (origins.length === 0) {
    return [
      "exp://**",
      "pyq://**",
      "http://localhost:*",
      "http://127.0.0.1:*"
    ];
  }

  return origins
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean);
}

const questionExtractionProvider = resolveModelProvider();
const rawTrustedOrigins = process.env.TRUSTED_ORIGINS ?? process.env.TRUESTED_ORIGINS ?? "";

export const config = {
  apiHost: process.env.API_HOST ?? "0.0.0.0",
  apiPort: Number(process.env.API_PORT ?? 4000),
  jwtSecret: process.env.JWT_SECRET ?? "dev-secret",
  betterAuthUrl: process.env.BETTER_AUTH_URL ?? `http://localhost:${process.env.API_PORT ?? 4000}/auth`,
  brevoApiKey: process.env.BREVO_API_KEY ?? "",
  brevoFromEmail: process.env.BREVO_FROM_EMAIL ?? "no-reply@example.com",
  brevoFromName: process.env.BREVO_FROM_NAME ?? "PYQ App",
  questionExtractionProvider,
  googleApiKey: process.env.GOOGLE_API_KEY ?? process.env.GEMINI_API_KEY ?? "",
  groqApiKey: process.env.GROQ_API_KEY ?? "",
  questionExtractionApiKeySource: resolveApiKeySource(questionExtractionProvider),
  questionExtractionModel: resolveQuestionExtractionModel(questionExtractionProvider),
  trustedOrigins: resolveTrustedOrigins(rawTrustedOrigins),
};
