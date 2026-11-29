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

  const phoneClean = values.phone.replace(/[\s-]/g, "");
  if (!/^(\+62|62|08)[0-9]{8,13}$/.test(phoneClean)) {
    errors.phone = "Gunakan nomor Indonesia yang valid (mis. +6281234567890).";
  }

  if (values.bio.length > 160) {
    errors.bio = "Bio singkat maksimal 160 karakter.";
  }

  return errors;
}

export interface PasswordStrengthResult {
  score: number; // 0..4
  label: "Sangat Lemah" | "Lemah" | "Sedang" | "Kuat";
  hasMinLength: boolean;
  hasUppercase: boolean;
  hasNumber: boolean;
}

export function evaluatePasswordStrength(
  password: string
): PasswordStrengthResult {
  const hasMinLength = password.length >= 8;
  const hasUppercase = /[A-Z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSymbol = /[^A-Za-z0-9]/.test(password);

  let score = 0;
  if (hasMinLength) score += 1;
  if (hasUppercase) score += 1;
  if (hasNumber) score += 1;
  if (hasSymbol || password.length >= 12) score += 1;

  const label =
    score <= 1
      ? "Sangat Lemah"
      : score === 2
      ? "Lemah"
      : score === 3
      ? "Sedang"
      : "Kuat";

  return { score, label, hasMinLength, hasUppercase, hasNumber };
}

export function validatePasswordChange(input: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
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

  const strength = evaluatePasswordStrength(input.newPassword);
  if (!strength.hasMinLength || !strength.hasUppercase || !strength.hasNumber) {
    errors.newPassword =
      "Minimal 8 karakter, mengandung huruf besar dan angka.";
  }

  if (input.newPassword !== input.confirmPassword) {
    errors.confirmPassword = "Konfirmasi kata sandi tidak cocok.";
  }

  return errors;
}
