import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text } from "react-native";
import { AppButton } from "../../src/components/AppButton";
import { Screen } from "../../src/components/Screen";
import { TextField } from "../../src/components/TextField";
import { authClient } from "../../src/lib/auth";
import { getAuthErrorMessage } from "../../src/lib/auth-errors";
import { createSignupRedirect, validateSignupForm } from "../../src/lib/auth-flow";
import { useAppTheme } from "../../src/theme/colors";

export default function SignupScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const { colors } = useAppTheme();

  async function handleSignUp() {
    setErrorMessage(null);
    const validationError = validateSignupForm(email, password, confirmPassword);
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const name = normalizedEmail.split("@")[0] ?? normalizedEmail;
    const result = await authClient.signUp.email({
      email: normalizedEmail,
      password,
      name
    });

    if (result.error) {
      setErrorMessage(getAuthErrorMessage("signUp", result.error));
      return;
    }

    router.replace(createSignupRedirect(normalizedEmail));
  }

  return (
    <Screen contentStyle={styles.container}>
      <Text style={[styles.title, { color: colors.text }]}>Create account</Text>
      <Text style={[styles.subtitle, { color: colors.mutedText }]}>Use email and password to create your account.</Text>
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
