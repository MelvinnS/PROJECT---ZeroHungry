"use client";

import { renderQrSvgDataUrl } from "@/lib/admin/auth/qr-svg";
import {
  buildOtpAuthUri,
  generateBase32Secret,
  generateRecoveryCodes,
  verifyTotpCode,
} from "@/lib/admin/auth/totp";
import type {
  AuthAdapter,
  AuthResult,
  AuthSessionRecord,
  AuthStateSnapshot,
  Enroll2FAResult,
} from "@/lib/admin/auth/types";
import { validatePasswordChange } from "@/lib/admin/profile-validation";

const AUTH_STORAGE_KEY = "zerohungry_demo_auth_v1";
const STEP_UP_TTL_MS = 5 * 60 * 1000; // 5 menit
const LOCKOUT_MAX_ATTEMPTS = 5;
const LOCKOUT_DURATION_MS = 60 * 1000; // 60 detik simulasi
const DEFAULT_DEMO_PASS_HASH = "zerohungry-demo-2026"; // hanya simulasi klien

function detectBrowserLabel(): { deviceLabel: string; browserLabel: string } {
  if (typeof navigator === "undefined") {
    return { deviceLabel: "Peramban Lokal", browserLabel: "Sesi Web" };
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

function nowLabel(): string {
  try {
    return new Intl.DateTimeFormat("id-ID", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Asia/Jakarta",
    }).format(new Date()) + " WIB";
  } catch {
    return "Baru saja";
  }
}

interface StoredDemoAuth extends AuthStateSnapshot {
  demoPassword: string;
}

function createInitialState(): StoredDemoAuth {
  const { deviceLabel, browserLabel } = detectBrowserLabel();
  const currentSession: AuthSessionRecord = {
    id: "sess-current",
    deviceLabel,
    browserLabel,
    startedAt: nowLabel(),
    lastActiveAt: "Aktif sekarang",
    isCurrent: true,
  };
  return {
    isAuthenticated: true,
    email: "siti.rahmawati@sirkula.id",
    displayName: "Siti Rahmawati",
    role: "Super Admin",
    twoFactorEnabled: false,
    totpSecret: null,
    recoveryCodes: [],
    sessions: [currentSession],
    stepUpExpiresAt: null,
    lastActivityAt: Date.now(),
    failedAttempts: 0,
    lockoutUntil: null,
    require2FAForAllAdmins: false,
    demoPassword: DEFAULT_DEMO_PASS_HASH,
  };
}

function loadState(): StoredDemoAuth {
  if (process.env.NODE_ENV === "production" || typeof window === "undefined") {
    return {
      ...createInitialState(),
      isAuthenticated: false,
      email: "",
      displayName: "",
      sessions: [],
    };
  }
  try {
    const raw = window.localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) {
      const init = createInitialState();
      window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(init));
      return init;
    }
    const parsed = JSON.parse(raw) as Partial<StoredDemoAuth>;
    const base = createInitialState();
    return {
      ...base,
      ...parsed,
      sessions:
        Array.isArray(parsed.sessions) && parsed.sessions.length > 0
          ? parsed.sessions
          : base.sessions,
      recoveryCodes: Array.isArray(parsed.recoveryCodes)
        ? parsed.recoveryCodes
        : [],
    };
  } catch {
    return createInitialState();
  }
}

function saveState(state: StoredDemoAuth): AuthStateSnapshot {
  if (process.env.NODE_ENV !== "production" && typeof window !== "undefined") {
    try {
      window.localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Abaikan kuota penuh pada mode demo
    }
  }
  const { demoPassword: _omit, ...snapshot } = state;
  void _omit;
  return snapshot;
}

export function isStepUpValid(snapshot: AuthStateSnapshot): boolean {
  return Boolean(
    snapshot.stepUpExpiresAt && snapshot.stepUpExpiresAt > Date.now()
  );
}

