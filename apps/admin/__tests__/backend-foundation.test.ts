import test from "node:test";
import assert from "node:assert/strict";
import { z } from "zod";
import { parsePublicEnv } from "../lib/env";
import {
  AdminAuthError,
  requireAal2,
  requireAdmin,
  requirePermission,
  type GuardSupabaseLike,
} from "../server/auth/guard";
import {
  apiOk,
  normalizeRouteError,
  parseJsonBody,
  withAdminHandler,
} from "../server/http";

function createMockGuard(overrides: Partial<GuardSupabaseLike> = {}): GuardSupabaseLike {
  return {
    getSessionUser: async () => ({ id: "uid-1", email: "admin@sirkula.id" }),
    getProfile: async () => ({
      role: "admin",
      status_akun: "aktif",
      nama: "Siti Rahmawati",
    }),
    getAdminUser: async () => ({
      rbac_role: "Super Admin",
      is_active: true,
      require_2fa: true,
    }),
    hasAdminPermission: async () => true,
    getAalLevel: async () => ({ currentLevel: "aal2", nextLevel: "aal2" }),
    ...overrides,
  };
}

test("Env publik: default demo, fallback aman ke demo bila env Supabase kosong/tidak valid", () => {
  const empty = parsePublicEnv({});
  assert.equal(empty.effectiveMode, "demo");
  assert.equal(empty.isSupabaseReady, false);

  const missingKey = parsePublicEnv({
    NEXT_PUBLIC_DATA_MODE: "supabase",
    NEXT_PUBLIC_SUPABASE_URL: "https://contoh.supabase.co",
  });
  assert.equal(missingKey.requestedMode, "supabase");
  assert.equal(missingKey.effectiveMode, "demo");
  assert.ok(missingKey.warnings.length > 0);

  const valid = parsePublicEnv({
    NEXT_PUBLIC_DATA_MODE: "supabase",
    NEXT_PUBLIC_SUPABASE_URL: "https://contoh.supabase.co",
    NEXT_PUBLIC_SUPABASE_ANON_KEY: "anon-key-contoh-minimal-dua-puluh-karakter",
  });
  assert.equal(valid.effectiveMode, "supabase");
  assert.equal(valid.isSupabaseReady, true);
  assert.equal(valid.warnings.length, 0);
});

test("Guard server: requireAdmin menolak 401 tanpa sesi dan 403 untuk non-admin/nonaktif", async () => {
  await assert.rejects(
    () => requireAdmin(createMockGuard({ getSessionUser: async () => null })),
    (err: unknown) => err instanceof AdminAuthError && err.status === 401
  );

  await assert.rejects(
    () =>
      requireAdmin(
        createMockGuard({
          getProfile: async () => ({
            role: "rumah_tangga",
            status_akun: "aktif",
            nama: "User Biasa",
          }),
        })
      ),
    (err: unknown) => err instanceof AdminAuthError && err.status === 403
  );

  await assert.rejects(
    () =>
      requireAdmin(
        createMockGuard({
          getAdminUser: async () => ({
            rbac_role: "Editor Konten",
            is_active: false,
            require_2fa: true,
          }),
        })
      ),
    (err: unknown) => err instanceof AdminAuthError && err.status === 403
  );

  const ctx = await requireAdmin(createMockGuard());
  assert.equal(ctx.userId, "uid-1");
  assert.equal(ctx.rbacRole, "Super Admin");
});

test("Guard server: requirePermission & requireAal2 menegakkan izin RBAC dan MFA AAL2", async () => {
  await assert.rejects(
    () =>
      requirePermission(
        "pengguna:ubah_peran",
        createMockGuard({ hasAdminPermission: async () => false })
      ),
    (err: unknown) =>
      err instanceof AdminAuthError &&
      err.status === 403 &&
      err.code === "INSUFFICIENT_PERMISSION"
  );

  const allowed = await requirePermission("resep:moderasi", createMockGuard());
  assert.equal(allowed.rbacRole, "Super Admin");

  await assert.rejects(
    () =>
      requireAal2(
        createMockGuard({
          getAalLevel: async () => ({ currentLevel: "aal1", nextLevel: "aal2" }),
        })
      ),
    (err: unknown) =>
      err instanceof AdminAuthError &&
      err.status === 403 &&
      err.code === "MFA_REQUIRED"
  );

  const mfaOk = await requireAal2(createMockGuard());
  assert.equal(mfaOk.userId, "uid-1");
});

