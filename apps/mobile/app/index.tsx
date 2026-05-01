import { router } from "expo-router";
import { useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import { trpc } from "@pyq/api-client";
import { AppButton } from "../src/components/AppButton";
import { LogoButton } from "../src/components/LogoButton";
import { Screen } from "../src/components/Screen";
import { TextField } from "../src/components/TextField";
import { authClient } from "../src/lib/auth";
import { getAuthErrorMessage } from "../src/lib/auth-errors";
import { getPostSignInRoute, validateLoginForm } from "../src/lib/auth-flow";
import { useAppTheme } from "../src/theme/colors";

export default function LoginScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [signingIn, setSigningIn] = useState(false);
  const { data: sessionData, refetch: refetchSession } = authClient.useSession();
  const { colors } = useAppTheme();
  const me = trpc.auth.me.useQuery(undefined, {
    enabled: Boolean(sessionData),
    retry: false
  });

  useEffect(() => {
    if (sessionData && me.data) {
      router.replace(getPostSignInRoute(me.data.role));
    }
  }, [me.data, sessionData]);

  useEffect(() => {
    if (me.error) {
      setErrorMessage("Your session has expired. Sign in again.");
      void authClient.signOut();
      void refetchSession();
    }
  }, [me.error, refetchSession]);

  async function handleSignIn() {
    if (signingIn) return;

    setErrorMessage(null);
    const validationError = validateLoginForm(email, password);
    if (validationError) {
      setErrorMessage(validationError);
      return;
    }

    setSigningIn(true);
    try {
      const result = await authClient.signIn.email({
        email,
        password
      });

      if (result.error) {
        setErrorMessage(getAuthErrorMessage("signIn", result.error));
        return;
      }

      await refetchSession();
    } finally {
      setSigningIn(false);
    }
  }

  return (
    <Screen contentStyle={styles.screen}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.keyboard}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <LogoButton />
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.text }]}>Sign in</Text>
            <Text style={[styles.subtitle, { color: colors.mutedText }]}>Continue to your papers.</Text>
          </View>
          <TextField label="Email" placeholder="Email" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" returnKeyType="next" />
          <TextField label="Password" placeholder="Password" value={password} onChangeText={setPassword} secureTextEntry returnKeyType="done" />
          {errorMessage ? <Text style={[styles.error, { color: colors.danger }]}>{errorMessage}</Text> : null}
          <AppButton title={signingIn ? "Signing in..." : "Sign in"} disabled={signingIn} onPress={() => void handleSignIn()} />
          <AppButton title="Forgot password" variant="secondary" disabled={signingIn} onPress={() => router.push("/profile/forgot-password")} />
          <AppButton title="Create account" variant="ghost" disabled={signingIn} onPress={() => router.push("/auth/signup")} />
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    padding: 0
  },
  keyboard: {
    flex: 1
  },
  container: {
    flex: 1,
    gap: 16,
    justifyContent: "center",
    padding: 24
  },
  header: {
    gap: 4
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    textAlign: "left"
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22
  },
  error: {
    fontWeight: "600"
  }
});
