import { useEffect, useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { AppButton } from "../../src/components/AppButton";
import { Screen } from "../../src/components/Screen";
import { TextField } from "../../src/components/TextField";
import { authClient } from "../../src/lib/auth";
import { getAuthErrorMessage } from "../../src/lib/auth-errors";
import { validatePasswordReset, validatePasswordResetRequest } from "../../src/lib/auth-flow";
import { useAppTheme } from "../../src/theme/colors";

export default function ForgotPasswordScreen() {
  const { data: sessionData } = authClient.useSession();
  const { colors } = useAppTheme();
  const [otpEmail, setOtpEmail] = useState("");
  const [otpCode, setOtpCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [resettingPassword, setResettingPassword] = useState(false);
  const [otpRequested, setOtpRequested] = useState(false);
  const email = sessionData?.user.email ?? "";

  useEffect(() => {
    if (email) setOtpEmail(email);
  }, [email]);

  async function handleSendOtp() {
    const validationError = validatePasswordResetRequest(otpEmail);
    if (validationError) {
      setErrorMessage(validationError);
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
        setErrorMessage(getAuthErrorMessage("requestPasswordReset", result.error));
        return;
      }

      setOtpRequested(true);
      setMessage("OTP sent to your email.");
    } finally {
      setSendingOtp(false);
    }
  }

  async function handleResetPassword() {
    const validationError = validatePasswordReset(otpEmail, otpCode, newPassword, confirmPassword);
    if (validationError) {
      setErrorMessage(validationError);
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
        setErrorMessage(getAuthErrorMessage("resetPassword", result.error));
        return;
      }

      setOtpCode("");
      setNewPassword("");
      setConfirmPassword("");
      setOtpRequested(false);
      setMessage("Password updated.");
    } finally {
      setResettingPassword(false);
    }
  }

  return (
    <Screen scroll contentStyle={styles.container}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: colors.text }]}>Forgot password</Text>
        <Text style={[styles.subtitle, { color: colors.mutedText }]}>Request an OTP, then set a new password.</Text>
      </View>

      <View style={[styles.panel, { backgroundColor: colors.surface, borderColor: colors.border }]}>
        <TextField
          label="Email"
          value={otpEmail}
          editable={!sessionData?.user}
          onChangeText={setOtpEmail}
          autoCapitalize="none"
          keyboardType="email-address"
        />
        {!otpRequested ? (
          <AppButton title={sendingOtp ? "Sending OTP..." : "Send OTP"} disabled={sendingOtp || !otpEmail.trim()} onPress={() => void handleSendOtp()} />
        ) : (
          <>
            <TextField label="OTP code" value={otpCode} onChangeText={setOtpCode} keyboardType="number-pad" />
            <TextField label="New password" value={newPassword} onChangeText={setNewPassword} secureTextEntry />
            <TextField label="Re-enter new password" value={confirmPassword} onChangeText={setConfirmPassword} secureTextEntry />
            <AppButton title={resettingPassword ? "Resetting..." : "Reset password"} disabled={resettingPassword} onPress={() => void handleResetPassword()} />
          </>
        )}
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
  message: { fontSize: 14, fontWeight: "600" }
});
