import { loginInputSchema, signupFormSchema, type UserRole } from "@pyq/shared";

export function getPostSignInRoute(role: UserRole) {
  return role === "admin" ? "/admin" : "/practice";
}

export function validateLoginForm(email: string, password: string) {
  const parsed = loginInputSchema.safeParse({ email, password });
  return parsed.success ? null : (parsed.error.issues[0]?.message ?? "Please enter a valid email and password");
}

export function validateSignupForm(email: string, password: string, confirmPassword: string) {
  const parsed = signupFormSchema.safeParse({ email, password, confirmPassword });
  return parsed.success ? null : (parsed.error.issues[0]?.message ?? "Please enter valid account details");
}

export function createSignupRedirect(email: string) {
  return {
    pathname: "/auth/verify-email" as const,
    params: { email }
  };
}

export function validatePasswordResetRequest(email: string) {
  return email.trim() ? null : "Email is required.";
}

export function validatePasswordReset(email: string, otpCode: string, newPassword: string, confirmPassword: string) {
  if (!email.trim() || !otpCode.trim() || !newPassword.trim() || !confirmPassword.trim()) {
    return "Email, OTP, new password, and confirm password are required.";
  }

  if (newPassword !== confirmPassword) {
    return "New password and confirm password must match.";
  }

  return null;
}

export function validateProfileName(name: string) {
  return name.trim() ? null : "Name is required.";
}
