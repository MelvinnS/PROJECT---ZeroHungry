"use client";

import React, { useState, useRef } from "react";
import Link from "next/link";
import {
  ArrowRight,
  Eye,
  EyeOff,
  AlertCircle,
  ShieldCheck,
} from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { Button } from "@/components/ui/Button";
import { createClient } from "@/lib/supabase/client";
import { sanitizeAdminNext } from "@/lib/auth-client";

interface AdminAuthCardProps {
  nextUrl: string;
  isConfigured: boolean;
  initialError?: string | null;
}

export const AdminAuthCard: React.FC<AdminAuthCardProps> = ({
  nextUrl,
  isConfigured,
  initialError = null,
}) => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(initialError);
  const [isLoading, setIsLoading] = useState(false);

  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);

  const isValidEmail = (val: string) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim());

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isConfigured || isLoading) return;

    const newErrors: Record<string, string> = {};
    if (!email.trim()) {
      newErrors.email = "Email wajib diisi.";
    } else if (!isValidEmail(email)) {
      newErrors.email = "Format email tidak valid.";
    }

    if (!password) {
      newErrors.password = "Kata sandi wajib diisi.";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      if (newErrors.email) emailRef.current?.focus();
      else if (newErrors.password) passwordRef.current?.focus();
      return;
    }

    setErrors({});
    setServerError(null);
    setIsLoading(true);

    try {
      const safeNext = sanitizeAdminNext(nextUrl);
      const res = await fetch("/api/admin/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          email: email.trim(),
          password,
          next: safeNext,
        }),
      });

      const json = await res.json().catch(() => ({}));

      if (!res.ok || !json?.ok) {
        // Jika sesi bukan admin (403), pastikan sesi lokal browser juga bersih
        if (res.status === 403) {
          try {
            const supabase = createClient();
            await supabase.auth.signOut();
          } catch {
            // abaikan error signOut lokal
          }
        }
        setServerError(
          typeof json?.error === "string"
            ? json.error
            : "Email atau kata sandi salah."
        );
        setIsLoading(false);
        return;
      }

      const destination = sanitizeAdminNext(json.redirectTo ?? safeNext);
      window.location.assign(destination);
    } catch {
      setServerError("Terjadi gangguan jaringan. Coba lagi.");
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto">
      <div className="bg-surface rounded-[28px] border border-black/[0.06] p-6 sm:p-8 shadow-[0_4px_24px_rgba(0,0,0,0.04)]">
        {/* Logo & Identitas Panel Admin */}
        <div className="flex flex-col items-center mb-6 text-center">
          <div className="mb-3">
            <Logo width={160} height={50} />
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-primary mb-2.5">
            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Panel Sirkula</span>
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight mb-1.5">
            Masuk Admin
          </h1>
          <p className="text-xs sm:text-sm text-muted">
            Khusus pengelola resmi platform penyelamatan pangan.
          </p>
        </div>

        {/* Notifikasi Belum Dikonfigurasi */}
        {!isConfigured && (
          <div
            className="mb-5 p-3.5 rounded-2xl bg-amber-50 border border-amber-200/80 text-amber-900 text-xs sm:text-sm flex items-start gap-2.5"
            role="status"
          >
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <p className="leading-snug">
              <strong>Perhatian:</strong> Fitur masuk belum dikonfigurasi.
              Hubungi tim pengembang.
            </p>
          </div>
        )}

        {/* Notifikasi Error Server */}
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

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label
              htmlFor="admin-masuk-email"
              className="block text-xs sm:text-sm font-semibold text-ink mb-1.5"
            >
              Email
            </label>
            <input
              id="admin-masuk-email"
              ref={emailRef}
              type="email"
              autoComplete="email"
              placeholder="contoh: admin@sirkula.id"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={`w-full rounded-2xl bg-surface px-4 py-3.5 text-sm sm:text-base text-ink placeholder:text-muted/60 transition-all border border-black/[0.08] focus:border-primary/30 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                errors.email ? "border-danger focus:ring-danger/20" : ""
              }`}
            />
            {errors.email && (
              <p className="mt-1.5 text-xs text-rose-600 font-medium">
                {errors.email}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="admin-masuk-password"
              className="block text-xs sm:text-sm font-semibold text-ink mb-1.5"
            >
              Kata Sandi
            </label>
            <div className="relative">
              <input
                id="admin-masuk-password"
                ref={passwordRef}
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Masukkan kata sandi"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`w-full rounded-2xl bg-surface px-4 py-3.5 pr-12 text-sm sm:text-base text-ink placeholder:text-muted/60 transition-all border border-black/[0.08] focus:border-primary/30 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                  errors.password ? "border-danger focus:ring-danger/20" : ""
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={
                  showPassword
                    ? "Sembunyikan kata sandi"
                    : "Tampilkan kata sandi"
                }
                className="absolute right-3 top-1/2 -translate-y-1/2 p-2 text-muted hover:text-ink transition-colors rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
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
            <div className="mt-2 flex justify-end">
              <Link
                href="/lupa-sandi?from=admin"
                className="text-xs font-semibold text-primary hover:underline"
              >
                Lupa kata sandi?
              </Link>
            </div>
          </div>

          <div className="pt-2">
            <Button
              type="submit"
              variant="primary"
              size="lg"
              fullWidth
              disabled={!isConfigured || isLoading}
              className="flex items-center justify-center gap-2 font-bold shadow-md"
            >
              <span>{isLoading ? "Memproses…" : "Masuk Admin"}</span>
              {!isLoading && <ArrowRight className="w-4 h-4" />}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};
