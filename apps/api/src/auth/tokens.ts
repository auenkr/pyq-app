import { config } from "../config";

export function createRandomToken() {
  return crypto.randomUUID() + "." + crypto.randomUUID();
}

export async function hashToken(token: string) {
  const data = new TextEncoder().encode(`${config.jwtSecret}:${token}`);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest)).map((byte) => byte.toString(16).padStart(2, "0")).join("");
}

export function sessionExpiry(days = 30) {
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + days);
  return expiresAt;
}
