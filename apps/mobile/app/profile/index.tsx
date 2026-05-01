import { router } from "expo-router";
import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { AppButton } from "../../src/components/AppButton";
import { Screen } from "../../src/components/Screen";
import { TextField } from "../../src/components/TextField";
import { authClient } from "../../src/lib/auth";
import { useAppTheme } from "../../src/theme/colors";

export default function ProfileScreen() {
  const { data: sessionData, refetch } = authClient.useSession();
  const { colors } = useAppTheme();
  const [name, setName] = useState("");
  const [otpEmail, setOtpEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [resettingPassword, setResettingPassword] = useState(false);
  const user = sessionData?.user;

  useEffect(() => {
    if (user?.name) setName(user.name);
    if (user?.email) setOtpEmail(user.email);
  }, [user?.email, user?.name]);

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

  async function handleSendOtp() {
    if (!otpEmail.trim()) {
      setErrorMessage("Email is required.");
      return;
    }

    setSendingOtp(true);
    setMessage(null);
    setErrorMessage(null);
    try {
      const result = await authClient.emailOtp.requestPasswordReset({
        email: otpEmail.trim()
      });

      if (result.error) {
        setErrorMessage(result.error.message ?? "Unable to send OTP.");
        return;
      }

      setMessage("OTP sent to your email.");
    } finally {
      setSendingOtp(false);
    }
  }

  async function handleResetPassword() {
    if (!otpEmail.trim() || !otpCode.trim() || !newPassword.trim()) {
      setErrorMessage("Email, OTP, and new password are required.");
      return;
    }

    setResettingPassword(true);
    setMessage(null);
    setErrorMessage(null);
    try {
      const result = await authClient.emailOtp.resetPassword({
        email: otpEmail.trim(),
        otp: otpCode.trim(),
        password: newPassword
      });

      if (result.error) {
        setErrorMessage(result.error.message ?? "Unable to reset password.");
        return;
      }

      setOtpCode("");
      setNewPassword("");
      setMessage("Password updated.");
    } finally {
      setResettingPassword(false);
    }
  }

  async function handleLogout() {
    await authClient.signOut();
    router.replace("/");
  }

  return (
    <Screen scroll contentStyle={styles.container}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Profile</Text>
        <Text style={[styles.subtitle, { color: colors.mutedText }]}>Manage your account, reset password with OTP, and sign out.</Text>
      </View>

      <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Account</Text>
        <TextField label="Name" value={name} onChangeText={setName} />
        <TextField label="Email" value={user?.email ?? ""} editable={false} />
        <AppButton title={saving ? "Saving..." : "Save profile"} disabled={saving} onPress={() => void handleSaveProfile()} />
      </View>

      <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <Text style={[styles.sectionTitle, { color: colors.text }]}>Forgot password</Text>
        <Text style={[styles.helper, { color: colors.mutedText }]}>Send an OTP to your email, then use it here to set a new password.</Text>
        <TextField label="Email" value={otpEmail} onChangeText={setOtpEmail} autoCapitalize="none" keyboardType="email-address" />
        <AppButton title={sendingOtp ? "Sending OTP..." : "Send OTP"} disabled={sendingOtp} onPress={() => void handleSendOtp()} />
        <TextField label="OTP code" value={otpCode} onChangeText={setOtpCode} keyboardType="number-pad" />
        <TextField label="New password" value={newPassword} onChangeText={setNewPassword} secureTextEntry />
        <AppButton title={resettingPassword ? "Resetting..." : "Reset password"} disabled={resettingPassword} onPress={() => void handleResetPassword()} />
      </View>

      {message ? <Text style={[styles.message, { color: colors.success }]}>{message}</Text> : null}
      {errorMessage ? <Text style={[styles.message, { color: colors.danger }]}>{errorMessage}</Text> : null}

      <AppButton title="Logout" variant="ghost" onPress={() => void handleLogout()} />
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
