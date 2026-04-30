import { router } from "expo-router";
import { useState } from "react";
import { StyleSheet, Text } from "react-native";
import { trpc } from "@pyq/api-client";
import { AppButton } from "../../src/components/AppButton";
import { Screen } from "../../src/components/Screen";
import { TextField } from "../../src/components/TextField";
import { useAppTheme } from "../../src/theme/colors";

export default function SignupScreen() {
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const { colors } = useAppTheme();
  const signup = trpc.auth.signup.useMutation({
    onSuccess: () => router.push("/auth/verify-email")
  });

  return (
    <Screen contentStyle={styles.container}>
      <Text style={[styles.title, { color: colors.text }]}>Create account</Text>
      <Text style={[styles.subtitle, { color: colors.mutedText }]}>Verify your email before starting practice.</Text>
      <TextField label="Username" placeholder="Username" value={username} onChangeText={setUsername} autoCapitalize="none" />
      <TextField label="Email" placeholder="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" />
      <TextField label="Password" placeholder="Password" value={password} onChangeText={setPassword} secureTextEntry />
      {signup.error ? <Text style={[styles.error, { color: colors.danger }]}>{signup.error.message}</Text> : null}
      <AppButton title="Create account" onPress={() => signup.mutate({ username, email, password })} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center" },
  title: { fontSize: 24, fontWeight: "700" },
  subtitle: { fontSize: 15, lineHeight: 22 },
  error: { fontWeight: "600" }
});
