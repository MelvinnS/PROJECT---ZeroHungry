"use client";

import { createSupabaseBrowserClient } from "@/lib/admin/supabase/client";
import { validatePasswordChange } from "@/lib/admin/profile-validation";
import type {
  AuthAdapter,
  AuthResult,
  AuthSessionRecord,
  AuthStateSnapshot,
  Enroll2FAResult,
} from "@/lib/admin/auth/types";

let pendingEnrollFactorId: string | null = null;

function detectBrowserLabel(): { deviceLabel: string; browserLabel: string } {
  if (typeof navigator === "undefined") {
    return { deviceLabel: "Peramban Web", browserLabel: "Sesi Aktif" };
  }
  const ua = navigator.userAgent;
  const os = /Windows/i.test(ua)
    ? "Perangkat Windows"
    : /Mac/i.test(ua)
    ? "Perangkat macOS"
    : /Linux/i.test(ua)
    ? "Perangkat Linux"
    : /Android/i.test(ua)
    ? "Perangkat Android"
    : "Perangkat Web";
  const browser = /Edg/i.test(ua)
    ? "Microsoft Edge"
    : /Chrome/i.test(ua)
    ? "Google Chrome"
    : /Firefox/i.test(ua)
    ? "Mozilla Firefox"
    : /Safari/i.test(ua)
    ? "Safari"
    : "Peramban Web";
  return { deviceLabel: os, browserLabel: browser };
}

function unauthenticatedSnapshot(): AuthStateSnapshot {
  return {
    isAuthenticated: false,
    email: "",
    displayName: "",
    role: "Admin Kurasi",
    twoFactorEnabled: false,
    totpSecret: null,
    recoveryCodes: [],
    sessions: [],
    stepUpExpiresAt: null,
    lastActivityAt: Date.now(),
    failedAttempts: 0,
    lockoutUntil: null,
    require2FAForAllAdmins: true,
  };
}

interface ApiEnvelope<T> {
  ok: boolean;
  data?: T;
  error?: { code?: string; message?: string };
}

