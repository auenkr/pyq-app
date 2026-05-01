import { router } from "expo-router";
import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useQueryClient } from "@tanstack/react-query";
import { AppButton } from "../../src/components/AppButton";
import { SegmentedControl } from "../../src/components/SegmentedControl";
import { Screen } from "../../src/components/Screen";
import { TextField } from "../../src/components/TextField";
import { authClient } from "../../src/lib/auth";
import { type ThemePreference, useAppTheme } from "../../src/theme/colors";

export default function ProfileScreen() {
  const { data: sessionData, refetch } = authClient.useSession();
  const queryClient = useQueryClient();
  const { colors, preference, setPreference } = useAppTheme();
  const [name, setName] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const user = sessionData?.user;

  useEffect(() => {
    if (user?.name) setName(user.name);
  }, [user?.name]);

  async function handleSaveProfile() {
    if (!name.trim()) {
      setErrorMessage("Name is required.");
      return;
    }

    setSaving(true);
    setMessage(null);
    setErrorMessage(null);
    try {
      const result = await authClient.updateUser({
        name: name.trim()
      });

      if (result.error) {
        setErrorMessage(result.error.message ?? "Unable to update profile.");
        return;
      }

      await refetch();
      setMessage("Profile updated.");
    } finally {
      setSaving(false);
    }
  }

  async function handleLogout() {
    await authClient.signOut();
    await refetch();
    queryClient.clear();
    router.replace("/");
  }

  async function handleThemeChange(nextPreference: ThemePreference) {
    await setPreference(nextPreference);
  }

  return (
    <Screen scroll contentStyle={styles.container}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Profile</Text>
        <Text style={[styles.subtitle, { color: colors.mutedText }]}>Manage your account details. Email is fixed and cannot be changed.</Text>
      </View>

      <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Account</Text>
        <TextField label="Name" value={name} onChangeText={setName} />
        <TextField label="Email" value={user?.email ?? ""} editable={false} />
        <AppButton title={saving ? "Saving..." : "Save profile"} disabled={saving} onPress={() => void handleSaveProfile()} />
      </View>

      <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Security</Text>
        <Text style={[styles.helper, { color: colors.mutedText }]}>Password reset now lives on its own screen.</Text>
        <AppButton title="Forgot password" variant="secondary" onPress={() => router.push("/profile/forgot-password")} />
        <AppButton title="Logout" variant="secondary" onPress={() => void handleLogout()} />
      </View>

      <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Appearance</Text>
        <Text style={[styles.helper, { color: colors.mutedText }]}>Choose how the app theme should behave.</Text>
        <SegmentedControl
          value={preference}
          onChange={(value) => void handleThemeChange(value)}
          options={[
            { label: "System", value: "system" },
            { label: "Light", value: "light" },
            { label: "Dark", value: "dark" }
          ]}
        />
      </View>

      {message ? <Text style={[styles.message, { color: colors.success }]}>{message}</Text> : null}
      {errorMessage ? <Text style={[styles.message, { color: colors.danger }]}>{errorMessage}</Text> : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { gap: 16, paddingBottom: 36 },
  header: { gap: 6 },
  title: { fontSize: 28, fontWeight: "800" },
  subtitle: { fontSize: 15, lineHeight: 22 },
  panel: { borderRadius: 8, borderWidth: 1, gap: 12, padding: 16 },
  sectionTitle: { fontSize: 18, fontWeight: "800" },
  helper: { fontSize: 14, lineHeight: 20 },
  message: { fontSize: 14, fontWeight: "600" }
});
