import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createTrpcClient, trpc } from "@pyq/api-client";
import { PropsWithChildren, useMemo, useState } from "react";
import { authClient } from "./auth";
import { trpcApiUrl } from "./api-config";

export function ApiProvider({ children }: PropsWithChildren) {
  const [queryClient] = useState(() => new QueryClient({
    defaultOptions: {
      queries: {
        retry: false
      }
    }
  }));
  const trpcClient = useMemo(() => createTrpcClient(trpcApiUrl, () => {
    const cookie = authClient.getCookie();
    return cookie ? { cookie } : {};
  }), []);

  return (
    <trpc.Provider client={trpcClient} queryClient={queryClient}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </trpc.Provider>
  );
}
