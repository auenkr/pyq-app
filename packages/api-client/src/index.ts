import { createTRPCReact, httpBatchLink } from "@trpc/react-query";
import type { AppRouter } from "@pyq/api/src/router";

export const trpc = createTRPCReact<AppRouter>();

export function createTrpcClient(apiUrl: string, getToken: () => string | null) {
  return trpc.createClient({
    links: [
      httpBatchLink({
        url: apiUrl,
        headers() {
          const token = getToken();
          return token ? { authorization: `Bearer ${token}` } : {};
        }
      })
    ]
  });
}
