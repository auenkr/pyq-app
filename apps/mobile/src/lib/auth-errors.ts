type AuthErrorLike = {
  code?: string;
  message?: string | null;
} | null | undefined;

const defaultMessages = {
  signIn: "Unable to sign in.",
  signUp: "Unable to create account.",
  requestPasswordReset: "Unable to send OTP.",
  resetPassword: "Unable to reset password."
} as const;

export function getAuthErrorMessage(action: keyof typeof defaultMessages, error: AuthErrorLike) {
  switch (error?.code) {
    case "INVALID_EMAIL":
    case "INVALID_PASSWORD":
    case "INVALID_EMAIL_OR_PASSWORD":
    case "CREDENTIAL_ACCOUNT_NOT_FOUND":
      return "Incorrect email or password.";
    case "EMAIL_NOT_VERIFIED":
      return "Your email is not verified. A verification link has been sent again. Verify it, then sign in.";
    case "USER_ALREADY_EXISTS":
    case "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL":
      return "An account with this email already exists. Sign in or use a different email.";
    case "PASSWORD_TOO_SHORT":
      return "Choose a longer password.";
    case "PASSWORD_TOO_LONG":
      return "Choose a shorter password.";
    case "TOO_MANY_ATTEMPTS":
      return "Too many attempts. Wait a few minutes and try again.";
    case "INVALID_OTP":
      return "The OTP code is incorrect.";
    case "OTP_EXPIRED":
      return "This OTP has expired. Request a new one.";
    default:
      return error?.message ?? defaultMessages[action];
  }
}
