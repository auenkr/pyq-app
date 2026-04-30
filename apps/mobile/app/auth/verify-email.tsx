import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text } from "react-native";
import { trpc } from "@pyq/api-client";
import { AppButton } from "../../src/components/AppButton";
import { Screen } from "../../src/components/Screen";
import { TextField } from "../../src/components/TextField";
import { useAppTheme } from "../../src/theme/colors";

export default function VerifyEmailScreen() {
  const [token, setToken] = useState("");
  const { colors } = useAppTheme();
  const verify = trpc.auth.verifyEmail.useMutation({
    onSuccess: () => router.replace("/")
  });

  return (
    <Screen contentStyle={styles.container}>
      <Text style={[styles.title, { color: colors.text }]}>Verify email</Text>
      <Text style={[styles.subtitle, { color: colors.mutedText }]}>Enter the verification token from your signup email.</Text>
      <TextField label="Verification token" placeholder="Verification token" value={token} onChangeText={setToken} autoCapitalize="none" />
      {verify.error ? <Text style={[styles.error, { color: colors.danger }]}>{verify.error.message}</Text> : null}
      <AppButton title="Verify email" onPress={() => verify.mutate({ token })} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center" },
  title: { fontSize: 24, fontWeight: "700" },
  subtitle: { fontSize: 15, lineHeight: 22 },
  error: { fontWeight: "600" }
});