test("HTTP wrapper: validasi Zod, format {ok,data|error}, dan tidak membocorkan error internal", async () => {
  const schema = z.object({
    nama: z.string().min(3, "Nama minimal 3 karakter"),
  });

  const badReq = new Request("http://localhost/test", {
    method: "POST",
    body: JSON.stringify({ nama: "ab" }),
    headers: { "content-type": "application/json" },
  });
  const handler = withAdminHandler(async (req) => {
    const body = await parseJsonBody(req, schema);
    return apiOk(body);
  });

  const res400 = await handler(badReq, {});
  assert.equal(res400.status, 400);
  const json400 = (await res400.json()) as {
    ok: boolean;
    error: { code: string; fields?: Record<string, string> };
  };
  assert.equal(json400.ok, false);
  assert.equal(json400.error.code, "VALIDATION_ERROR");
  assert.equal(json400.error.fields?.nama, "Nama minimal 3 karakter");

  // Error internal (mis. detail SQL) tidak boleh bocor ke klien
  const res500 = normalizeRouteError(
    new Error("FATAL: relation public.secret_table does not exist at line 42")
  );
  assert.equal(res500.status, 500);
  const json500 = (await res500.json()) as {
    ok: boolean;
    error: { code: string; message: string };
  };
  assert.equal(json500.ok, false);
  assert.equal(json500.error.code, "INTERNAL_ERROR");
  assert.equal(json500.error.message.includes("secret_table"), false);
});


test("Tahap B2 Crypto: 10 kode pemulihan acak, hash SHA-256+salt, dan verifikasi konstan", async () => {
  const {
    generatePlainRecoveryCodes,
    hashRecoveryCode,
    verifyRecoveryCodeHash,
  } = await import("../server/auth/crypto");

  const codes = generatePlainRecoveryCodes(10);
  assert.equal(codes.length, 10);
  assert.equal(new Set(codes).size, 10);
  assert.match(codes[0], /^[A-Z0-9]{4}-[A-Z0-9]{4}$/);

  const { salt, codeHash } = hashRecoveryCode("abcd-efgh");
  assert.equal(salt.length, 32);
  assert.equal(codeHash.includes("ABCD"), false);
  assert.equal(verifyRecoveryCodeHash("ABCD EFGH", salt, codeHash), true);
  assert.equal(verifyRecoveryCodeHash("XXXX-YYYY", salt, codeHash), false);
});

test("Tahap B2 Step-Up & Rate Limit: token HMAC 5 menit dan penguncian percobaan gagal", async () => {
  const { createSignedStepUpToken, verifySignedStepUpToken } = await import(
    "../server/auth/crypto"
  );
  const { requireStepUp } = await import("../server/auth/guard");
  const {
    checkLoginRateLimit,
    clearLoginFailures,
    recordLoginFailure,
    resetAllRateLimitBucketsForTest,
  } = await import("../server/auth/rate-limit");

  const secret = "test-signing-secret-sirkula-b2-min-32";
  const now = 1_700_000_000_000;
  const validToken = createSignedStepUpToken("uid-1", now + 300_000, secret);

  assert.equal(verifySignedStepUpToken(validToken, "uid-1", secret, now), now + 300_000);
  // Beda userId ditolak
  assert.equal(verifySignedStepUpToken(validToken, "uid-lain", secret, now), null);
  // Kedaluwarsa ditolak
  assert.equal(verifySignedStepUpToken(validToken, "uid-1", secret, now + 300_001), null);
  // Dipalsukan ditolak
  assert.equal(verifySignedStepUpToken(`${validToken}x`, "uid-1", secret, now), null);

  await assert.rejects(
    () => requireStepUp(undefined, secret, createMockGuard()),
    (err: unknown) =>
      err instanceof AdminAuthError &&
      err.status === 403 &&
      err.code === "STEP_UP_REQUIRED"
  );

  // Rate limiter per email+IP
  resetAllRateLimitBucketsForTest();
  const cfg = { maxAttempts: 3, windowMs: 60_000, lockoutMs: 120_000 };
  assert.equal(checkLoginRateLimit("a@sirkula.id", "1.2.3.4", now, cfg).allowed, true);
  recordLoginFailure("a@sirkula.id", "1.2.3.4", now, cfg);
  recordLoginFailure("a@sirkula.id", "1.2.3.4", now + 1000, cfg);
  const third = recordLoginFailure("a@sirkula.id", "1.2.3.4", now + 2000, cfg);
  assert.equal(third.locked, true);
  assert.equal(checkLoginRateLimit("a@sirkula.id", "1.2.3.4", now + 3000, cfg).allowed, false);
  // IP berbeda tidak ikut terkunci
  assert.equal(checkLoginRateLimit("a@sirkula.id", "9.9.9.9", now + 3000, cfg).allowed, true);
  clearLoginFailures("a@sirkula.id", "1.2.3.4");
  assert.equal(checkLoginRateLimit("a@sirkula.id", "1.2.3.4", now + 4000, cfg).allowed, true);
});
