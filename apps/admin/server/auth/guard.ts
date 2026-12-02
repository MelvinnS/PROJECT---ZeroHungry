import "server-only";

import type { RbacPermission, RbacRole } from "@/lib/rbac";
import { createSupabaseServerClient } from "@/server/supabase/server";

export class AdminAuthError extends Error {
  readonly status: 401 | 403;
  readonly code: string;

  constructor(status: 401 | 403, code: string, message: string) {
    super(message);
    this.name = "AdminAuthError";
    this.status = status;
    this.code = code;
  }
}

export interface AuthenticatedAdminContext {
  userId: string;
  email: string;
  name: string;
  rbacRole: RbacRole;
  require2fa: boolean;
}

/**
 * Kontrak minimal klien Supabase yang dipakai guard (memudahkan unit test mock).
 */
export interface GuardSupabaseLike {
  getSessionUser: () => Promise<{ id: string; email?: string | null } | null>;
  getProfile: (userId: string) => Promise<{
    role: string | null;
    status_akun: string | null;
    nama: string | null;
  } | null>;
  getAdminUser: (userId: string) => Promise<{
    rbac_role: string;
    is_active: boolean;
    require_2fa: boolean;
  } | null>;
  hasAdminPermission: (perm: RbacPermission) => Promise<boolean>;
  getAalLevel: () => Promise<{ currentLevel: string | null; nextLevel: string | null }>;
}

async function createDefaultGuardDeps(): Promise<GuardSupabaseLike> {
  const supabase = await createSupabaseServerClient();
  return {
    async getSessionUser() {
      const { data, error } = await supabase.auth.getUser();
      if (error || !data.user) return null;
      return { id: data.user.id, email: data.user.email };
    },
    async getProfile(userId: string) {
      const { data, error } = await supabase
        .from("profiles")
        .select("role, status_akun, nama")
        .eq("id", userId)
        .maybeSingle();
      if (error || !data) return null;
      return data;
    },
    async getAdminUser(userId: string) {
      const { data, error } = await supabase
        .from("admin_users")
        .select("rbac_role, is_active, require_2fa")
        .eq("user_id", userId)
        .maybeSingle();
      if (error || !data) return null;
      return data;
    },
    async hasAdminPermission(perm: RbacPermission) {
      const { data, error } = await supabase.rpc("has_admin_permission", {
        required_perm: perm,
      });
      if (error) return false;
      return Boolean(data);
    },
    async getAalLevel() {
      const { data, error } =
        await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
      if (error || !data) {
        return { currentLevel: null, nextLevel: null };
      }
      return {
        currentLevel: data.currentLevel,
        nextLevel: data.nextLevel,
      };
    },
  };
}

/**
 * Memastikan pemanggil memiliki sesi Supabase valid, `profiles.role = 'admin'`,
 * `profiles.status_akun = 'aktif'`, dan `admin_users.is_active = true`.
 */
export async function requireAdmin(
  deps?: GuardSupabaseLike
): Promise<AuthenticatedAdminContext> {
  const client = deps ?? (await createDefaultGuardDeps());
  const user = await client.getSessionUser();
  if (!user) {
    throw new AdminAuthError(
      401,
      "UNAUTHORIZED",
      "Sesi tidak ditemukan atau sudah berakhir. Silakan masuk kembali."
    );
  }

  const [profile, adminRow] = await Promise.all([
    client.getProfile(user.id),
    client.getAdminUser(user.id),
  ]);

  if (
    !profile ||
    profile.role !== "admin" ||
    profile.status_akun !== "aktif" ||
    !adminRow ||
    !adminRow.is_active
  ) {
    throw new AdminAuthError(
      403,
      "FORBIDDEN",
      "Akses ditolak. Akun Anda tidak memiliki hak akses admin aktif."
    );
  }

  return {
    userId: user.id,
    email: user.email ?? "",
    name: profile.nama?.trim() || user.email || "Admin Sirkula",
    rbacRole: adminRow.rbac_role as RbacRole,
    require2fa: Boolean(adminRow.require_2fa),
  };
}

/**
 * Memastikan admin aktif dan memiliki izin granular RBAC melalui RPC
 * `public.has_admin_permission(required_perm)`.
 */
export async function requirePermission(
  permission: RbacPermission,
  deps?: GuardSupabaseLike
): Promise<AuthenticatedAdminContext> {
  const client = deps ?? (await createDefaultGuardDeps());
  const ctx = await requireAdmin(client);
  const allowed = await client.hasAdminPermission(permission);
  if (!allowed) {
    throw new AdminAuthError(
      403,
      "INSUFFICIENT_PERMISSION",
      "Anda tidak memiliki izin untuk melakukan tindakan ini."
    );
  }
  return ctx;
}

/**
 * Memastikan sesi admin telah terverifikasi dua langkah (MFA AAL2)
 * untuk aksi sensitif (perubahan peran, reset sandi, hapus permanen, dll.).
 */
export async function requireAal2(
  deps?: GuardSupabaseLike
): Promise<AuthenticatedAdminContext> {
  const client = deps ?? (await createDefaultGuardDeps());
  const ctx = await requireAdmin(client);
  const { currentLevel } = await client.getAalLevel();
  if (currentLevel !== "aal2") {
    throw new AdminAuthError(
      403,
      "MFA_REQUIRED",
      "Verifikasi dua langkah (2FA) diperlukan untuk melanjutkan tindakan ini."
    );
  }
  return ctx;
}


/**
 * Memastikan sesi admin memiliki token verifikasi ulang (step-up) yang masih aktif.
 */
export async function requireStepUp(
  stepUpCookieValue: string | undefined | null,
  signingSecret: string,
  deps?: GuardSupabaseLike
): Promise<AuthenticatedAdminContext> {
  const { verifySignedStepUpToken } = await import("@/server/auth/crypto");
  const ctx = await requireAdmin(deps);
  const exp = verifySignedStepUpToken(
    stepUpCookieValue,
    ctx.userId,
    signingSecret
  );
  if (!exp) {
    throw new AdminAuthError(
      403,
      "STEP_UP_REQUIRED",
      "Verifikasi ulang (step-up) telah kedaluwarsa atau belum dilakukan."
    );
  }
  return ctx;
}
