import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ApiProvider } from "../src/lib/api";
import { SettingsButton } from "../src/components/SettingsButton";
import { ThemeProvider, useAppTheme } from "../src/theme/colors";

function RootNavigator() {
  const { colors, scheme } = useAppTheme();

  return (
    <>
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
        <Stack.Screen name="auth/verify-email" options={{ title: "Verify email" }} />
        <Stack.Screen name="auth/verified" options={{ title: "Email verified" }} />
        <Stack.Screen name="admin/index" options={{ title: "Workspace", headerRight: () => <SettingsButton /> }} />
        <Stack.Screen name="admin/import" options={{ title: "Import paper" }} />
        <Stack.Screen name="admin/drafts" options={{ title: "Draft papers" }} />
        <Stack.Screen name="admin/drafts/[id]" options={{ title: "Edit draft" }} />
        <Stack.Screen name="admin/draft-questions/[id]" options={{ title: "Question workspace" }} />
        <Stack.Screen name="admin/published" options={{ title: "Published papers" }} />
        <Stack.Screen name="admin/published/[id]" options={{ title: "Published paper" }} />
        <Stack.Screen name="profile/index" options={{ title: "Profile" }} />
        <Stack.Screen name="profile/forgot-password" options={{ title: "Forgot password" }} />
        <Stack.Screen name="practice/index" options={{ title: "Practice", headerRight: () => <SettingsButton /> }} />
        <Stack.Screen name="practice/test" options={{ title: "Test" }} />
        <Stack.Screen name="practice/result" options={{ title: "Result" }} />
      </Stack>
      <StatusBar style={scheme === "dark" ? "light" : "dark"} />
    </>
  );
}

export default function RootLayout() {
  return (
    <ApiProvider>
      <ThemeProvider>
        <RootNavigator />
      </ThemeProvider>
    </ApiProvider>
  );
}
