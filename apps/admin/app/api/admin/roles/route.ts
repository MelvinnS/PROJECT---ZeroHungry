import { cookies } from "next/headers";
import { z } from "zod";
import { createSupabaseServerClient } from "@/server/supabase/server";
import {
  requireAal2,
  requirePermission,
  requireStepUp,
} from "@/server/auth/guard";
import { STEP_UP_COOKIE_NAME } from "@/server/auth/crypto";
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
import { RBAC_ROLES, type RbacRole } from "@/lib/rbac";

const updateAdminRoleSchema = z.object({
  targetUserId: z.string().uuid("ID akun admin tidak valid."),
  rbacRole: z.enum([
    "Super Admin",
    "Kurator Resep",
    "Verifikator Mitra",
    "Editor Konten",
    "Analis",
    "Hanya-Lihat",
  ]),
  isActive: z.boolean().optional(),
  require2fa: z.boolean().optional(),
});

export const GET = withAdminHandler(async () => {
  await requirePermission("peran:kelola");
  const supabase = await createSupabaseServerClient();

  const { data: rows, error } = await supabase
    .from("admin_users")
    .select("user_id, rbac_role, unit, is_active, require_2fa, updated_at")
    .order("created_at", { ascending: true });

  if (error) {
    return apiError(500, "FETCH_FAILED", "Gagal memuat daftar akun admin.");
  }

  const userIds = (rows ?? []).map((r) => r.user_id);
  const { data: profiles } =
    userIds.length > 0
      ? await supabase
          .from("profiles")
          .select("id, nama, email, last_active_at")
          .in("id", userIds)
      : { data: [] };

  const profileMap = new Map((profiles ?? []).map((p) => [p.id, p]));
  const items = (rows ?? []).map((r) => {
    const p = profileMap.get(r.user_id);
    return {
      userId: r.user_id,
      nama: p?.nama || "Admin Sirkula",
      email: p?.email || "",
      rbacRole: r.rbac_role as RbacRole,
      unit: r.unit,
      isActive: r.is_active,
      require2fa: r.require_2fa,
      updatedAt: r.updated_at,
    };
  });

  return apiOk({ items, roles: RBAC_ROLES });
});

export const PATCH = withAdminHandler(async (request) => {
  const ctx = await requirePermission("peran:kelola");
  await requireAal2();

  const cookieStore = await cookies();
  const stepUpRaw = cookieStore.get(STEP_UP_COOKIE_NAME)?.value;
  await requireStepUp(stepUpRaw, getDerivedStepUpSigningSecret());

  const body = await parseJsonBody(request, updateAdminRoleSchema);
  const supabase = await createSupabaseServerClient();

  const { data: prev } = await supabase
    .from("admin_users")
    .select("rbac_role, is_active, require_2fa")
    .eq("user_id", body.targetUserId)
    .maybeSingle();

  // Cegah Super Admin menonaktifkan atau menurunkan peran dirinya sendiri bila satu-satunya Super Admin
  if (
    body.targetUserId === ctx.userId &&
    (body.rbacRole !== "Super Admin" || body.isActive === false)
  ) {
    return apiError(
      400,
      "SELF_LOCKOUT_PREVENTED",
      "Anda tidak dapat menurunkan peran atau menonaktifkan akun Super Admin Anda sendiri."
    );
  }

  const updatePayload: {
    rbac_role: RbacRole;
    is_active?: boolean;
    require_2fa?: boolean;
  } = {
    rbac_role: body.rbacRole,
  };
  if (typeof body.isActive === "boolean") updatePayload.is_active = body.isActive;
  if (typeof body.require2fa === "boolean")
    updatePayload.require_2fa = body.require2fa;

  const { error } = await supabase
    .from("admin_users")
    .update(updatePayload)
    .eq("user_id", body.targetUserId);

  if (error) {
    return apiError(500, "UPDATE_FAILED", "Gagal memperbarui peran akun admin.");
  }

  void adminTryWriteAuditLog({
    actorId: ctx.userId,
    actorName: ctx.name,
    actorRole: ctx.rbacRole,
    action: "Mengubah peran/status akun admin",
    targetType: "rbac",
    targetId: body.targetUserId,
    targetLabel: body.targetUserId,
    beforeSnapshot: prev ?? null,
    afterSnapshot: updatePayload,
  });

  return apiOk({ updated: true });
});
