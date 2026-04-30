import { create } from "zustand";
import * as SecureStore from "expo-secure-store";

export type SessionUser = {
  id: string;
  username: string;
  email: string;
  role: "admin" | "client";
};

type SessionState = {
  token: string | null;
  user: SessionUser | null;
  hydrated: boolean;
  setSession: (token: string, user: SessionUser) => void;
  clearSession: () => void;
  hydrateSession: () => Promise<void>;
};

const sessionKey = "pyq-session";

export const useSessionStore = create<SessionState>((set) => ({
  token: null,
  user: null,
  hydrated: false,
  setSession: (token, user) => {
    set({ token, user });
    void SecureStore.setItemAsync(sessionKey, JSON.stringify({ token, user }));
  },
  clearSession: () => {
    set({ token: null, user: null });
    void SecureStore.deleteItemAsync(sessionKey);
  },
  hydrateSession: async () => {
    const raw = await SecureStore.getItemAsync(sessionKey);
    if (!raw) {
      set({ hydrated: true });
      return;
    }

    try {
      const parsed = JSON.parse(raw) as { token?: string; user?: SessionUser };
      if (parsed.token && parsed.user) {
        set({ token: parsed.token, user: parsed.user, hydrated: true });
        return;
      }
    } catch {
      await SecureStore.deleteItemAsync(sessionKey);
    }

    set({ token: null, user: null, hydrated: true });
  }
}));
