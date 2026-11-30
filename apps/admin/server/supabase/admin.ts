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
