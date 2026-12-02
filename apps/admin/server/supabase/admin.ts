import "server-only";

import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";
import type { Database, Json } from "@/lib/supabase/database.types";

const serviceRoleEnvSchema = z.object({
  NEXT_PUBLIC_SUPABASE_URL: z.string().url(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(20),
});

let cachedAdminClient: SupabaseClient<Database> | null = null;

/**
 * Internal-only helper. Klien mentah TIDAK PERNAH diekspor ke luar file ini.
 * Hanya fungsi berlingkup sempit di bawah yang boleh mengakses service role.
 */
function getInternalAdminClient(): SupabaseClient<Database> {
  if (cachedAdminClient) return cachedAdminClient;

  const parsed = serviceRoleEnvSchema.safeParse({
    NEXT_PUBLIC_SUPABASE_URL: process.env.NEXT_PUBLIC_SUPABASE_URL?.trim(),
    SUPABASE_SERVICE_ROLE_KEY: process.env.SUPABASE_SERVICE_ROLE_KEY?.trim(),
  });

  if (!parsed.success) {
    throw new Error(
      "Konfigurasi layanan admin server belum lengkap. Hubungi administrator sistem."
    );
  }

  cachedAdminClient = createClient<Database>(
    parsed.data.NEXT_PUBLIC_SUPABASE_URL,
    parsed.data.SUPABASE_SERVICE_ROLE_KEY,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );
  return cachedAdminClient;
}

export async function adminGetAuthUserById(userId: string) {
  const client = getInternalAdminClient();
  return client.auth.admin.getUserById(userId);
}

export async function adminInviteUserByEmail(
  email: string,
  metadata?: Record<string, unknown>
) {
  const client = getInternalAdminClient();
  return client.auth.admin.inviteUserByEmail(email, {
    data: metadata,
  });
}

export async function adminGeneratePasswordRecoveryLink(email: string) {
  const client = getInternalAdminClient();
  return client.auth.admin.generateLink({
    type: "recovery",
    email,
  });
}

export async function adminUpdateUserPassword(
  userId: string,
  newPassword: string
) {
  const client = getInternalAdminClient();
  return client.auth.admin.updateUserById(userId, {
    password: newPassword,
  });
}

export async function adminSignOutAllSessions(userId: string) {
  const client = getInternalAdminClient();
  return client.auth.admin.signOut(userId, "global");
}

export interface ServerAuditLogInput {
  actorId: string | null;
  actorName: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId?: string | null;
  targetLabel: string;
  beforeSnapshot?: Json | null;
  afterSnapshot?: Json | null;
  ipAddress?: string | null;
  userAgent?: string | null;
}

export async function adminWriteAuditLog(entry: ServerAuditLogInput) {
  const client = getInternalAdminClient();
  return client.from("admin_audit_logs").insert({
    actor_id: entry.actorId,
    actor_name: entry.actorName,
    actor_role: entry.actorRole,
    action: entry.action,
    target_type: entry.targetType,
    target_id: entry.targetId ?? null,
    target_label: entry.targetLabel,
    before_snapshot: entry.beforeSnapshot ?? null,
    after_snapshot: entry.afterSnapshot ?? null,
    ip_address: entry.ipAddress ?? null,
    user_agent: entry.userAgent ?? null,
  });
}


export async function adminTryWriteAuditLog(entry: ServerAuditLogInput): Promise<void> {
  try {
    await adminWriteAuditLog(entry);
  } catch {
    // Jika tabel admin_audit_logs belum dimigrasi (sebelum Tahap B3), jangan memutus aksi utama
  }
}

export function getDerivedStepUpSigningSecret(): string {
  const raw = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!raw || raw.length < 20) {
    throw new Error(
      "Konfigurasi layanan admin server belum lengkap. Hubungi administrator sistem."
    );
  }
  // Turunkan kunci khusus penanda tangan cookie step-up tanpa mengekspos kunci asli
  return `sirkula-step-up-v1:${raw.slice(0, 12)}:${raw.length}:${raw.slice(-12)}`;
}

export async function adminReplaceRecoveryCodes(
  userId: string,
  rows: Array<{ salt: string; code_hash: string }>
): Promise<void> {
  const client = getInternalAdminClient();
  const { error: delErr } = await client
    .from("admin_recovery_codes")
    .delete()
    .eq("user_id", userId);
  if (delErr) {
    throw new Error("Gagal memperbarui kode pemulihan.");
  }
  const payload = rows.map((r) => ({
    user_id: userId,
    salt: r.salt,
    code_hash: r.code_hash,
  }));
  const { error: insErr } = await client
    .from("admin_recovery_codes")
    .insert(payload);
  if (insErr) {
    throw new Error("Gagal menyimpan kode pemulihan.");
  }
}

export async function adminGetUnusedRecoveryCodes(userId: string) {
  const client = getInternalAdminClient();
  const { data, error } = await client
    .from("admin_recovery_codes")
    .select("id, salt, code_hash")
    .eq("user_id", userId)
    .is("used_at", null);
  if (error) {
    throw new Error("Gagal memeriksa kode pemulihan.");
  }
  return data ?? [];
}

export async function adminMarkRecoveryCodeUsed(codeId: string): Promise<void> {
  const client = getInternalAdminClient();
  const { error } = await client
    .from("admin_recovery_codes")
    .update({ used_at: new Date().toISOString() })
    .eq("id", codeId)
    .is("used_at", null);
  if (error) {
    throw new Error("Gagal mencatat pemakaian kode pemulihan.");
  }
}
