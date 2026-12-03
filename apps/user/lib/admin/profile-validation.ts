import { parseAndValidatePhone } from "@/lib/admin/phone-utils";

export interface ProfileFormValues {
  fullName: string;
  displayName: string;
  email: string;
  phone: string;
  unit: string;
  location: string;
  timezone: string;
  language: "id" | "en";
  bio: string;
  avatarUrl: string;
}

export type ProfileFieldErrors = Partial<Record<keyof ProfileFormValues, string>>;

export function validateProfileForm(
  values: ProfileFormValues
): ProfileFieldErrors {
  const errors: ProfileFieldErrors = {};

  if (values.fullName.trim().length < 3) {
    errors.fullName = "Nama lengkap minimal 3 karakter.";
  }

  if (!values.displayName.trim()) {
    errors.displayName = "Nama tampilan wajib diisi.";
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(values.email.trim())) {
    errors.email = "Format email tidak valid.";
  }

  const phoneRes = parseAndValidatePhone(values.phone, "ID");
  if (!phoneRes.valid) {
    errors.phone =
      phoneRes.errorMessage ?? "Nomor telepon tidak valid.";
  }

  if (values.bio.length > 160) {
    errors.bio = "Bio singkat maksimal 160 karakter.";
  }

  return errors;
}

export const COMMON_WEAK_PASSWORDS = new Set([
  "12345678",
  "123456789",
  "1234567890",
  "password",
  "password123",
  "qwerty123",
  "admin123",
  "admin1234",
  "zerohungry",
  "indonesia",
  "rahasia123",
  "iloveyou",
  "letmein123",
  "welcome1",
]);

export interface PasswordStrengthResult {
  score: number; // 0..4
  label: "Sangat Lemah" | "Lemah" | "Sedang" | "Kuat";
  hasMinLength: boolean;
  hasRecommendedLength: boolean;
  isCommonPassword: boolean;
  matchesIdentity: boolean;
  hasUppercase: boolean;
  hasNumber: boolean;
}

export function evaluatePasswordStrength(
  password: string,
  identity?: { fullName?: string; email?: string }
): PasswordStrengthResult {
  const hasMinLength = password.length >= 8;
  const hasRecommendedLength = password.length >= 12;
  const normalized = password.trim().toLowerCase();
  const isCommonPassword = COMMON_WEAK_PASSWORDS.has(normalized);
  const hasUppercase = /[A-Z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSymbol = /[^A-Za-z0-9]/.test(password);

  const emailLocal = identity?.email?.split("@")[0]?.toLowerCase() ?? "";
  const fullNameClean = identity?.fullName?.trim().toLowerCase() ?? "";
  const matchesIdentity = Boolean(
    normalized &&
      ((emailLocal.length >= 3 && normalized.includes(emailLocal)) ||
        (fullNameClean.length >= 3 && normalized.includes(fullNameClean)))
  );

  let score = 0;
  if (hasMinLength) score += 1;
  if (hasRecommendedLength) score += 1;
  if ((hasUppercase && /[a-z]/.test(password)) || hasNumber) score += 1;
  if (password.length >= 16 || hasSymbol) score += 1;
  if (isCommonPassword || matchesIdentity) score = Math.min(score, 1);

  const label =
    score <= 1
      ? "Sangat Lemah"
      : score === 2
      ? "Lemah"
      : score === 3
      ? "Sedang"
      : "Kuat";

  return {
    score,
    label,
    hasMinLength,
    hasRecommendedLength,
    isCommonPassword,
    matchesIdentity,
    hasUppercase,
    hasNumber,
  };
}

export function validatePasswordChange(input: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
  fullName?: string;
  email?: string;
}): {
  currentPassword?: string;
  newPassword?: string;
  confirmPassword?: string;
} {
  const errors: {
    currentPassword?: string;
    newPassword?: string;
    confirmPassword?: string;
  } = {};

  if (!input.currentPassword.trim()) {
    errors.currentPassword = "Kata sandi lama wajib diisi.";
  }

  const strength = evaluatePasswordStrength(input.newPassword, {
    fullName: input.fullName,
    email: input.email,
  });

  if (strength.matchesIdentity) {
    errors.newPassword =
      "Kata sandi tidak boleh sama atau mengandung nama/email akun.";
  } else if (strength.isCommonPassword) {
    errors.newPassword =
      "Kata sandi terlalu umum (NIST 800-63B). Gunakan frasa sandi yang lebih unik.";
  } else if (!strength.hasMinLength) {
    errors.newPassword =
      "Minimal 8 karakter (disarankan frasa sandi 12+ karakter, tanpa syarat simbol wajib).";
  }

  if (input.newPassword !== input.confirmPassword) {
    errors.confirmPassword = "Konfirmasi kata sandi tidak cocok.";
  }

  return errors;
}
