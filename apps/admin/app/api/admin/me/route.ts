import { cookies } from "next/headers";
import { createSupabaseServerClient } from "@/server/supabase/server";
import { requireAdmin } from "@/server/auth/guard";
import {
  STEP_UP_COOKIE_NAME,
  verifySignedStepUpToken,
} from "@/server/auth/crypto";
import { getDerivedStepUpSigningSecret } from "@/server/supabase/admin";
import { apiOk, withAdminHandler } from "@/server/http";
import { ROLE_PERMISSION_MATRIX } from "@/lib/rbac";

export const GET = withAdminHandler(async () => {
  const ctx = await requireAdmin();
  const supabase = await createSupabaseServerClient();

  const [{ data: permRows }, { data: secSettings }, { data: factorsData }, { data: aalData }] =
    await Promise.all([
      supabase
        .from("admin_role_permissions")
        .select("permission")
        .eq("rbac_role", ctx.rbacRole),
      supabase
        .from("admin_security_settings")
        .select("require_2fa_for_all_admins, idle_timeout_minutes")
        .eq("id", 1)
        .maybeSingle(),
      supabase.auth.mfa.listFactors(),
      supabase.auth.mfa.getAuthenticatorAssuranceLevel(),
    ]);

  const permissions =
    permRows && permRows.length > 0
      ? permRows.map((r) => r.permission)
      : [...(ROLE_PERMISSION_MATRIX[ctx.rbacRole] ?? [])];

  const verifiedTotp =
    factorsData?.totp?.filter((f) => f.status === "verified") ?? [];

  let stepUpExpiresAt: number | null = null;
  try {
    const cookieStore = await cookies();
    const rawStepUp = cookieStore.get(STEP_UP_COOKIE_NAME)?.value;
    stepUpExpiresAt = verifySignedStepUpToken(
      rawStepUp,
      ctx.userId,
      getDerivedStepUpSigningSecret()
    );
  } catch {
    stepUpExpiresAt = null;
  }

  return apiOk({
    userId: ctx.userId,
    email: ctx.email,
    displayName: ctx.name,
    rbacRole: ctx.rbacRole,
    permissions,
    twoFactorEnabled: verifiedTotp.length > 0,
    aal: aalData?.currentLevel ?? "aal1",
    require2FAForAllAdmins: secSettings?.require_2fa_for_all_admins ?? true,
    idleTimeoutMinutes: secSettings?.idle_timeout_minutes ?? 30,
    stepUpExpiresAt,
  });
});