async function postJson<T>(
  url: string,
  body: Record<string, unknown>,
  method: "POST" | "PATCH" = "POST"
): Promise<ApiEnvelope<T>> {
  try {
    const res = await fetch(url, {
      method,
      headers: { "content-type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify(body),
    });
    return (await res.json()) as ApiEnvelope<T>;
  } catch {
    return {
      ok: false,
      error: { message: "Gagal menghubungi server. Periksa koneksi Anda." },
    };
  }
}

export const supabaseAuthAdapter: AuthAdapter = {
  async masuk(email, sandi) {
    const res = await postJson<{
      step: "totp" | "authenticated";
      enrollRequired?: boolean;
    }>("/api/admin/auth/login", {
      email: email.trim(),
      password: sandi,
    });

    if (!res.ok || !res.data) {
      return {
        ok: false,
        message: res.error?.message ?? "Email, kata sandi, atau hak akses tidak valid.",
      };
    }

    return {
      ok: true,
      nextStep: res.data.step,
      data: { step: res.data.step },
    };
  },

  async keluar() {
    await postJson("/api/admin/auth/logout", {});
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("zerohungry:rbac-change"));
    }
  },

  async ubahSandi({
    sandiLama,
    sandiBaru,
    konfirmasiSandi,
    namaPengguna,
    emailPengguna,
  }) {
    const errs = validatePasswordChange({
      currentPassword: sandiLama,
      newPassword: sandiBaru,
      confirmPassword: konfirmasiSandi,
      fullName: namaPengguna,
      email: emailPengguna,
    });
    const checkError =
      errs.currentPassword ?? errs.newPassword ?? errs.confirmPassword;
    if (checkError) {
      return { ok: false, message: checkError };
    }

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      return { ok: false, message: "Klien autentikasi belum tersedia." };
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user?.email) {
      return { ok: false, message: "Sesi admin tidak valid." };
    }

    const { error: reauthErr } = await supabase.auth.signInWithPassword({
      email: user.email,
      password: sandiLama,
    });
    if (reauthErr) {
      return { ok: false, message: "Kata sandi saat ini tidak sesuai." };
    }

    const { error: updateErr } = await supabase.auth.updateUser({
      password: sandiBaru,
    });
    if (updateErr) {
      return {
        ok: false,
        message: "Gagal memperbarui kata sandi. Coba kata sandi yang lebih kuat.",
      };
    }

    return { ok: true, message: "Kata sandi berhasil diperbarui." };
  },

  async daftarkan2FA() {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      throw new Error("Klien autentikasi belum tersedia.");
    }

    // Bersihkan faktor unverified lama bila ada agar enroll tidak bentrok nama
    const { data: existing } = await supabase.auth.mfa.listFactors();
    for (const f of existing?.all ?? []) {
      if (f.factor_type === "totp" && f.status === "unverified") {
        await supabase.auth.mfa.unenroll({ factorId: f.id });
      }
    }

    const { data, error } = await supabase.auth.mfa.enroll({
      factorType: "totp",
      friendlyName: `Sirkula Admin (${new Date().toISOString().slice(0, 10)})`,
    });

    if (error || !data || data.type !== "totp") {
      throw new Error("Gagal memulai pendaftaran 2FA TOTP.");
    }

    pendingEnrollFactorId = data.id;
    const result: Enroll2FAResult = {
      secret: data.totp.secret,
      otpauthUri: data.totp.uri,
      qrSvgDataUrl: data.totp.qr_code,
    };
    return result;
  },

  async verifikasi2FA(kode, pendingSecret) {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      return { ok: false, message: "Klien autentikasi belum tersedia." };
    }

    let factorId = pendingEnrollFactorId;
    if (!factorId) {
      const { data: factors } = await supabase.auth.mfa.listFactors();
      const verified = factors?.totp?.[0];
      const unverified = factors?.all?.find(
        (f) => f.factor_type === "totp" && f.status === "unverified"
      );
      factorId = verified?.id ?? unverified?.id ?? null;
    }

    if (!factorId) {
      return {
        ok: false,
        message: "Faktor 2FA belum terdaftar. Daftarkan aplikasi autentikator terlebih dahulu.",
      };
    }

    const { data: challenge, error: chErr } = await supabase.auth.mfa.challenge({
      factorId,
    });
    if (chErr || !challenge) {
      return { ok: false, message: "Gagal membuat tantangan verifikasi 2FA." };
    }

    const { error: verErr } = await supabase.auth.mfa.verify({
      factorId,
      challengeId: challenge.id,
      code: kode.replace(/\s+/g, ""),
    });
    if (verErr) {
      return { ok: false, message: "Kode 6 digit tidak valid atau sudah kedaluwarsa." };
    }

    const wasEnrollment = Boolean(pendingSecret || pendingEnrollFactorId);
    pendingEnrollFactorId = null;

    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("zerohungry:rbac-change"));
    }

    if (wasEnrollment) {
      const rec = await postJson<{ codes: string[] }>(
        "/api/admin/auth/recovery-codes",
        { action: "generate" }
      );
      return {
        ok: true,
        nextStep: "authenticated",
        data: { recoveryCodes: rec.data?.codes ?? [] },
      };
    }

    return { ok: true, nextStep: "authenticated" };
  },

  async nonaktifkan2FA() {
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      return { ok: false, message: "Klien autentikasi belum tersedia." };
    }
    const { data: factors } = await supabase.auth.mfa.listFactors();
    const totpList = factors?.totp ?? [];
    for (const f of totpList) {
      const { error } = await supabase.auth.mfa.unenroll({ factorId: f.id });
      if (error) {
        return {
          ok: false,
          message: "Verifikasi 2FA diperlukan sebelum menonaktifkan autentikator.",
        };
      }
    }
    return { ok: true, message: "Autentikasi 2FA telah dinonaktifkan." };
  },

  async kodePemulihan(kode): Promise<AuthResult<{ codes: string[] }>> {
    if (!kode) {
      const gen = await postJson<{ codes: string[] }>(
        "/api/admin/auth/recovery-codes",
        { action: "generate" }
      );
      if (!gen.ok || !gen.data) {
        return {
          ok: false,
          message:
            gen.error?.message ?? "Gagal membuat kode pemulihan 2FA baru.",
        };
      }
      return { ok: true, data: { codes: gen.data.codes } };
    }

    const ver = await postJson<{ verified: boolean; remainingCount: number }>(
      "/api/admin/auth/recovery-codes",
      { action: "verify", code: kode }
    );
    if (!ver.ok) {
      return {
        ok: false,
        message:
          ver.error?.message ??
          "Kode pemulihan tidak valid atau sudah pernah digunakan.",
      };
    }
    return {
      ok: true,
      nextStep: "authenticated",
      data: { codes: [] },
    };
  },

  async sesi() {
    try {
      const res = await fetch("/api/admin/me", {
        credentials: "same-origin",
        cache: "no-store",
      });
      if (!res.ok) return unauthenticatedSnapshot();
      const body = (await res.json()) as ApiEnvelope<{
        email: string;
        displayName: string;
        rbacRole: string;
        twoFactorEnabled: boolean;
        require2FAForAllAdmins: boolean;
        stepUpExpiresAt: number | null;
      }>;
      if (!body.ok || !body.data) return unauthenticatedSnapshot();

      const { deviceLabel, browserLabel } = detectBrowserLabel();
      const currentSession: AuthSessionRecord = {
        id: "sess-supabase-current",
        deviceLabel,
        browserLabel,
        startedAt: "Sesi SSR Aktif",
        lastActiveAt: "Aktif sekarang",
        isCurrent: true,
      };

      return {
        isAuthenticated: true,
        email: body.data.email,
        displayName: body.data.displayName,
        role:
          body.data.rbacRole === "Super Admin" ? "Super Admin" : "Admin Kurasi",
        twoFactorEnabled: body.data.twoFactorEnabled,
        totpSecret: null,
        recoveryCodes: [],
        sessions: [currentSession],
        stepUpExpiresAt: body.data.stepUpExpiresAt,
        lastActivityAt: Date.now(),
        failedAttempts: 0,
        lockoutUntil: null,
        require2FAForAllAdmins: body.data.require2FAForAllAdmins,
      };
    } catch {
      return unauthenticatedSnapshot();
    }
  },

  async stepUp({ sandi, kodeTotp }) {
    const res = await postJson<{ expiresAt: number }>(
      "/api/admin/auth/step-up",
      {
        totpCode: kodeTotp || undefined,
        password: sandi || undefined,
      }
    );
    if (!res.ok || !res.data) {
      return {
        ok: false,
        message: res.error?.message ?? "Verifikasi ulang gagal.",
      };
    }
    return { ok: true, data: { expiresAt: res.data.expiresAt } };
  },

  async keluarPerangkatLain() {
    const res = await postJson<{ revoked: boolean }>(
      "/api/admin/auth/sessions/revoke-others",
      { scope: "others" }
    );
    if (!res.ok) {
      return {
        ok: false,
        message:
          res.error?.message ?? "Gagal mengeluarkan sesi perangkat lain.",
      };
    }
    return {
      ok: true,
      message: "Seluruh sesi pada perangkat lain telah dikeluarkan.",
    };
  },

  async perpanjangSesi() {
    const supabase = createSupabaseBrowserClient();
    if (supabase) {
      await supabase.auth.refreshSession();
    }
    return supabaseAuthAdapter.sesi();
  },

  async aturWajib2FA(wajib) {
    await postJson(
      "/api/admin/security-settings",
      { require2FAForAllAdmins: wajib },
      "PATCH"
    );
    return supabaseAuthAdapter.sesi();
  },
};
