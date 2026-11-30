"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
} from "lucide-react";
import { GlassButton } from "@/components/ui/GlassButton";
import { useToast } from "@/components/ui/ToastProvider";
import { authAdapter, type AuthLoginStep, type Enroll2FAResult } from "@/lib/auth";
import { isSupabaseDataMode } from "@/lib/data";

export function AdminLoginFlow() {
  const router = useRouter();
  const { showToast } = useToast();
  const supabaseMode = isSupabaseDataMode();

  const [step, setStep] = useState<AuthLoginStep>("credentials");
  const [email, setEmail] = useState(
    supabaseMode ? "" : "siti.rahmawati@sirkula.id"
  );
  const [password, setPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [totpCode, setTotpCode] = useState("");
  const [recoveryCode, setRecoveryCode] = useState("");
  const [enrollData, setEnrollData] = useState<Enroll2FAResult | null>(null);
  const [oneTimeRecoveryCodes, setOneTimeRecoveryCodes] = useState<string[] | null>(
    null
  );
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await authAdapter.masuk(email, password);

    if (!res.ok) {
      setLoading(false);
      setError(res.message ?? "Email, kata sandi, atau hak akses tidak valid.");
      return;
    }

    if (res.nextStep === "totp") {
      // Pada mode Supabase, periksa apakah akun sudah punya faktor TOTP terverifikasi
      if (supabaseMode) {
        const snap = await authAdapter.sesi();
        if (!snap.twoFactorEnabled) {
          try {
            const enrolled = await authAdapter.daftarkan2FA(email);
            setEnrollData(enrolled);
          } catch {
            setEnrollData(null);
          }
        }
      }
      setLoading(false);
      setStep("totp");
      return;
    }

    setLoading(false);
    showToast({ message: "Berhasil masuk ke Panel Admin.", tone: "success" });
    router.push("/");
  };

  const handleTotp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await authAdapter.verifikasi2FA(
      totpCode,
      enrollData?.secret
    );
    setLoading(false);

    if (!res.ok) {
      setError(res.message ?? "Kode 6 digit tidak valid.");
      return;
    }

    if (res.data?.recoveryCodes && res.data.recoveryCodes.length > 0) {
      setOneTimeRecoveryCodes(res.data.recoveryCodes);
      return;
    }

    showToast({ message: "Verifikasi 2FA berhasil.", tone: "success" });
    router.push("/");
  };

  const handleRecovery = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    const res = await authAdapter.kodePemulihan(recoveryCode);
    setLoading(false);

    if (!res.ok) {
      setError(res.message ?? "Kode pemulihan tidak valid.");
      return;
    }

    showToast({
      message: "Masuk dengan kode pemulihan sekali pakai berhasil.",
      tone: "success",
    });
    router.push("/");
  };

  return (
    <div className="mx-auto max-w-md py-6">
      <div className="rounded-[20px] border border-[var(--border)] bg-[var(--bg-card)] p-6 shadow-sm space-y-4">
        {!supabaseMode ? (
          <div className="flex items-start gap-2.5 rounded-[12px] bg-[#FEF3C7]/75 px-3 py-2.5 text-[11px] text-[#92400E] dark:bg-[#78350F]/30 dark:text-[#FDE68A]">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-semibold">
                Mode demo: autentikasi simulasi, bukan keamanan sungguhan
              </p>
              <p className="mt-0.5 opacity-90">
                Email demo: <code>siti.rahmawati@sirkula.id</code> &bull; Sandi:{" "}
                <code>zerohungry-demo-2026</code>
              </p>
            </div>
          </div>
        ) : null}

        {oneTimeRecoveryCodes ? (
          <div className="space-y-3">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#1E6B43]">
                Simpan Sekali Saja
              </p>
              <h1 className="mt-0.5 text-[18px] font-bold text-ink">
                10 Kode Pemulihan 2FA Anda
              </h1>
              <p className="mt-1 text-[12px] text-muted">
                Kode ini hanya ditampilkan satu kali (server hanya menyimpan hash
                SHA-256). Simpan di tempat aman sebelum melanjutkan ke Dasbor.
              </p>
            </div>

            <div className="grid grid-cols-2 gap-1.5 rounded-[12px] border border-[var(--border)] bg-[var(--bg-soft)] p-3 font-mono text-[12px] text-ink">
              {oneTimeRecoveryCodes.map((c) => (
                <span key={c} className="rounded bg-[var(--bg-card)] px-2 py-1 text-center">
                  {c}
                </span>
              ))}
            </div>

            <div className="flex gap-2">
              <GlassButton
                variant="outline"
                onClick={() => {
                  void navigator.clipboard?.writeText(
                    oneTimeRecoveryCodes.join("\n")
                  );
                  showToast({
                    message: "10 kode pemulihan disalin ke papan klip.",
                    tone: "info",
                  });
                }}
                className="h-[38px] flex-1 text-[12.5px]"
              >
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Salin Semua</span>
              </GlassButton>
              <GlassButton
                variant="primary"
                onClick={() => {
                  setOneTimeRecoveryCodes(null);
                  router.push("/");
                }}
                className="h-[38px] flex-1 text-[12.5px]"
              >
                <span>Lanjut ke Dasbor</span>
              </GlassButton>
            </div>
          </div>
        ) : (
          <>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#1E6B43]">
                Langkah{" "}
                {step === "credentials" ? "1/3" : step === "totp" ? "2/3" : "3/3"}
              </p>
              <h1 className="mt-0.5 text-[18px] font-bold text-ink">
                {step === "credentials"
                  ? "Masuk Panel Admin Sirkula"
                  : step === "totp"
                  ? enrollData
                    ? "Aktifkan 2FA Wajib (TOTP)"
                    : "Verifikasi Kode 2FA (TOTP)"
                  : "Gunakan Kode Pemulihan"}
              </h1>
            </div>

            {step === "credentials" ? (
              <form onSubmit={handleCredentials} className="space-y-3">
                <div>
                  <label
                    htmlFor="login-email"
                    className="block text-[12px] font-semibold text-ink mb-1"
                  >
                    Email Admin
                  </label>
                  <div className="relative">
                    <Mail
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted"
                      aria-hidden="true"
                    />
                    <input
                      id="login-email"
                      type="email"
                      autoComplete="username"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="nama@sirkula.id"
                      required
                      className="h-[38px] w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] pl-9 pr-3 text-[13px] text-ink"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="login-password"
                    className="block text-[12px] font-semibold text-ink mb-1"
                  >
                    Kata Sandi
                  </label>
                  <div className="relative">
                    <Lock
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted"
                      aria-hidden="true"
                    />
                    <input
                      id="login-password"
                      type={showPass ? "text" : "password"}
                      autoComplete="current-password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Masukkan kata sandi..."
                      required
                      className="h-[38px] w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] pl-9 pr-9 text-[13px] text-ink"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPass((v) => !v)}
                      aria-label={showPass ? "Sembunyikan sandi" : "Lihat sandi"}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-ink cursor-pointer"
                    >
                      {showPass ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>

                {error ? <p className="text-[12px] text-[#D92D20]">{error}</p> : null}

                <GlassButton
                  type="submit"
                  variant="primary"
                  disabled={loading}
                  className="h-[38px] w-full text-[13px]"
                >
                  {loading ? "Memproses..." : "Lanjutkan"}
                </GlassButton>
              </form>
            ) : step === "totp" ? (
              <form onSubmit={handleTotp} className="space-y-3">
                {enrollData ? (
                  <div className="rounded-[12px] border border-[var(--border)] bg-[var(--bg-soft)] p-3 text-center space-y-2">
                    <p className="text-[11.5px] text-muted">
                      Pindai kode QR ini dengan Google Authenticator / Authy:
                    </p>
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={enrollData.qrSvgDataUrl}
                      alt="QR Pendaftaran 2FA TOTP"
                      className="mx-auto h-40 w-40 rounded-[10px] bg-white p-2 border border-[var(--border)]"
                    />
                  </div>
                ) : null}

                <div>
                  <label
                    htmlFor="login-totp"
                    className="block text-[12px] font-semibold text-ink mb-1"
                  >
                    Kode 6 Digit dari Google Authenticator / Authy
                  </label>
                  <div className="relative">
                    <ShieldCheck
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted"
                      aria-hidden="true"
                    />
                    <input
                      id="login-totp"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      value={totpCode}
                      onChange={(e) => setTotpCode(e.target.value)}
                      placeholder="000000"
                      required
                      className="h-[38px] w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] pl-9 pr-3 text-[14px] tracking-widest text-ink"
                    />
                  </div>
                </div>

                {error ? <p className="text-[12px] text-[#D92D20]">{error}</p> : null}

                <GlassButton
                  type="submit"
                  variant="primary"
                  disabled={loading}
                  className="h-[38px] w-full text-[13px]"
                >
                  {loading ? "Memverifikasi..." : "Verifikasi Kode 2FA"}
                </GlassButton>

                <div className="flex items-center justify-between text-[12px] pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setStep("credentials");
                      setError(null);
                    }}
                    className="inline-flex items-center gap-1 text-muted hover:text-ink cursor-pointer"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Kembali
                  </button>
                  {!enrollData ? (
                    <button
                      type="button"
                      onClick={() => {
                        setStep("recovery");
                        setError(null);
                      }}
                      className="font-semibold text-[#1E6B43] hover:underline cursor-pointer"
                    >
                      Gunakan kode pemulihan
                    </button>
                  ) : null}
                </div>
              </form>
            ) : (
              <form onSubmit={handleRecovery} className="space-y-3">
                <div>
                  <label
                    htmlFor="login-recovery"
                    className="block text-[12px] font-semibold text-ink mb-1"
                  >
                    Kode Pemulihan Sekali Pakai (XXXX-XXXX)
                  </label>
                  <div className="relative">
                    <KeyRound
                      className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted"
                      aria-hidden="true"
                    />
                    <input
                      id="login-recovery"
                      type="text"
                      value={recoveryCode}
                      onChange={(e) => setRecoveryCode(e.target.value)}
                      placeholder="ABCD-EFGH"
                      required
                      className="h-[38px] w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] pl-9 pr-3 text-[13px] uppercase tracking-wider text-ink"
                    />
                  </div>
                </div>

                {error ? <p className="text-[12px] text-[#D92D20]">{error}</p> : null}

                <GlassButton
                  type="submit"
                  variant="primary"
                  disabled={loading}
                  className="h-[38px] w-full text-[13px]"
                >
                  {loading ? "Memverifikasi..." : "Masuk dengan Kode Pemulihan"}
                </GlassButton>

                <button
                  type="button"
                  onClick={() => {
                    setStep("totp");
                    setError(null);
                  }}
                  className="inline-flex items-center gap-1 text-[12px] text-muted hover:text-ink cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Kembali ke TOTP
                </button>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
}
