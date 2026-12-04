"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
} from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { Button } from "@/components/ui/Button";

interface AturUlangSandiCardProps {
  hasValidRecoverySession: boolean;
}

export const AturUlangSandiCard: React.FC<AturUlangSandiCardProps> = ({
  hasValidRecoverySession,
}) => {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const passwordRef = useRef<HTMLInputElement>(null);
  const confirmRef = useRef<HTMLInputElement>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!hasValidRecoverySession || isLoading) return;

    const newErrors: Record<string, string> = {};
    if (!password || password.length < 8) {
      newErrors.password = "Kata sandi minimal 8 karakter.";
    }
    if (confirmPassword !== password) {
      newErrors.confirmPassword = "Konfirmasi kata sandi tidak cocok.";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      if (newErrors.password) passwordRef.current?.focus();
      else if (newErrors.confirmPassword) confirmRef.current?.focus();
      return;
    }

    setErrors({});
    setServerError(null);
    setIsLoading(true);

    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({ password, confirmPassword }),
      });

      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json?.ok) {
        setServerError(
          typeof json?.error === "string"
            ? json.error
            : "Gagal memperbarui kata sandi. Silakan minta tautan baru."
        );
        setIsLoading(false);
        return;
      }

      const destination =
        json.redirectTo === "/admin/masuk" ? "/admin/masuk" : "/masuk";
      setSuccessMessage(
        "Kata sandi berhasil diperbarui. Mengarahkan ke halaman masuk…"
      );
      window.location.assign(destination);
    } catch {
      setServerError(
        "Gangguan koneksi jaringan. Periksa internet Anda lalu coba lagi."
      );
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto">
      <div className="bg-surface rounded-[28px] border border-black/[0.06] p-6 sm:p-8 shadow-[0_4px_24px_rgba(0,0,0,0.04)]">
        <div className="flex flex-col items-center mb-6 text-center">
          <div className="mb-3">
            <Logo width={160} height={50} />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight mb-1.5">
            Atur Ulang Kata Sandi
          </h1>
          <p className="text-xs sm:text-sm text-muted">
            Buat kata sandi baru minimal 8 karakter untuk akun Anda.
          </p>
        </div>

        {!hasValidRecoverySession ? (
          <div className="space-y-4 text-center">
            <div
              role="alert"
              className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm flex items-start gap-2.5 text-left"
            >
              <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
              <p className="leading-snug">
                Sesi pemulihan kata sandi tidak ditemukan atau tautan sudah
                kedaluwarsa. Silakan minta tautan reset baru.
              </p>
            </div>
            <Link
              href="/lupa-sandi"
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-primary px-6 py-3 text-sm font-bold text-white hover:bg-primary/90 transition-colors"
            >
              <span>Minta Tautan Reset Baru</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        ) : (
          <>
            {serverError && (
              <div
                role="alert"
                aria-live="polite"
                className="mb-5 p-3.5 rounded-2xl bg-rose-50 border border-rose-200 text-rose-800 text-xs sm:text-sm flex items-start gap-2.5"
              >
                <AlertCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                <p className="leading-snug">{serverError}</p>
              </div>
            )}

            {successMessage && (
              <div
                role="status"
                aria-live="polite"
                className="mb-5 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs sm:text-sm flex items-start gap-2.5"
              >
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                <p className="leading-snug">{successMessage}</p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4" noValidate>
              <div>
                <label
                  htmlFor="reset-password"
                  className="block text-xs sm:text-sm font-semibold text-ink mb-1.5"
                >
                  Kata Sandi Baru (minimal 8 karakter)
                </label>
                <div className="relative">
                  <input
                    id="reset-password"
                    ref={passwordRef}
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Minimal 8 karakter"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className={`w-full rounded-2xl bg-surface px-4 py-3.5 pl-11 pr-12 text-sm sm:text-base text-ink placeholder:text-muted/60 transition-all border border-black/[0.08] focus:border-primary/30 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                      errors.password ? "border-danger focus:ring-danger/20" : ""
                    }`}
                  />
                  <Lock className="w-4 h-4 text-muted absolute left-4 top-1/2 -translate-y-1/2" />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={
                      showPassword
                        ? "Sembunyikan kata sandi"
                        : "Tampilkan kata sandi"
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-2 text-muted hover:text-ink transition-colors rounded-full"
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
                {errors.password && (
                  <p className="mt-1.5 text-xs text-rose-600 font-medium">
                    {errors.password}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="reset-confirm-password"
                  className="block text-xs sm:text-sm font-semibold text-ink mb-1.5"
                >
                  Konfirmasi Kata Sandi Baru
                </label>
                <div className="relative">
                  <input
                    id="reset-confirm-password"
                    ref={confirmRef}
                    type={showPassword ? "text" : "password"}
                    autoComplete="new-password"
                    placeholder="Ulangi kata sandi baru"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className={`w-full rounded-2xl bg-surface px-4 py-3.5 pl-11 text-sm sm:text-base text-ink placeholder:text-muted/60 transition-all border border-black/[0.08] focus:border-primary/30 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                      errors.confirmPassword
                        ? "border-danger focus:ring-danger/20"
                        : ""
                    }`}
                  />
                  <Lock className="w-4 h-4 text-muted absolute left-4 top-1/2 -translate-y-1/2" />
                </div>
                {errors.confirmPassword && (
                  <p className="mt-1.5 text-xs text-rose-600 font-medium">
                    {errors.confirmPassword}
                  </p>
                )}
              </div>

              <div className="pt-2">
                <Button
                  type="submit"
                  variant="primary"
                  size="lg"
                  fullWidth
                  disabled={isLoading}
                  className="flex items-center justify-center gap-2 font-bold shadow-md"
                >
                  <span>{isLoading ? "Menyimpan…" : "Simpan Kata Sandi Baru"}</span>
                  {!isLoading && <ArrowRight className="w-4 h-4" />}
                </Button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
};
