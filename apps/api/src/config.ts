export const config = {
  apiPort: Number(process.env.API_PORT ?? 4000),
  jwtSecret: process.env.JWT_SECRET ?? "dev-secret",
  appBaseUrl: process.env.APP_BASE_URL ?? "http://localhost:8081",
  emailProvider: process.env.EMAIL_PROVIDER ?? "brevo",
  brevoApiKey: process.env.BREVO_API_KEY ?? "",
  brevoFromEmail: process.env.BREVO_FROM_EMAIL ?? "no-reply@example.com",
  brevoFromName: process.env.BREVO_FROM_NAME ?? "PYQ App",
  googleApiKey: process.env.GOOGLE_API_KEY || process.env.GEMINI_API_KEY || "",
  googleApiKeySource: process.env.GOOGLE_API_KEY ? "GOOGLE_API_KEY" : process.env.GEMINI_API_KEY ? "GEMINI_API_KEY" : "missing",
  questionExtractionModel: process.env.QUESTION_EXTRACTION_MODEL ?? "gemma-4-31b-it",
  uploadDir: process.env.UPLOAD_DIR ?? "uploads"
};

console.log(config);
