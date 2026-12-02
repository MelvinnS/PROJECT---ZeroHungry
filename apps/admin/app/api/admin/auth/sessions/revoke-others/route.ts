import { z } from "zod";
import { createSupabaseServerClient } from "@/server/supabase/server";
import { requireAdmin } from "@/server/auth/guard";
import {
  adminSignOutAllSessions,
  adminTryWriteAuditLog,
} from "@/server/supabase/admin";
import {
  apiError,
  apiOk,
  parseJsonBody,
  withAdminHandler,
} from "@/server/http";

const revokeSchema = z.object({
  scope: z.enum(["others", "global"]).default("others"),
});

export const POST = withAdminHandler(async (request) => {
  const ctx = await requireAdmin();
  let scope: "others" | "global" = "others";
  try {
    const parsed = await parseJsonBody(request, revokeSchema);
    scope = parsed.scope;
  } catch {
    scope = "others";
  }

  if (scope === "global") {
    const { error } = await adminSignOutAllSessions(ctx.userId);
    if (error) {
      return apiError(500, "REVOKE_FAILED", "Gagal mengeluarkan seluruh sesi.");
    }
  } else {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.signOut({ scope: "others" });
    if (error) {
      return apiError(
        500,
        "REVOKE_FAILED",
        "Gagal mengeluarkan sesi pada perangkat lain."
      );
    }
  }

  void adminTryWriteAuditLog({
    actorId: ctx.userId,
    actorName: ctx.name,
    actorRole: ctx.rbacRole,
    action:
      scope === "global"
        ? "Keluar dari semua perangkat (global)"
        : "Keluar dari semua perangkat lain",
    targetType: "auth",
    targetId: ctx.userId,
    targetLabel: ctx.email,
  });

  return apiOk({ revoked: true, scope });
});
