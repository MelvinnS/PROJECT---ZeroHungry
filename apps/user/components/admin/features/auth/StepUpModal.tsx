"use client";

import React, { useEffect, useState } from "react";
import { Eye, EyeOff, KeyRound, ShieldCheck } from "lucide-react";
import { GlassModal } from "@/components/admin/ui/GlassModal";
import { GlassButton } from "@/components/admin/ui/GlassButton";
import { authAdapter } from "@/lib/admin/auth";
import { isSupabaseDataMode } from "@/lib/admin/data";

interface StepUpModalProps {
  isOpen: boolean;
  actionLabel: string;
  onCancel: () => void;
  onVerified: () => void;
}

export function StepUpModal({
  isOpen,
  actionLabel,
  onCancel,
  onVerified,
}: StepUpModalProps) {
  const [has2FA, setHas2FA] = useState(false);
  const [password, setPassword] = useState("");
  const [totpCode, setTotpCode] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    let active = true;
    authAdapter.sesi().then((snap) => {
      if (active) setHas2FA(snap.twoFactorEnabled);
    });
    return () => {
      active = false;
    };
  }, [isOpen]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    const res = await authAdapter.stepUp(
      has2FA && totpCode.trim()
        ? { kodeTotp: totpCode.trim() }
        : { sandi: password }
    );
    setSubmitting(false);

    if (!res.ok) {
      setError(res.message ?? "Verifikasi ulang gagal.");
      return;
    }

    setPassword("");
    setTotpCode("");
    onVerified();
  };

  return (
    <GlassModal
      isOpen={isOpen}
      onClose={onCancel}
      maxWidthClass="max-w-md"
      title="Verifikasi Ulang Keamanan (Step-Up)"
      description={`Aksi sensitif "${actionLabel}" membutuhkan verifikasi ulang (berlaku 5 menit).`}
    >
      <form onSubmit={handleSubmit} className="space-y-3">
        {!isSupabaseDataMode() ? (
          <div className="rounded-[10px] bg-[#FEF3C7]/70 px-3 py-2 text-[11px] text-[#92400E] dark:bg-[#78350F]/30 dark:text-[#FDE68A]">
            Mode demo: autentikasi simulasi, bukan keamanan sungguhan. Sandi
            bawaan demo: <code className="font-bold">zerohungry-demo-2026</code>
          </div>
        ) : null}

        {has2FA ? (
          <div>
            <label
              htmlFor="stepup-totp"
              className="block text-[12px] font-semibold text-ink mb-1"
            >
              Kode TOTP 6 Digit (atau isi sandi di bawah)
            </label>
            <div className="relative">
              <ShieldCheck
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted"
                aria-hidden="true"
              />
              <input
                id="stepup-totp"
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value)}
                placeholder="123456"
                className="h-[38px] w-full rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] pl-9 pr-3 text-[13px] text-ink"
              />
            </div>
          </div>
        ) : null}

        <div>
          <label
            htmlFor="stepup-pass"
            className="block text-[12px] font-semibold text-ink mb-1"
          >
            Kata Sandi Akun Admin
          </label>
          <div className="relative">
            <KeyRound
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted"
              aria-hidden="true"
            />
            <input
              id="stepup-pass"
              type={showPass ? "text" : "password"}
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Masukkan kata sandi..."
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

        <div className="flex justify-end gap-2 pt-1">
          <GlassButton
            type="button"
            variant="outline"
            onClick={onCancel}
            className="h-[34px] px-3 text-[12px]"
          >
            Batal
          </GlassButton>
          <GlassButton
            type="submit"
            variant="primary"
            disabled={submitting}
            className="h-[34px] px-4 text-[12px]"
          >
            {submitting ? "Memverifikasi..." : "Verifikasi & Lanjut"}
          </GlassButton>
        </div>
      </form>
    </GlassModal>
  );
}
