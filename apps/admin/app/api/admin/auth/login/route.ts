import { z } from "zod";
import { createSupabaseServerClient } from "@/server/supabase/server";
import {
  checkLoginRateLimit,
  clearLoginFailures,
  recordLoginFailure,
} from "@/server/auth/rate-limit";
import {
  apiError,
  apiOk,
  parseJsonBody,
  withAdminHandler,
} from "@/server/http";
import { adminTryWriteAuditLog } from "@/server/supabase/admin";

const loginSchema = z.object({
  email: z.string().email("Format email tidak valid.").max(180),
  password: z.string().min(1, "Kata sandi wajib diisi.").max(200),
});

const GENERIC_AUTH_ERR = "Email, kata sandi, atau hak akses tidak valid.";

function extractClientIp(request: Request): string {
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]?.trim() || "unknown";
  return request.headers.get("x-real-ip")?.trim() || "unknown";
}

export const POST = withAdminHandler(async (request) => {
  const { email, password } = await parseJsonBody(request, loginSchema);
  const ip = extractClientIp(request);

  const limit = checkLoginRateLimit(email, ip);
  if (!limit.allowed) {
    return apiError(
      429,
      "RATE_LIMITED",
      "Terlalu banyak percobaan masuk yang gagal. Silakan coba kembali beberapa menit lagi."
    );
  }

  const supabase = await createSupabaseServerClient();
  const { data: signInData, error: signInError } =
    await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

  if (signInError || !signInData.user) {
    recordLoginFailure(email, ip);
    return apiError(401, "INVALID_CREDENTIALS", GENERIC_AUTH_ERR);
  }

  const userId = signInData.user.id;
  const [{ data: profile }, { data: adminRow }, { data: secSettings }] =
    await Promise.all([
      supabase
        .from("profiles")
        .select("role, status_akun, nama")
        .eq("id", userId)
        .maybeSingle(),
      supabase
        .from("admin_users")
        .select("rbac_role, is_active, require_2fa")
        .eq("user_id", userId)
        .maybeSingle(),
      supabase
        .from("admin_security_settings")
        .select("require_2fa_for_all_admins")
        .eq("id", 1)
        .maybeSingle(),
    ]);

  if (
    !profile ||
    profile.role !== "admin" ||
    profile.status_akun !== "aktif" ||
    !adminRow ||
    !adminRow.is_active
  ) {
    await supabase.auth.signOut();
    recordLoginFailure(email, ip);
    return apiError(403, "FORBIDDEN", GENERIC_AUTH_ERR);
  }

  clearLoginFailures(email, ip);

  const { data: aalData } =
    await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  const { data: factorsData } = await supabase.auth.mfa.listFactors();

  const verifiedTotpFactors =
    factorsData?.totp?.filter((f) => f.status === "verified") ?? [];
  const hasVerifiedTotp = verifiedTotpFactors.length > 0;
  const globalRequire2fa = secSettings?.require_2fa_for_all_admins ?? true;
  const mustUse2fa = Boolean(globalRequire2fa || adminRow.require_2fa);

  let step: "totp" | "authenticated" = "authenticated";
  if (hasVerifiedTotp && aalData?.currentLevel !== "aal2") {
    step = "totp";
  } else if (mustUse2fa && !hasVerifiedTotp) {
    // Admin wajib 2FA tetapi belum mendaftarkan TOTP -> arahkan ke langkah TOTP/enroll
    step = "totp";
  }

  void adminTryWriteAuditLog({
    actorId: userId,
    actorName: profile.nama || email,
    actorRole: adminRow.rbac_role,
    action: step === "totp" ? "Masuk admin (menunggu verifikasi 2FA)" : "Masuk admin berhasil",
    targetType: "auth",
    targetId: userId,
    targetLabel: email,
    ipAddress: ip,
    userAgent: request.headers.get("user-agent"),
  });

  return apiOk({
    step,
    enrollRequired: mustUse2fa && !hasVerifiedTotp,
    rbacRole: adminRow.rbac_role,
  });
});
