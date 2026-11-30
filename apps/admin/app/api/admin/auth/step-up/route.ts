import { cookies } from "next/headers";
import { z } from "zod";
import { createSupabaseServerClient } from "@/server/supabase/server";
import { requireAdmin } from "@/server/auth/guard";
import {
  STEP_UP_COOKIE_NAME,
  STEP_UP_TTL_MS,
  createSignedStepUpToken,
} from "@/server/auth/crypto";
import {
  adminTryWriteAuditLog,
  getDerivedStepUpSigningSecret,
} from "@/server/supabase/admin";
import {
  apiError,
  apiOk,
  parseJsonBody,
  withAdminHandler,
} from "@/server/http";

const stepUpSchema = z.object({
  totpCode: z.string().trim().min(6).max(8).optional(),
  password: z.string().min(1).max(200).optional(),
});

export const POST = withAdminHandler(async (request) => {
  const ctx = await requireAdmin();
  const body = await parseJsonBody(request, stepUpSchema);
  const supabase = await createSupabaseServerClient();

  const { data: factorsData } = await supabase.auth.mfa.listFactors();
  const verifiedTotp =
    factorsData?.totp?.filter((f) => f.status === "verified") ?? [];

  if (verifiedTotp.length > 0) {
    if (!body.totpCode) {
      return apiError(
        400,
        "TOTP_REQUIRED",
        "Masukkan kode 6 digit dari aplikasi autentikator Anda."
      );
    }
    const factor = verifiedTotp[0];
    const { data: challenge, error: chErr } =
      await supabase.auth.mfa.challenge({ factorId: factor.id });
    if (chErr || !challenge) {
      return apiError(400, "TOTP_CHALLENGE_FAILED", "Gagal memulai verifikasi 2FA.");
    }
    const { error: verErr } = await supabase.auth.mfa.verify({
      factorId: factor.id,
      challengeId: challenge.id,
      code: body.totpCode.replace(/\s+/g, ""),
    });
    if (verErr) {
      return apiError(
        400,
        "INVALID_TOTP",
        "Kode autentikator 6 digit tidak sesuai atau sudah kedaluwarsa."
      );
    }
  } else {
    if (!body.password) {
      return apiError(
        400,
        "PASSWORD_REQUIRED",
        "Masukkan kata sandi akun admin Anda untuk verifikasi ulang."
      );
    }
    const { error: reauthErr } = await supabase.auth.signInWithPassword({
      email: ctx.email,
      password: body.password,
    });
    if (reauthErr) {
      return apiError(
        400,
        "INVALID_PASSWORD",
        "Kata sandi verifikasi ulang tidak sesuai."
      );
    }
  }

  const expiresAt = Date.now() + STEP_UP_TTL_MS;
  const signedToken = createSignedStepUpToken(
    ctx.userId,
    expiresAt,
    getDerivedStepUpSigningSecret()
  );

  const cookieStore = await cookies();
  cookieStore.set(STEP_UP_COOKIE_NAME, signedToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: Math.floor(STEP_UP_TTL_MS / 1000),
  });

  void adminTryWriteAuditLog({
    actorId: ctx.userId,
    actorName: ctx.name,
    actorRole: ctx.rbacRole,
    action: "Verifikasi ulang (step-up 5 menit) berhasil",
    targetType: "auth",
    targetId: ctx.userId,
    targetLabel: ctx.email,
  });

  return apiOk({ expiresAt });
});
