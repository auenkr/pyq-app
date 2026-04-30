import { createTRPCReact, httpBatchLink } from "@trpc/react-query";
import type { AppRouter } from "@pyq/api/src/router";

export const trpc = createTRPCReact<AppRouter>();

type TrpcHeaders = Record<string, string | string[] | undefined>;

export function createTrpcClient(apiUrl: string, getHeaders: () => TrpcHeaders | undefined) {
  return trpc.createClient({
    links: [
      httpBatchLink({
        url: apiUrl,
        headers() {
          return getHeaders() ?? {};
        }
      })
    ]
  });
}
