import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createTrpcClient, trpc } from "@pyq/api-client";
import { PropsWithChildren, useMemo, useState } from "react";
import { authClient } from "./auth";

const apiUrl = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:4000/trpc";

export function ApiProvider({ children }: PropsWithChildren) {
  const [queryClient] = useState(() => new QueryClient());
  const trpcClient = useMemo(() => createTrpcClient(apiUrl, () => {
    const cookie = authClient.getCookie();
    return cookie ? { cookie } : {};
  }), []);

  return (
    <trpc.Provider client={trpcClient} queryClient={queryClient}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </trpc.Provider>
  );
}
