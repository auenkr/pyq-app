import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createTrpcClient, trpc } from "@pyq/api-client";
import { PropsWithChildren, useEffect, useMemo, useState } from "react";
import { useSessionStore } from "../stores/sessionStore";

const apiUrl = process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:4000/trpc";

export function ApiProvider({ children }: PropsWithChildren) {
  const [queryClient] = useState(() => new QueryClient());
  const token = useSessionStore((state) => state.token);
  const hydrateSession = useSessionStore((state) => state.hydrateSession);
  const trpcClient = useMemo(() => createTrpcClient(apiUrl, () => token), [token]);

  useEffect(() => {
    void hydrateSession();
  }, [hydrateSession]);

  return (
    <trpc.Provider client={trpcClient} queryClient={queryClient}>
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    </trpc.Provider>
  );
}
