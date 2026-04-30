import { router } from "expo-router";
import { useEffect, useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import { trpc } from "@pyq/api-client";
import { AppButton } from "../src/components/AppButton";
import { LogoButton } from "../src/components/LogoButton";
import { Screen } from "../src/components/Screen";
import { TextField } from "../src/components/TextField";
import { useSessionStore } from "../src/stores/sessionStore";
import { useAppTheme } from "../src/theme/colors";

export default function LoginScreen() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const setSession = useSessionStore((state) => state.setSession);
  const clearSession = useSessionStore((state) => state.clearSession);
  const token = useSessionStore((state) => state.token);
  const hydrated = useSessionStore((state) => state.hydrated);
  const { colors } = useAppTheme();
  const me = trpc.auth.me.useQuery(undefined, {
    enabled: hydrated && Boolean(token),
    retry: false
  });
  const login = trpc.auth.login.useMutation({
    onSuccess(data) {
      setSession(data.token, data.user);
      router.replace(data.user.role === "admin" ? "/admin" : "/practice");
    }
  });

  useEffect(() => {
    if (me.data) {
      router.replace(me.data.role === "admin" ? "/admin" : "/practice");
    }
  }, [me.data]);

  useEffect(() => {
    if (me.error) {
      clearSession();
    }
  }, [clearSession, me.error]);

  return (
    <Screen contentStyle={styles.screen}>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.keyboard}>
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <LogoButton />
          <View style={styles.header}>
            <Text style={[styles.title, { color: colors.text }]}>Sign in</Text>
            <Text style={[styles.subtitle, { color: colors.mutedText }]}>Continue your exam practice.</Text>
          </View>
          <TextField label="Username" placeholder="Username" value={username} onChangeText={setUsername} autoCapitalize="none" returnKeyType="next" />
          <TextField label="Password" placeholder="Password" value={password} onChangeText={setPassword} secureTextEntry returnKeyType="done" />
          {login.error ? <Text style={[styles.error, { color: colors.danger }]}>{login.error.message}</Text> : null}
          <AppButton title="Sign in" onPress={() => login.mutate({ username, password })} />
          <AppButton title="Create account" variant="ghost" onPress={() => router.push("/auth/signup")} />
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
