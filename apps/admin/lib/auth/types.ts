export type AuthLoginStep = "credentials" | "totp" | "recovery" | "authenticated";

export interface AuthSessionRecord {
  id: string;
  deviceLabel: string;
  browserLabel: string;
  startedAt: string;
  lastActiveAt: string;
  isCurrent: boolean;
}

export interface AuthStateSnapshot {
  isAuthenticated: boolean;
  email: string;
  displayName: string;
  role: "Super Admin" | "Admin Kurasi";
  twoFactorEnabled: boolean;
  /** Rahasia Base32 TOTP hanya untuk simulasi klien. Di produksi wajib di server. */
  totpSecret: string | null;
  recoveryCodes: string[];
  sessions: AuthSessionRecord[];
  stepUpExpiresAt: number | null;
  lastActivityAt: number;
  failedAttempts: number;
  lockoutUntil: number | null;
  require2FAForAllAdmins: boolean;
}

export interface Enroll2FAResult {
  secret: string;
  otpauthUri: string;
  qrSvgDataUrl: string;
}

export interface AuthResult<T = void> {
  ok: boolean;
  message?: string;
  nextStep?: AuthLoginStep;
  data?: T;
}

export interface AuthAdapter {
  masuk: (email: string, sandi: string) => Promise<AuthResult<{ step: AuthLoginStep }>>;
  keluar: () => Promise<void>;
  ubahSandi: (params: {
    sandiLama: string;
    sandiBaru: string;
    konfirmasiSandi: string;
    namaPengguna?: string;
    emailPengguna?: string;
  }) => Promise<AuthResult>;
  daftarkan2FA: (email: string) => Promise<Enroll2FAResult>;
  verifikasi2FA: (
    kode: string,
    pendingSecret?: string
  ) => Promise<AuthResult<{ recoveryCodes?: string[] }>>;
  nonaktifkan2FA: () => Promise<AuthResult>;
  kodePemulihan: (kode?: string) => Promise<AuthResult<{ codes: string[] }>>;
  sesi: () => Promise<AuthStateSnapshot>;
  stepUp: (verifikasi: { sandi?: string; kodeTotp?: string }) => Promise<AuthResult<{ expiresAt: number }>>;
  keluarPerangkatLain: () => Promise<AuthResult>;
  perpanjangSesi: () => Promise<AuthStateSnapshot>;
  aturWajib2FA: (wajib: boolean) => Promise<AuthStateSnapshot>;
}
