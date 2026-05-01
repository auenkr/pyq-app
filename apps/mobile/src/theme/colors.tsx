import * as SecureStore from "expo-secure-store";
import { createContext, useContext, useEffect, useMemo, useState, type PropsWithChildren } from "react";
import { useColorScheme } from "react-native";

export type ThemePreference = "system" | "light" | "dark";

const THEME_PREFERENCE_STORAGE_KEY = "theme-preference";

const light = {
  background: "#f8fafc",
  surface: "#ffffff",
  surfaceMuted: "#f1f5f9",
  text: "#0f172a",
  mutedText: "#64748b",
  border: "#d7dde8",
  primary: "#2563eb",
  primaryText: "#ffffff",
  danger: "#b42318",
  success: "#15803d",
  successBg: "#dcfce7",
  warningBg: "#fff7ed"
};

const dark = {
  background: "#0b1120",
  surface: "#111827",
  surfaceMuted: "#1f2937",
  text: "#f8fafc",
  mutedText: "#94a3b8",
  border: "#334155",
  primary: "#60a5fa",
  primaryText: "#07111f",
  danger: "#fca5a5",
  success: "#86efac",
  successBg: "#143322",
  warningBg: "#2b2116"
};

type ThemeContextValue = {
  preference: ThemePreference;
  setPreference: (preference: ThemePreference) => Promise<void>;
  scheme: "light" | "dark";
  colors: typeof light;
  ready: boolean;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export type AppTheme = ReturnType<typeof useAppTheme>;

export function ThemeProvider({ children }: PropsWithChildren) {
  const systemScheme = useColorScheme();
  const [preference, setPreferenceState] = useState<ThemePreference>("system");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let active = true;

    async function loadPreference() {
      const stored = await SecureStore.getItemAsync(THEME_PREFERENCE_STORAGE_KEY);
      if (!active) return;

      if (stored === "light" || stored === "dark" || stored === "system") {
        setPreferenceState(stored);
      }

      setReady(true);
    }

    void loadPreference();
    return () => {
      active = false;
    };
  }, []);

  const scheme = preference === "system"
    ? systemScheme === "dark" ? "dark" : "light"
    : preference;

  const value = useMemo<ThemeContextValue>(() => ({
    preference,
    async setPreference(nextPreference: ThemePreference) {
      setPreferenceState(nextPreference);
      await SecureStore.setItemAsync(THEME_PREFERENCE_STORAGE_KEY, nextPreference);
    },
    scheme,
    colors: scheme === "dark" ? dark : light,
    ready
  }), [preference, ready, scheme]);

  return (
    <ThemeContext.Provider value={value}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useAppTheme() {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useAppTheme must be used inside ThemeProvider");
  }

  return context;
}
