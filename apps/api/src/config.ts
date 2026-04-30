// const DEFAULT_QUESTION_EXTRACTION_MODEL = "gemma-4-26b-a4b-it";
const DEFAULT_QUESTION_EXTRACTION_MODEL = "gemini-flash-lite-latest";

export function resolveQuestionExtractionModel(model = process.env.QUESTION_EXTRACTION_MODEL) {
  const trimmedModel = model?.trim();
  console.log("model", model, "\n\ntrimmedModel", trimmedModel);

  if (!trimmedModel) {
    return DEFAULT_QUESTION_EXTRACTION_MODEL;
  }

  return trimmedModel;
}

export const config = {
  apiHost: process.env.API_HOST ?? "0.0.0.0",
  apiPort: Number(process.env.API_PORT ?? 4000),
  jwtSecret: process.env.JWT_SECRET ?? "dev-secret",
  appBaseUrl: process.env.APP_BASE_URL ?? "http://localhost:8081",
  betterAuthUrl: process.env.BETTER_AUTH_URL ?? `http://localhost:${process.env.API_PORT ?? 4000}/auth`,
  emailProvider: process.env.EMAIL_PROVIDER ?? "brevo",
  brevoApiKey: process.env.BREVO_API_KEY ?? "",
  brevoFromEmail: process.env.BREVO_FROM_EMAIL ?? "no-reply@example.com",
  brevoFromName: process.env.BREVO_FROM_NAME ?? "PYQ App",
  googleApiKey: process.env.GOOGLE_API_KEY || process.env.GEMINI_API_KEY || "",
  googleApiKeySource: process.env.GOOGLE_API_KEY ? "GOOGLE_API_KEY" : process.env.GEMINI_API_KEY ? "GEMINI_API_KEY" : "missing",
  questionExtractionModel: resolveQuestionExtractionModel(),
  uploadDir: process.env.UPLOAD_DIR ?? "uploads"
};
