const INVALID_PASSWORD_HASH_MESSAGE = "Invalid password hash";

function createAuthJsonError(status: number, code: string, message: string) {
  return new Response(JSON.stringify({ code, message }), {
    status,
    headers: {
      "content-type": "application/json"
    }
  });
}

export function normalizeAuthHandlerError(req: Request, error: unknown) {
  const path = new URL(req.url).pathname.replace(/^\/auth/, "");

  if (path === "/sign-in/email" && error instanceof Error && error.message === INVALID_PASSWORD_HASH_MESSAGE) {
    return createAuthJsonError(401, "INVALID_EMAIL_OR_PASSWORD", "Incorrect email or password.");
  }

  return null;
}