export const demoAuthAdapter: AuthAdapter = {
  async masuk(email, sandi) {
    const state = loadState();
    const now = Date.now();
    if (state.lockoutUntil && state.lockoutUntil > now) {
      const sisa = Math.ceil((state.lockoutUntil - now) / 1000);
      return {
        ok: false,
        message: `Terlalu banyak percobaan gagal. Coba lagi dalam ${sisa} detik.`,
      };
    }

    const emailOk =
      email.trim().toLowerCase() === state.email.toLowerCase();
    const passOk = sandi === state.demoPassword;

    if (!emailOk || !passOk) {
      const attempts = state.failedAttempts + 1;
      const locked = attempts >= LOCKOUT_MAX_ATTEMPTS;
      saveState({
        ...state,
        failedAttempts: locked ? 0 : attempts,
        lockoutUntil: locked ? now + LOCKOUT_DURATION_MS : null,
      });
      return {
        ok: false,
        message: locked
          ? "Batas percobaan tercapai. Akun dikunci sementara selama 60 detik."
          : "Email atau kata sandi tidak valid.",
      };
    }

    if (state.twoFactorEnabled && state.totpSecret) {
      saveState({ ...state, failedAttempts: 0, lockoutUntil: null });
      return {
        ok: true,
        nextStep: "totp",
        data: { step: "totp" },
      };
    }

    saveState({
      ...state,
      isAuthenticated: true,
      failedAttempts: 0,
      lockoutUntil: null,
      lastActivityAt: now,
    });
    return {
      ok: true,
      nextStep: "authenticated",
      data: { step: "authenticated" },
    };
  },

  async keluar() {
    const state = loadState();
    saveState({
      ...state,
      isAuthenticated: false,
      stepUpExpiresAt: null,
    });
  },

  async ubahSandi({
    sandiLama,
    sandiBaru,
    konfirmasiSandi,
    namaPengguna,
    emailPengguna,
  }): Promise<AuthResult> {
    const state = loadState();
    if (!isStepUpValid(state)) {
      return {
        ok: false,
        message: "Verifikasi ulang (step-up) diperlukan sebelum mengubah sandi.",
      };
    }
    const errs = validatePasswordChange({
      currentPassword: sandiLama,
      newPassword: sandiBaru,
      confirmPassword: konfirmasiSandi,
      fullName: namaPengguna ?? state.displayName,
      email: emailPengguna ?? state.email,
    });
    const firstErr =
      errs.currentPassword ?? errs.newPassword ?? errs.confirmPassword;
    if (firstErr) {
      return { ok: false, message: firstErr };
    }
    if (sandiLama !== state.demoPassword) {
      return { ok: false, message: "Kata sandi saat ini tidak sesuai." };
    }

    saveState({
      ...state,
      demoPassword: sandiBaru,
    });
    return { ok: true, message: "Kata sandi berhasil diperbarui." };
  },

  async daftarkan2FA(email): Promise<Enroll2FAResult> {
    const secret = generateBase32Secret(20);
    const otpauthUri = buildOtpAuthUri({
      issuer: "Sirkula Admin",
      accountName: email,
      secret,
    });
    const qrSvgDataUrl = renderQrSvgDataUrl(otpauthUri);
    return { secret, otpauthUri, qrSvgDataUrl };
  },

  async verifikasi2FA(kode, pendingSecret) {
    const state = loadState();
    const secretToVerify = pendingSecret ?? state.totpSecret;
    if (!secretToVerify) {
      return { ok: false, message: "Kunci 2FA belum tersedia." };
    }
    const valid = await verifyTotpCode(secretToVerify, kode, 1);
    if (!valid) {
      return {
        ok: false,
        message: "Kode 6 digit tidak valid atau sudah kedaluwarsa.",
      };
    }

    if (pendingSecret) {
      const codes = generateRecoveryCodes(10);
      saveState({
        ...state,
        twoFactorEnabled: true,
        totpSecret: pendingSecret,
        recoveryCodes: codes,
        isAuthenticated: true,
        lastActivityAt: Date.now(),
      });
      return {
        ok: true,
        message: "2FA TOTP berhasil diaktifkan.",
        data: { recoveryCodes: codes },
      };
    }

    saveState({
      ...state,
      isAuthenticated: true,
      lastActivityAt: Date.now(),
    });
    return { ok: true, nextStep: "authenticated" };
  },

  async nonaktifkan2FA() {
    const state = loadState();
    if (!isStepUpValid(state)) {
      return {
        ok: false,
        message: "Verifikasi ulang (step-up) diperlukan untuk menonaktifkan 2FA.",
      };
    }
    if (state.require2FAForAllAdmins) {
      return {
        ok: false,
        message:
          "Kebijakan Super Admin mewajibkan 2FA aktif untuk seluruh akun admin.",
      };
    }
    saveState({
      ...state,
      twoFactorEnabled: false,
      totpSecret: null,
      recoveryCodes: [],
    });
    return { ok: true, message: "2FA dinonaktifkan." };
  },

  async kodePemulihan(kode) {
    const state = loadState();
    if (!kode) {
      const fresh = generateRecoveryCodes(10);
      saveState({ ...state, recoveryCodes: fresh });
      return { ok: true, data: { codes: fresh } };
    }
    const normalized = kode.trim().toUpperCase();
    const idx = state.recoveryCodes.indexOf(normalized);
    if (idx === -1) {
      return {
        ok: false,
        message: "Kode pemulihan tidak valid atau sudah digunakan.",
      };
    }
    const remaining = state.recoveryCodes.filter((_, i) => i !== idx);
    saveState({
      ...state,
      recoveryCodes: remaining,
      isAuthenticated: true,
      lastActivityAt: Date.now(),
    });
    return {
      ok: true,
      nextStep: "authenticated",
      data: { codes: remaining },
    };
  },

  async sesi() {
    const { demoPassword: _omit, ...snapshot } = loadState();
    void _omit;
    return snapshot;
  },

  async stepUp({ sandi, kodeTotp }) {
    const state = loadState();
    if (kodeTotp) {
      if (!state.totpSecret) {
        return { ok: false, message: "2FA tidak aktif." };
      }
      const valid = await verifyTotpCode(state.totpSecret, kodeTotp, 1);
      if (!valid) {
        return { ok: false, message: "Kode TOTP verifikasi ulang tidak valid." };
      }
    } else if (sandi !== state.demoPassword) {
      return { ok: false, message: "Kata sandi verifikasi ulang tidak sesuai." };
    }

    const expiresAt = Date.now() + STEP_UP_TTL_MS;
    saveState({ ...state, stepUpExpiresAt: expiresAt });
    return { ok: true, data: { expiresAt } };
  },

  async keluarPerangkatLain() {
    const state = loadState();
    const currentOnly = state.sessions.filter((s) => s.isCurrent);
    saveState({
      ...state,
      sessions:
        currentOnly.length > 0
          ? currentOnly
          : createInitialState().sessions,
    });
    return { ok: true, message: "Semua sesi perangkat lain telah dikeluarkan." };
  },

  async perpanjangSesi() {
    const state = loadState();
    return saveState({ ...state, lastActivityAt: Date.now() });
  },

  async aturWajib2FA(wajib) {
    const state = loadState();
    return saveState({ ...state, require2FAForAllAdmins: wajib });
  },
};
