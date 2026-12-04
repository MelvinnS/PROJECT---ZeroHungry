export type RolePengguna = "rumah_tangga" | "usaha" | "admin";
export type TipeUsaha = "UMKM" | "Petani";

export interface Profil {
  id: string;
  nama: string;
  role: RolePengguna;
  is_super_admin?: boolean;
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
 * Memeriksa apakah path mengarah ke area admin.
 */
export function isAdminRoutePath(path: string | null | undefined): boolean {
  if (typeof path !== "string") return false;
  return (
    path === "/dashboard/admin" ||
    path.startsWith("/dashboard/admin/") ||
    path === "/admin" ||
    path.startsWith("/admin/")
  );
}

/**
 * Menentukan tujuan redirect pasca-login yang aman sesuai peran pengguna
 * tanpa memicu loop redirect antara area user dan area admin.
 */
export function getPostAuthRedirect(
  role: RolePengguna,
  nextUrl: string | null | undefined
): string {
  if (role === "admin") {
    return sanitizeAdminNext(nextUrl);
  }
  const safeNext = sanitizeNext(nextUrl);
  if (isAdminRoutePath(safeNext)) {
    return "/dashboard";
  }
  return safeNext;
}

/**
 * Menerjemahkan kode error dari /auth/callback menjadi pesan ramah Bahasa Indonesia.
 */
export function getCallbackErrorMessage(
  errorCode: string | null | undefined
): string | null {
  if (!errorCode || typeof errorCode !== "string") return null;
  const normalized = errorCode.trim().toLowerCase();
  if (!normalized) return null;

  if (
    normalized === "link_expired" ||
    normalized === "otp_expired" ||
    normalized === "access_denied"
  ) {
    return "Tautan konfirmasi sudah kedaluwarsa atau pernah digunakan. Silakan masuk atau daftar ulang.";
  }

  if (normalized === "auth_callback_failed") {
    return "Gagal memverifikasi sesi konfirmasi. Silakan masuk kembali dengan email dan kata sandi Anda.";
  }

  return "Tautan autentikasi tidak valid. Silakan coba masuk kembali.";
}

/**
 * Menerjemahkan pesan error dari Supabase Auth menjadi pesan Bahasa Indonesia yang ramah pengguna.
 */
export function terjemahAuthError(error: unknown): string {
  if (!error) return "Terjadi kesalahan. Coba lagi.";

  let rawMsg = "";
  let rawCode = "";
  if (typeof error === "string") {
    rawMsg = error.toLowerCase();
  } else if (typeof error === "object" && error !== null) {
    const errObj = error as {
      message?: string;
      error_description?: string;
      code?: string;
    };
    rawMsg = (errObj.message || errObj.error_description || "").toLowerCase();
    rawCode = (errObj.code || "").toLowerCase();
  }

  const combined = `${rawCode} ${rawMsg}`;

  if (
    combined.includes("invalid login credentials") ||
    combined.includes("invalid credentials") ||
    combined.includes("invalid_grant")
  ) {
    return "Email atau kata sandi salah.";
  }

  if (
    combined.includes("already registered") ||
    combined.includes("user already exists") ||
    combined.includes("already in use") ||
    combined.includes("user_already_exists")
  ) {
    return "Email ini sudah terdaftar. Silakan masuk.";
  }

  if (
    combined.includes("email_address_invalid") ||
    (combined.includes("email address") && combined.includes("invalid")) ||
    combined.includes("unable to validate email")
  ) {
    return "Alamat email tidak valid atau tidak didukung. Gunakan alamat email aktif yang benar.";
  }

  if (
    combined.includes("password should be at least") ||
    combined.includes("weak_password") ||
    combined.includes("weak password") ||
    combined.includes("password is too short")
  ) {
    return "Kata sandi terlalu lemah. Gunakan minimal 8 karakter.";
  }

  if (
    combined.includes("over_email_send_rate_limit") ||
    combined.includes("email rate limit")
  ) {
    return "Batas pengiriman email konfirmasi tercapai. Tunggu beberapa saat lalu coba lagi.";
  }

  if (
    combined.includes("rate limit") ||
    combined.includes("too many") ||
    combined.includes("over_request_rate_limit")
  ) {
    return "Terlalu banyak percobaan. Tunggu beberapa saat lalu coba lagi.";
  }

  if (
    combined.includes("email_not_confirmed") ||
    combined.includes("email not confirmed") ||
    combined.includes("not confirmed")
  ) {
    return "Email belum dikonfirmasi. Periksa kotak masuk atau folder spam Anda.";
  }

  if (
    combined.includes("signup_disabled") ||
    combined.includes("signups not allowed")
  ) {
    return "Pendaftaran akun baru sedang dinonaktifkan sementara.";
  }

  if (
    combined.includes("user_banned") ||
    combined.includes("user is banned")
  ) {
    return "Akun ini sedang ditangguhkan. Hubungi administrator.";
  }

  if (
    combined.includes("otp_expired") ||
    combined.includes("token has expired")
  ) {
    return "Tautan konfirmasi sudah kedaluwarsa. Silakan minta tautan baru.";
  }

  if (
    combined.includes("failed to fetch") ||
    combined.includes("networkerror") ||
    combined.includes("network request failed") ||
    combined.includes("load failed") ||
    combined.includes("econnrefused") ||
    combined.includes("timeout")
  ) {
    return "Gangguan koneksi jaringan. Periksa internet Anda lalu coba lagi.";
  }

  return "Terjadi kesalahan. Coba lagi.";
}
