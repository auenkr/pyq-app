import { router, useLocalSearchParams } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { AppButton } from "../../src/components/AppButton";
import { Screen } from "../../src/components/Screen";
import { useAppTheme } from "../../src/theme/colors";

export default function VerifiedScreen() {
  const params = useLocalSearchParams<{ error?: string }>();
  const { colors } = useAppTheme();
  const error = typeof params.error === "string" ? params.error : "";
  const success = !error;

  return (
    <Screen contentStyle={styles.container}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>{success ? "Email verified" : "Verification failed"}</Text>
        <Text style={[styles.subtitle, { color: success ? colors.mutedText : colors.danger }]}>
          {success ? "Your account is verified. Sign in again to continue." : "This verification link is invalid or expired. Request a fresh one by signing in again."}
        </Text>
      </View>
      <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <AppButton title="Go to sign in" onPress={() => router.replace("/")} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center" },
  header: { gap: 6 },
  title: { fontSize: 28, fontWeight: "800" },
  subtitle: { fontSize: 15, lineHeight: 22 },
  panel: { borderRadius: 8, borderWidth: 1, gap: 12, padding: 16 }
});
