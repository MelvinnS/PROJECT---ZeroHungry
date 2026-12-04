"use client";

import React, { useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Mail,
} from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { Button } from "@/components/ui/Button";
import { createClient } from "@/lib/supabase/client";
import { buildAuthCallbackUrl } from "@/lib/auth-client";

const GENERIC_RESET_SENT_MESSAGE =
  "Jika email terdaftar, tautan reset kata sandi telah dikirim. Periksa kotak masuk atau folder spam Anda.";

interface LupaSandiCardProps {
  isConfigured: boolean;
  backHref: string;
  initialError?: string | null;
}

export const LupaSandiCard: React.FC<LupaSandiCardProps> = ({
  isConfigured,
  backHref,
  initialError = null,
}) => {
  const [email, setEmail] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(initialError);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const emailRef = useRef<HTMLInputElement>(null);

  const isValidEmail = (val: string) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim());

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isConfigured || isLoading) return;

    if (!email.trim()) {
      setFieldError("Email wajib diisi.");
      emailRef.current?.focus();
      return;
    }
    if (!isValidEmail(email)) {
      setFieldError("Format email tidak valid.");
      emailRef.current?.focus();
      return;
    }

    setFieldError(null);
    setServerError(null);
    setSuccessMessage(null);
    setIsLoading(true);

    try {
      const supabase = createClient();
      const redirectTo = buildAuthCallbackUrl(
        typeof window !== "undefined" ? window.location.origin : undefined,
        "/atur-ulang-sandi"
      );

      const { error } = await supabase.auth.resetPasswordForEmail(
        email.trim(),
        redirectTo ? { redirectTo } : undefined
      );

      if (error) {
        const msg = `${error.code || ""} ${error.message || ""}`.toLowerCase();
        if (
          msg.includes("rate limit") ||
          msg.includes("over_email_send_rate_limit") ||
          msg.includes("too many")
        ) {
          setServerError(
            "Batas pengiriman email tercapai. Tunggu beberapa saat lalu coba lagi."
          );
          setIsLoading(false);
          return;
        }
        if (
          msg.includes("failed to fetch") ||
          msg.includes("network") ||
          msg.includes("timeout")
        ) {
          setServerError(
            "Gangguan koneksi jaringan. Periksa internet Anda lalu coba lagi."
          );
          setIsLoading(false);
          return;
        }
      }

      // Pesan SELALU generik agar tidak membocorkan apakah email terdaftar
      setSuccessMessage(GENERIC_RESET_SENT_MESSAGE);
      setIsLoading(false);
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
            Lupa Kata Sandi
          </h1>
          <p className="text-xs sm:text-sm text-muted">
            Masukkan email akun Anda untuk menerima tautan pengaturan ulang kata sandi.
          </p>
        </div>

        {!isConfigured && (
          <div
            className="mb-5 p-3.5 rounded-2xl bg-amber-50 border border-amber-200/80 text-amber-900 text-xs sm:text-sm flex items-start gap-2.5"
            role="status"
          >
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <p className="leading-snug">
              <strong>Perhatian:</strong> Fitur autentikasi belum dikonfigurasi.
            </p>
          </div>
        )}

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
              htmlFor="lupa-sandi-email"
              className="block text-xs sm:text-sm font-semibold text-ink mb-1.5"
            >
              Email
            </label>
            <div className="relative">
              <input
                id="lupa-sandi-email"
                ref={emailRef}
                type="email"
                autoComplete="email"
                placeholder="contoh: nama@email.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={`w-full rounded-2xl bg-surface px-4 py-3.5 pl-11 text-sm sm:text-base text-ink placeholder:text-muted/60 transition-all border border-black/[0.08] focus:border-primary/30 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                  fieldError ? "border-danger focus:ring-danger/20" : ""
                }`}
              />
              <Mail className="w-4 h-4 text-muted absolute left-4 top-1/2 -translate-y-1/2" />
            </div>
            {fieldError && (
              <p className="mt-1.5 text-xs text-rose-600 font-medium">
                {fieldError}
              </p>
            )}
          </div>

          <div className="pt-1">
            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              disabled={!isConfigured || isLoading}
              className="flex items-center justify-center gap-2 font-bold shadow-md"
            >
              <span>{isLoading ? "Mengirim…" : "Kirim Tautan Reset"}</span>
              {!isLoading && <ArrowRight className="w-4 h-4" />}
            </Button>
          </div>
        </form>

        <div className="mt-6 pt-4 border-t border-black/[0.06] text-center">
          <Link
            href={backHref}
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-primary hover:underline"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Kembali ke halaman masuk</span>
          </Link>
        </div>
      </div>
    </div>
  );
};
