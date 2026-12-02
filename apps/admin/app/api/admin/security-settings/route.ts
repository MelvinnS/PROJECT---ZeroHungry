import { z } from "zod";
import { createSupabaseServerClient } from "@/server/supabase/server";
import { requireAal2, requirePermission } from "@/server/auth/guard";
import { adminTryWriteAuditLog } from "@/server/supabase/admin";
import {
  apiError,
  apiOk,
  parseJsonBody,
  withAdminHandler,
} from "@/server/http";

const updateSchema = z.object({
  require2FAForAllAdmins: z.boolean(),
});

export const PATCH = withAdminHandler(async (request) => {
  const ctx = await requirePermission("peran:kelola");
  await requireAal2();
  const body = await parseJsonBody(request, updateSchema);

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase
    .from("admin_security_settings")
    .update({
      require_2fa_for_all_admins: body.require2FAForAllAdmins,
      updated_by: ctx.userId,
      updated_at: new Date().toISOString(),
    })
    .eq("id", 1);

  if (error) {
    return apiError(
      500,
      "UPDATE_FAILED",
      "Gagal memperbarui kebijakan keamanan global."
    );
  }

  void adminTryWriteAuditLog({
    actorId: ctx.userId,
    actorName: ctx.name,
    actorRole: ctx.rbacRole,
    action: "Mengubah kebijakan wajib 2FA seluruh admin",
    targetType: "system",
    targetId: "admin_security_settings",
    targetLabel: "Kebijakan 2FA Global",
    afterSnapshot: { require2FAForAllAdmins: body.require2FAForAllAdmins },
  });

  return apiOk({
    require2FAForAllAdmins: body.require2FAForAllAdmins,
  });
});
