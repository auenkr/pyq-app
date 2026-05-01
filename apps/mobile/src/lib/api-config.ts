const defaultApiBaseUrl = "http://localhost:4000";

function normalizeBaseUrl(value: string) {
  return value.replace(/\/$/, "");
}

const configuredApiBaseUrl = process.env.EXPO_PUBLIC_API_BASE_URL
  ?? process.env.EXPO_PUBLIC_API_URL?.replace(/\/trpc$/, "")
  ?? defaultApiBaseUrl;

export const apiBaseUrl = normalizeBaseUrl(configuredApiBaseUrl);
export const trpcApiUrl = `${apiBaseUrl}/trpc`;
