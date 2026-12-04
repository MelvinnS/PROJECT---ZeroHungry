"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  LogOut,
  ShieldCheck,
} from "lucide-react";
import { Logo } from "@/components/ui/Logo";
import { Button } from "@/components/ui/Button";
import { createClient } from "@/lib/supabase/client";
import { buildAuthCallbackUrl, terjemahAuthError } from "@/lib/auth-client";
import { GENERIC_INVITE_ERROR } from "@/lib/admin/invite-code";

const PENDING_INVITE_STORAGE_KEY = "sirkula_pending_admin_invite_code";

interface AdminRegisterCardProps {
  isConfigured: boolean;
  currentUser: { id: string; nama: string } | null;
  initialStep?: "daftar" | "redeem";
  initialError?: string | null;
}

export const AdminRegisterCard: React.FC<AdminRegisterCardProps> = ({
  isConfigured,
  currentUser,
  initialStep = "daftar",
  initialError = null,
}) => {
  const [signedInUser, setSignedInUser] = useState(currentUser);
  const [mode, setMode] = useState<"daftar" | "masuk">(
    initialStep === "redeem" && !currentUser ? "masuk" : "daftar"
  );

  // Form daftar baru
  const [nama, setNama] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // Kode undangan
  const [kode, setKode] = useState("");

  // State umpan balik
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [serverError, setServerError] = useState<string | null>(initialError);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const namaRef = useRef<HTMLInputElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const kodeRef = useRef<HTMLInputElement>(null);

  // Pulihkan kode undangan sementara dari sessionStorage (jika baru selesai konfirmasi email)
  useEffect(() => {
    let raf: number | null = null;
    try {
      const saved = window.sessionStorage.getItem(PENDING_INVITE_STORAGE_KEY);
      if (saved) {
        raf = window.requestAnimationFrame(() => setKode(saved));
      }
    } catch {
      // abaikan jika sessionStorage dibatasi browser
    }
    return () => {
      if (raf !== null) window.cancelAnimationFrame(raf);
    };
  }, []);

  const isValidEmail = (val: string) =>
    /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim());

  const clearPendingCode = () => {
    try {
      window.sessionStorage.removeItem(PENDING_INVITE_STORAGE_KEY);
    } catch {
      // abaikan
    }
  };

  const redeemInviteCode = async (rawCode: string): Promise<boolean> => {
    const res = await fetch("/api/admin/invites/redeem", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify({ kode: rawCode.trim() }),
    });

    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json?.ok) {
      setServerError(
        typeof json?.error === "string" && json.error.trim().length > 0
          ? json.error
          : GENERIC_INVITE_ERROR
      );
      return false;
    }

    clearPendingCode();
    window.location.assign("/dashboard/admin");
    return true;
  };

  // Alur 1: Daftar akun baru biasa (role tetap non-admin) lalu tukar kode undangan
  const handleSignUpAndRedeem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isConfigured || isLoading) return;

    const newErrors: Record<string, string> = {};
    const trimmedNama = nama.trim();
    if (!trimmedNama || trimmedNama.length < 2 || trimmedNama.length > 60) {
      newErrors.nama = "Nama lengkap wajib diisi (2-60 karakter).";
    }
    if (!email.trim()) {
      newErrors.email = "Email wajib diisi.";
    } else if (!isValidEmail(email)) {
      newErrors.email = "Format email tidak valid.";
    }
    if (!password || password.length < 8) {
      newErrors.password = "Kata sandi minimal 8 karakter.";
    }
    if (!kode.trim()) {
      newErrors.kode = "Kode undangan wajib diisi.";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      if (newErrors.nama) namaRef.current?.focus();
      else if (newErrors.email) emailRef.current?.focus();
      else if (newErrors.password) passwordRef.current?.focus();
      else if (newErrors.kode) kodeRef.current?.focus();
      return;
    }

    setErrors({});
    setServerError(null);
    setInfoMessage(null);
    setIsLoading(true);

    try {
      const supabase = createClient();
      const emailRedirectTo = buildAuthCallbackUrl(
        typeof window !== "undefined" ? window.location.origin : undefined,
        "/admin/daftar?step=redeem"
      );

      // Pendaftaran biasa: role selalu non-admin (dipaksa ulang oleh trigger handle_new_user)
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          ...(emailRedirectTo ? { emailRedirectTo } : {}),
          data: {
            nama: trimmedNama,
            role: "rumah_tangga",
          },
        },
      });

      if (error) {
        setServerError(terjemahAuthError(error));
        setIsLoading(false);
        return;
      }

      if (data.session && data.user) {
        setSignedInUser({ id: data.user.id, nama: trimmedNama });
        const ok = await redeemInviteCode(kode);
        if (!ok) {
          setInfoMessage(
            "Akun Anda terdaftar sebagai pengguna biasa. Periksa kembali kode undangan untuk mengaktifkan akses admin."
          );
          setIsLoading(false);
        }
        return;
      }

      if (data.user) {
        try {
          window.sessionStorage.setItem(PENDING_INVITE_STORAGE_KEY, kode.trim());
        } catch {
          // abaikan
        }
        setInfoMessage(
          "Akun berhasil dibuat sebagai pengguna biasa. Silakan konfirmasi email Anda, lalu kembali ke halaman ini untuk menukarkan kode undangan."
        );
        setIsLoading(false);
        return;
      }

      setServerError(GENERIC_INVITE_ERROR);
      setIsLoading(false);
    } catch (err) {
      setServerError(terjemahAuthError(err));
      setIsLoading(false);
    }
  };

  // Alur 2: Masuk dengan akun yang sudah terdaftar & terkonfirmasi, lalu tukar kode
  const handleSignInAndRedeem = async (e: React.FormEvent) => {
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
    if (!kode.trim()) {
      newErrors.kode = "Kode undangan wajib diisi.";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      if (newErrors.email) emailRef.current?.focus();
      else if (newErrors.password) passwordRef.current?.focus();
      else if (newErrors.kode) kodeRef.current?.focus();
      return;
    }

    setErrors({});
    setServerError(null);
    setInfoMessage(null);
    setIsLoading(true);

    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error || !data.user) {
        setServerError(terjemahAuthError(error));
        setIsLoading(false);
        return;
      }

      setSignedInUser({
        id: data.user.id,
        nama:
          (typeof data.user.user_metadata?.nama === "string" &&
            data.user.user_metadata.nama.trim()) ||
          email.trim(),
      });

      const ok = await redeemInviteCode(kode);
      if (!ok) {
        setIsLoading(false);
      }
    } catch (err) {
      setServerError(terjemahAuthError(err));
      setIsLoading(false);
    }
  };

  // Alur 3: Sudah login sebagai user biasa (mis. baru selesai konfirmasi email), langsung tukar kode
  const handleRedeemOnly = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isConfigured || isLoading) return;

    if (!kode.trim()) {
      setErrors({ kode: "Kode undangan wajib diisi." });
      kodeRef.current?.focus();
      return;
    }

    setErrors({});
    setServerError(null);
    setInfoMessage(null);
    setIsLoading(true);

    try {
      const ok = await redeemInviteCode(kode);
      if (!ok) {
        setIsLoading(false);
      }
    } catch {
      setServerError("Gangguan koneksi jaringan. Periksa internet Anda lalu coba lagi.");
      setIsLoading(false);
    }
  };

  const handleSignOut = async () => {
    clearPendingCode();
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
    } catch {
      // abaikan
    }
    window.location.assign("/admin/daftar");
  };

  return (
    <div className="w-full max-w-md mx-auto">
      <div className="bg-surface rounded-[28px] border border-black/[0.06] p-6 sm:p-8 shadow-[0_4px_24px_rgba(0,0,0,0.04)]">
        {/* Header */}
        <div className="flex flex-col items-center mb-6 text-center">
          <div className="mb-3">
            <Logo width={160} height={50} />
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary-soft px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-primary mb-2.5">
            <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Undangan Resmi Admin</span>
          </span>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-ink tracking-tight mb-1.5">
            Daftar Admin
          </h1>
          <p className="text-xs sm:text-sm text-muted">
            Khusus calon administrator yang memiliki kode undangan dari Super Admin.
          </p>
        </div>

        {!isConfigured && (
          <div
            className="mb-5 p-3.5 rounded-2xl bg-amber-50 border border-amber-200/80 text-amber-900 text-xs sm:text-sm flex items-start gap-2.5"
            role="status"
          >
            <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <p className="leading-snug">
              <strong>Perhatian:</strong> Fitur pendaftaran belum dikonfigurasi.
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

        {infoMessage && (
          <div
            role="status"
            aria-live="polite"
            className="mb-5 p-3.5 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs sm:text-sm flex items-start gap-2.5"
          >
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
            <p className="leading-snug">{infoMessage}</p>
          </div>
        )}

        {signedInUser ? (
          /* Mode penukaran kode untuk akun yang sudah login */
          <form onSubmit={handleRedeemOnly} className="space-y-4" noValidate>
            <div className="p-3.5 rounded-2xl bg-white border border-black/[0.08] flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold text-muted uppercase tracking-wider">
                  Sesi Aktif
                </p>
                <p className="text-sm font-bold text-ink truncate">
                  {signedInUser.nama}
                </p>
              </div>
              <button
                type="button"
                onClick={handleSignOut}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-rose-600 hover:text-rose-700 px-2.5 py-1.5 rounded-full hover:bg-rose-50 transition-colors shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Ganti Akun</span>
              </button>
            </div>

            <div>
              <label
                htmlFor="admin-redeem-kode"
                className="block text-xs sm:text-sm font-semibold text-ink mb-1.5"
              >
                Kode Undangan Admin
              </label>
              <div className="relative">
                <input
                  id="admin-redeem-kode"
                  ref={kodeRef}
                  type="text"
                  autoComplete="off"
                  spellCheck={false}
                  placeholder="XXXX-XXXX-XXXX-XXXX-XXXX"
                  value={kode}
                  onChange={(e) => setKode(e.target.value)}
                  className={`w-full rounded-2xl bg-surface px-4 py-3.5 pl-11 font-mono text-sm text-ink placeholder:text-muted/60 transition-all border border-black/[0.08] focus:border-primary/30 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                    errors.kode ? "border-danger focus:ring-danger/20" : ""
                  }`}
                />
                <KeyRound className="w-4 h-4 text-muted absolute left-4 top-1/2 -translate-y-1/2" />
              </div>
              {errors.kode && (
                <p className="mt-1.5 text-xs text-rose-600 font-medium">
                  {errors.kode}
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
                <span>{isLoading ? "Memverifikasi…" : "Aktifkan Akses Admin"}</span>
                {!isLoading && <ArrowRight className="w-4 h-4" />}
              </Button>
            </div>
          </form>
        ) : (
          <>
            {/* Tab kecil khusus alur undangan admin */}
            <div
              role="tablist"
              aria-label="Mode pendaftaran admin"
              className="bg-black/[0.04] p-1 rounded-full flex gap-1 mb-5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mode === "daftar"}
                onClick={() => {
                  setMode("daftar");
                  setErrors({});
                  setServerError(null);
                }}
                className={`flex-1 py-2 text-xs font-semibold rounded-full transition-all min-h-[40px] ${
                  mode === "daftar"
                    ? "bg-primary text-white shadow-xs"
                    : "text-muted hover:text-ink"
                }`}
              >
                Daftar Baru
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === "masuk"}
                onClick={() => {
                  setMode("masuk");
                  setErrors({});
                  setServerError(null);
                }}
                className={`flex-1 py-2 text-xs font-semibold rounded-full transition-all min-h-[40px] ${
                  mode === "masuk"
                    ? "bg-primary text-white shadow-xs"
                    : "text-muted hover:text-ink"
                }`}
              >
                Masuk & Tukar Kode
              </button>
            </div>

            <form
              onSubmit={
                mode === "daftar" ? handleSignUpAndRedeem : handleSignInAndRedeem
              }
              className="space-y-4"
              noValidate
            >
              {mode === "daftar" && (
                <div>
                  <label
                    htmlFor="admin-daftar-nama"
                    className="block text-xs sm:text-sm font-semibold text-ink mb-1.5"
                  >
                    Nama Lengkap
                  </label>
                  <input
                    id="admin-daftar-nama"
                    ref={namaRef}
                    type="text"
                    autoComplete="name"
                    placeholder="Nama lengkap Anda"
                    value={nama}
                    onChange={(e) => setNama(e.target.value)}
                    className={`w-full rounded-2xl bg-surface px-4 py-3.5 text-sm sm:text-base text-ink placeholder:text-muted/60 transition-all border border-black/[0.08] focus:border-primary/30 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                      errors.nama ? "border-danger focus:ring-danger/20" : ""
                    }`}
                  />
                  {errors.nama && (
                    <p className="mt-1.5 text-xs text-rose-600 font-medium">
                      {errors.nama}
                    </p>
                  )}
                </div>
              )}

              <div>
                <label
                  htmlFor="admin-daftar-email"
                  className="block text-xs sm:text-sm font-semibold text-ink mb-1.5"
                >
                  Email
                </label>
                <input
                  id="admin-daftar-email"
                  ref={emailRef}
                  type="email"
                  autoComplete="email"
                  placeholder="contoh: nama@email.com"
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
                  htmlFor="admin-daftar-password"
                  className="block text-xs sm:text-sm font-semibold text-ink mb-1.5"
                >
                  {mode === "daftar"
                    ? "Kata Sandi (minimal 8 karakter)"
                    : "Kata Sandi"}
                </label>
                <div className="relative">
                  <input
                    id="admin-daftar-password"
                    ref={passwordRef}
                    type={showPassword ? "text" : "password"}
                    autoComplete={
                      mode === "daftar" ? "new-password" : "current-password"
                    }
                    placeholder={
                      mode === "daftar"
                        ? "Minimal 8 karakter"
                        : "Masukkan kata sandi"
                    }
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
              </div>

              <div>
                <label
                  htmlFor="admin-daftar-kode"
                  className="block text-xs sm:text-sm font-semibold text-ink mb-1.5"
                >
                  Kode Undangan Admin
                </label>
                <div className="relative">
                  <input
                    id="admin-daftar-kode"
                    ref={kodeRef}
                    type="text"
                    autoComplete="off"
                    spellCheck={false}
                    placeholder="XXXX-XXXX-XXXX-XXXX-XXXX"
                    value={kode}
                    onChange={(e) => setKode(e.target.value)}
                    className={`w-full rounded-2xl bg-surface px-4 py-3.5 pl-11 font-mono text-sm text-ink placeholder:text-muted/60 transition-all border border-black/[0.08] focus:border-primary/30 focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                      errors.kode ? "border-danger focus:ring-danger/20" : ""
                    }`}
                  />
                  <KeyRound className="w-4 h-4 text-muted absolute left-4 top-1/2 -translate-y-1/2" />
                </div>
                {errors.kode && (
                  <p className="mt-1.5 text-xs text-rose-600 font-medium">
                    {errors.kode}
                  </p>
                )}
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
                  <span>
                    {isLoading
                      ? "Memproses…"
                      : mode === "daftar"
                      ? "Daftar & Aktifkan Admin"
                      : "Masuk & Aktifkan Admin"}
                  </span>
                  {!isLoading && <ArrowRight className="w-4 h-4" />}
                </Button>
              </div>
            </form>
          </>
        )}

        <div className="mt-6 pt-4 border-t border-black/[0.06] text-center">
          <p className="text-xs text-muted">
            Sudah menjadi administrator?{" "}
            <Link
              href="/admin/masuk"
              className="font-bold text-primary hover:underline"
            >
              Masuk Admin
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};
