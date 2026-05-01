import { router, useLocalSearchParams } from "expo-router";
import { StyleSheet, Text, View } from "react-native";
import { AppButton } from "../../src/components/AppButton";
import { Screen } from "../../src/components/Screen";
import { useAppTheme } from "../../src/theme/colors";

export default function VerifyEmailScreen() {
  const params = useLocalSearchParams<{ email?: string }>();
  const { colors } = useAppTheme();
  const email = typeof params.email === "string" ? params.email : "";

  return (
    <Screen contentStyle={styles.container}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Verify your email</Text>
        <Text style={[styles.subtitle, { color: colors.mutedText }]}>
          A verification link has been sent{email ? ` to ${email}` : ""}. Verify that link, then sign in again.
        </Text>
      </View>
      <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.body, { color: colors.text }]}>Once the email is verified, use the button below to return to the sign-in screen.</Text>
        <AppButton title="Back to sign in" onPress={() => router.replace("/")} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center" },
  header: { gap: 6 },
  title: { fontSize: 28, fontWeight: "800" },
  subtitle: { fontSize: 15, lineHeight: 22 },
  panel: { borderRadius: 8, borderWidth: 1, gap: 12, padding: 16 },
  body: { fontSize: 15, lineHeight: 22 }
});
