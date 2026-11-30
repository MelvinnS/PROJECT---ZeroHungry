import { z } from "zod";
import { requireAal2, requireAdmin } from "@/server/auth/guard";
import {
  generatePlainRecoveryCodes,
  hashRecoveryCode,
  verifyRecoveryCodeHash,
} from "@/server/auth/crypto";
import {
  adminGetUnusedRecoveryCodes,
  adminMarkRecoveryCodeUsed,
  adminReplaceRecoveryCodes,
  adminTryWriteAuditLog,
} from "@/server/supabase/admin";
import {
  apiError,
  apiOk,
  parseJsonBody,
  withAdminHandler,
} from "@/server/http";

const bodySchema = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("generate"),
  }),
  z.object({
    action: z.literal("verify"),
    code: z.string().min(6, "Kode pemulihan wajib diisi.").max(32),
  }),
]);

export const POST = withAdminHandler(async (request) => {
  const payload = await parseJsonBody(request, bodySchema);

  if (payload.action === "generate") {
    const ctx = await requireAal2();
    const plainCodes = generatePlainRecoveryCodes(10);
    const hashedRows = plainCodes.map((c) => {
      const { salt, codeHash } = hashRecoveryCode(c);
      return { salt, code_hash: codeHash };
    });

    await adminReplaceRecoveryCodes(ctx.userId, hashedRows);
    void adminTryWriteAuditLog({
      actorId: ctx.userId,
      actorName: ctx.name,
      actorRole: ctx.rbacRole,
      action: "Membuat ulang 10 kode pemulihan 2FA",
      targetType: "auth",
      targetId: ctx.userId,
      targetLabel: ctx.email,
    });

    // Tampilkan kode asli HANYA sekali saat pembuatan
    return apiOk({ codes: plainCodes });
  }

  const ctx = await requireAdmin();
  const unused = await adminGetUnusedRecoveryCodes(ctx.userId);
  const matched = unused.find((row) =>
    verifyRecoveryCodeHash(payload.code, row.salt, row.code_hash)
  );

  if (!matched) {
    return apiError(
      400,
      "INVALID_RECOVERY_CODE",
      "Kode pemulihan tidak valid atau sudah pernah digunakan."
    );
  }

  await adminMarkRecoveryCodeUsed(matched.id);
  void adminTryWriteAuditLog({
    actorId: ctx.userId,
    actorName: ctx.name,
    actorRole: ctx.rbacRole,
    action: "Verifikasi masuk memakai kode pemulihan 2FA",
    targetType: "auth",
    targetId: ctx.userId,
    targetLabel: ctx.email,
  });

  return apiOk({
    verified: true,
    remainingCount: Math.max(0, unused.length - 1),
  });
});
