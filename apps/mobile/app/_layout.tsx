import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ApiProvider } from "../src/lib/api";
import { useAppTheme } from "../src/theme/colors";

export default function RootLayout() {
  const { colors, scheme } = useAppTheme();

  return (
    <ApiProvider>
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.background },
          headerTintColor: colors.text,
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.background }
        }}
      >
        <Stack.Screen name="index" options={{ title: "PYQ" }} />
        <Stack.Screen name="auth/signup" options={{ title: "Create account" }} />
        <Stack.Screen name="admin/index" options={{ title: "Workspace" }} />
        <Stack.Screen name="admin/import" options={{ title: "Import paper" }} />
        <Stack.Screen name="admin/drafts" options={{ title: "Draft papers" }} />
        <Stack.Screen name="admin/drafts/[id]" options={{ title: "Edit draft" }} />
        <Stack.Screen name="admin/published" options={{ title: "Published papers" }} />
        <Stack.Screen name="admin/published/[id]" options={{ title: "Published paper" }} />
        <Stack.Screen name="profile/index" options={{ title: "Profile" }} />
        <Stack.Screen name="practice/index" options={{ title: "Practice" }} />
        <Stack.Screen name="practice/test" options={{ title: "Test" }} />
        <Stack.Screen name="practice/result" options={{ title: "Result" }} />
      </Stack>
      <StatusBar style={scheme === "dark" ? "light" : "dark"} />
    </ApiProvider>
  );
}
