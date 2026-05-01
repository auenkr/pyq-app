import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text } from "react-native";
import { signupFormSchema } from "@pyq/shared";
import { AppButton } from "../../src/components/AppButton";
import { Screen } from "../../src/components/Screen";
import { TextField } from "../../src/components/TextField";
import { authClient } from "../../src/lib/auth";
import { getAuthErrorMessage } from "../../src/lib/auth-errors";
import { useAppTheme } from "../../src/theme/colors";

export default function SignupScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const { colors } = useAppTheme();

  async function handleSignUp() {
    setErrorMessage(null);
    const parsed = signupFormSchema.safeParse({
      email,
      password,
      confirmPassword
    });

    if (!parsed.success) {
      setErrorMessage(parsed.error.issues[0]?.message ?? "Please enter valid account details");
      return;
    }

    const name = parsed.data.email.split("@")[0]?.trim() || parsed.data.email.trim();
    const result = await authClient.signUp.email({
      email: parsed.data.email,
      password: parsed.data.password,
      name
    });

    if (result.error) {
      setErrorMessage(getAuthErrorMessage("signUp", result.error));
      return;
    }

    router.replace({
      pathname: "/auth/verify-email",
      params: { email: parsed.data.email }
    });
  }

  return (
    <Screen contentStyle={styles.container}>
      <Text style={[styles.title, { color: colors.text }]}>Create account</Text>
      <Text style={[styles.subtitle, { color: colors.mutedText }]}>Sign up with email and password.</Text>
      <TextField label="Email" placeholder="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
      <TextField label="Password" placeholder="Password" value={password} onChangeText={setPassword} secureTextEntry />
      <TextField label="Confirm password" placeholder="Confirm password" value={confirmPassword} onChangeText={setConfirmPassword} secureTextEntry />
      {errorMessage ? <Text style={[styles.error, { color: colors.danger }]}>{errorMessage}</Text> : null}
      <AppButton title="Create account" onPress={() => void handleSignUp()} />
      <AppButton title="Back to sign in" variant="secondary" onPress={() => router.replace("/")} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center" },
  title: { fontSize: 24, fontWeight: "700" },
  subtitle: { fontSize: 15, lineHeight: 22 },
  error: { fontWeight: "600" }
});
