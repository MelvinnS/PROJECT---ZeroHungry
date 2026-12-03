export type RolePengguna = "rumah_tangga" | "usaha" | "admin";
export type TipeUsaha = "UMKM" | "Petani";

export interface Profil {
  id: string;
  nama: string;
  role: RolePengguna;
  tipe_usaha: TipeUsaha | null;
  nama_usaha: string | null;
}

/**
 * Sanitasi parameter redirect 'next' untuk mencegah kerentanan Open Redirect.
 * Hanya menerima path internal yang diawali '/' dan bukan '//'.
 */
export function sanitizeNext(next: string | null | undefined): string {
  if (
    typeof next === "string" &&
    next.startsWith("/") &&
    !next.startsWith("//") &&
    !next.startsWith("/\\")
  ) {
    return next;
  }
  return "/dashboard";
}

/**
 * Sanitasi parameter redirect 'next' khusus login Admin.
 * Hanya mengizinkan path internal di bawah '/dashboard/admin' (selain '/dashboard/admin/403')
 * untuk mencegah Open Redirect maupun pengalihan ke halaman non-admin.
 */
export function sanitizeAdminNext(next: string | null | undefined): string {
  if (
    typeof next === "string" &&
    !next.startsWith("//") &&
    !next.includes("\\") &&
    !next.includes("://") &&
    (next === "/dashboard/admin" || next.startsWith("/dashboard/admin/")) &&
    next !== "/dashboard/admin/403" &&
    !next.startsWith("/dashboard/admin/403/")
  ) {
    return next;
  }
  return "/dashboard/admin";
}

/**
 * Membangun URL callback konfirmasi email/autentikasi menggunakan origin
 * request saat ini secara dinamis (tanpa hardcode localhost atau vercel.app).
 */
export function buildAuthCallbackUrl(
  origin: string | null | undefined,
  nextPath?: string | null
): string | undefined {
  const rawOrigin =
    (typeof origin === "string" && origin.trim()) ||
    process.env.NEXT_PUBLIC_SITE_URL?.trim() ||
    "";

  if (!rawOrigin) return undefined;

  let parsedOrigin: string;
  try {
    parsedOrigin = new URL(rawOrigin).origin;
  } catch {
    return undefined;
  }

  const safeNext = sanitizeNext(nextPath);
  const callbackUrl = new URL("/auth/callback", parsedOrigin);
  callbackUrl.searchParams.set("next", safeNext);
  return callbackUrl.toString();
}

/**
 * Menerjemahkan pesan error dari Supabase Auth menjadi pesan Bahasa Indonesia yang ramah pengguna.
 */
export function terjemahAuthError(error: unknown): string {
  if (!error) return "Terjadi kesalahan. Coba lagi.";

  let rawMsg = "";
  if (typeof error === "string") {
    rawMsg = error.toLowerCase();
  } else if (typeof error === "object" && error !== null) {
    const errObj = error as { message?: string; error_description?: string };
    rawMsg = (errObj.message || errObj.error_description || "").toLowerCase();
  }

  if (
    rawMsg.includes("invalid login credentials") ||
    rawMsg.includes("invalid credentials") ||
    rawMsg.includes("invalid_grant")
  ) {
    return "Email atau kata sandi salah.";
  }

  if (
    rawMsg.includes("already registered") ||
    rawMsg.includes("user already exists") ||
    rawMsg.includes("already in use")
  ) {
    return "Email ini sudah terdaftar. Silakan masuk.";
  }

  if (
    rawMsg.includes("password should be at least") ||
    rawMsg.includes("weak password") ||
    rawMsg.includes("password is too short")
  ) {
    return "Kata sandi minimal 8 karakter.";
  }

  if (
    rawMsg.includes("rate limit") ||
    rawMsg.includes("too many") ||
    rawMsg.includes("over_request_rate_limit")
  ) {
    return "Terlalu banyak percobaan. Coba lagi beberapa saat.";
  }

  if (rawMsg.includes("email not confirmed") || rawMsg.includes("not confirmed")) {
    return "Email belum dikonfirmasi.";
  }

  return "Terjadi kesalahan. Coba lagi.";
}
