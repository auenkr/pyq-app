import { useColorScheme } from "react-native";

export type AppTheme = ReturnType<typeof useAppTheme>;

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

export function useAppTheme() {
  const scheme = useColorScheme();
  const colors = scheme === "dark" ? dark : light;
  return {
    scheme: scheme ?? "light",
    colors
  };
}
