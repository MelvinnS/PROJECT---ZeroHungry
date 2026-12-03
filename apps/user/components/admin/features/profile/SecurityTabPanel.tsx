"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Copy,
  Download,
  Eye,
  EyeOff,
  KeyRound,
  Laptop,
  Printer,
  ShieldCheck,
  ShieldOff,
} from "lucide-react";
import { GlassButton } from "@/components/admin/ui/GlassButton";
import { useToast } from "@/components/admin/ui/ToastProvider";
import { useAdminStore } from "@/lib/admin/admin-store";
import { authAdapter, isStepUpValid } from "@/lib/admin/auth";
import { isSupabaseDataMode } from "@/lib/admin/data";
import type { AuthStateSnapshot, Enroll2FAResult } from "@/lib/admin/auth/types";
import {
  evaluatePasswordStrength,
  validatePasswordChange,
} from "@/lib/admin/profile-validation";
import { StepUpModal } from "@/components/admin/features/auth/StepUpModal";

interface SecurityTabPanelProps {
  fullName: string;
  email: string;
}

export function SecurityTabPanel({ fullName, email }: SecurityTabPanelProps) {
  const { showToast } = useToast();
  const { addAuditLog } = useAdminStore();

  const [snapshot, setSnapshot] = useState<AuthStateSnapshot | null>(null);

  // Form ubah sandi (NIST 800-63B)
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showNewPass, setShowNewPass] = useState(false);
  const [pwError, setPwError] = useState<string | null>(null);

  // Pendaftaran 2FA TOTP
  const [enrollData, setEnrollData] = useState<Enroll2FAResult | null>(null);
  const [verifyCode, setVerifyCode] = useState("");
  const [freshRecoveryCodes, setFreshRecoveryCodes] = useState<string[] | null>(
    null
  );
  const [showRecoveryManager, setShowRecoveryManager] = useState(false);

  // Step-up action queue
  const [stepUpAction, setStepUpAction] = useState<{
    label: string;
    run: () => Promise<void>;
  } | null>(null);

  const refreshSnapshot = async () => {
    const snap = await authAdapter.sesi();
    setSnapshot(snap);
  };

  useEffect(() => {
    let active = true;
    authAdapter.sesi().then((snap) => {
      if (active) setSnapshot(snap);
    });
    return () => {
      active = false;
    };
  }, []);

  const pwStrength = evaluatePasswordStrength(newPassword, { fullName, email });

  const runWithStepUp = async (label: string, action: () => Promise<void>) => {
    const snap = await authAdapter.sesi();
    if (isStepUpValid(snap)) {
      await action();
      return;
    }
    setStepUpAction({ label, run: action });
  };

  const executeChangePassword = async () => {
    const res = await authAdapter.ubahSandi({
      sandiLama: currentPassword,
      sandiBaru: newPassword,
      konfirmasiSandi: confirmPassword,
      namaPengguna: fullName,
      emailPengguna: email,
    });
    if (!res.ok) {
      setPwError(res.message ?? "Gagal memperbarui sandi.");
      return;
    }
    setPwError(null);
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
    addAuditLog("Mengubah kata sandi admin", email, "profile");
    showToast({ message: "Kata sandi berhasil diperbarui.", tone: "success" });
    await refreshSnapshot();
  };

  const handlePasswordSubmit = async () => {
    const errs = validatePasswordChange({
      currentPassword,
      newPassword,
      confirmPassword,
      fullName,
      email,
    });
    const first = errs.currentPassword ?? errs.newPassword ?? errs.confirmPassword;
    if (first) {
      setPwError(first);
      return;
    }
    setPwError(null);
    await runWithStepUp("Ubah Kata Sandi", executeChangePassword);
  };

  const handleStartEnroll2FA = async () => {
    const res = await authAdapter.daftarkan2FA(email || "admin@sirkula.id");
    setEnrollData(res);
    setVerifyCode("");
    setFreshRecoveryCodes(null);
  };

  const handleConfirmEnroll2FA = async () => {
    if (!enrollData) return;
    const res = await authAdapter.verifikasi2FA(verifyCode, enrollData.secret);
    if (!res.ok) {
      showToast({
        message: res.message ?? "Kode verifikasi tidak valid.",
        tone: "warning",
      });
      return;
    }
    setEnrollData(null);
    setVerifyCode("");
    setFreshRecoveryCodes(res.data?.recoveryCodes ?? []);
    addAuditLog("Mengaktifkan 2FA TOTP", email, "profile");
    showToast({ message: "2FA TOTP berhasil diaktifkan!", tone: "success" });
    await refreshSnapshot();
  };

  const handleDisable2FA = async () => {
    await runWithStepUp("Nonaktifkan 2FA", async () => {
      const res = await authAdapter.nonaktifkan2FA();
      if (!res.ok) {
        showToast({
          message: res.message ?? "Gagal menonaktifkan 2FA.",
          tone: "warning",
        });
        return;
      }
      setFreshRecoveryCodes(null);
      setShowRecoveryManager(false);
      addAuditLog("Menonaktifkan 2FA TOTP", email, "profile");
      showToast({ message: "2FA dinonaktifkan.", tone: "info" });
      await refreshSnapshot();
    });
  };

  const downloadRecoveryTxt = (codes: string[]) => {
    const content = [
      "Sirkula Admin — Kode Pemulihan 2FA (Sekali Pakai)",
      `Akun: ${email}`,
      "",
      ...codes,
    ].join("\n");
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "zerohungry-recovery-codes.txt";
    a.click();
    URL.revokeObjectURL(url);
  };

  const active2FA = snapshot?.twoFactorEnabled ?? false;

  return (
    <div className="space-y-4">
      {/* Banner Mode Demo (hanya pada mode demo) */}
      {!isSupabaseDataMode() ? (
        <div className="flex items-start gap-2 rounded-[12px] bg-[#FEF3C7]/75 px-3 py-2.5 text-[11px] text-[#92400E] dark:bg-[#78350F]/30 dark:text-[#FDE68A]">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="flex-1 min-w-0">
            <p className="font-semibold">
              Mode demo: autentikasi simulasi, bukan keamanan sungguhan.
            </p>
            <p className="mt-0.5 opacity-90">
              Rahasia demo disimpan di peramban; di produksi wajib dikelola di
              server.{" "}
              <Link
                href="/dashboard/admin/masuk"
                className="font-bold underline hover:opacity-80"
              >
                Uji Alur Masuk 3 Langkah &rarr;
              </Link>
            </p>
          </div>
        </div>
      ) : null}

      {/* Ubah Kata Sandi (NIST 800-63B) */}
      <div className="rounded-[12px] bg-[var(--bg-soft)] border border-[var(--border)] p-3.5 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[13px] font-semibold text-ink">
            Ubah Kata Sandi (NIST 800-63B)
          </h3>
          <span className="text-[10px] text-muted">
            Min. 8 karakter (disarankan 12+ karakter)
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          <input
            type="password"
            autoComplete="current-password"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Sandi saat ini"
            aria-label="Kata sandi saat ini"
            className="h-[36px] rounded-[10px] bg-bg-inner border border-[var(--border)] px-3 text-[12px] text-ink"
          />
          <div className="relative">
            <input
              type={showNewPass ? "text" : "password"}
              autoComplete="new-password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Sandi baru"
              aria-label="Kata sandi baru"
              className="h-[36px] w-full rounded-[10px] bg-bg-inner border border-[var(--border)] pl-3 pr-8 text-[12px] text-ink"
            />
            <button
              type="button"
              onClick={() => setShowNewPass((v) => !v)}
              aria-label={showNewPass ? "Sembunyikan sandi" : "Lihat sandi"}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted hover:text-ink cursor-pointer"
            >
              {showNewPass ? (
                <EyeOff className="h-3.5 w-3.5" />
              ) : (
                <Eye className="h-3.5 w-3.5" />
              )}
            </button>
          </div>
          <input
            type={showNewPass ? "text" : "password"}
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Konfirmasi sandi"
            aria-label="Konfirmasi kata sandi"
            className="h-[36px] rounded-[10px] bg-bg-inner border border-[var(--border)] px-3 text-[12px] text-ink"
          />
        </div>

        {newPassword ? (
          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="text-muted">
              Kekuatan:{" "}
              <strong className="text-[#1E6B43]">{pwStrength.label}</strong>
            </span>
            <span className="text-muted">
              Tanpa syarat simbol wajib &bull; dicek terhadap daftar sandi umum
            </span>
          </div>
        ) : null}

        {pwError ? (
          <p role="alert" className="text-xs text-[#D92D20]">
            {pwError}
          </p>
        ) : null}

        <div className="flex justify-end">
          <GlassButton
            variant="outline"
            onClick={handlePasswordSubmit}
            className="h-[32px] px-3.5 text-[12px]"
          >
            Perbarui Kata Sandi
          </GlassButton>
        </div>
      </div>

      {/* Status & Pendaftaran 2FA TOTP (RFC 6238) */}
      <div className="rounded-[12px] bg-[var(--bg-soft)] border border-[var(--border)] p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            {active2FA ? (
              <ShieldCheck className="h-5 w-5 text-[#1E6B43]" />
            ) : (
              <ShieldOff className="h-5 w-5 text-muted" />
            )}
            <div>
              <p className="text-[13px] font-semibold text-ink">
                Autentikasi Dua Langkah (TOTP RFC 6238){" "}
                <span
                  className={`ml-1 inline-flex rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    active2FA
                      ? "bg-[var(--mint-100)] text-[#1E6B43]"
                      : "bg-bg-inner text-muted border border-[var(--border)]"
                  }`}
                >
                  {active2FA ? "Aktif" : "Nonaktif"}
                </span>
              </p>
              <p className="text-[11px] text-muted">
                Kompatibel dengan Google Authenticator &amp; Authy (HMAC-SHA1,
                30 dtk, 6 digit)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {!active2FA ? (
              <GlassButton
                variant="primary"
                onClick={handleStartEnroll2FA}
                className="h-[30px] px-3 text-[11px]"
              >
                Atur 2FA
              </GlassButton>
            ) : (
              <>
                <GlassButton
                  variant="outline"
                  onClick={() => setShowRecoveryManager((v) => !v)}
                  className="h-[30px] px-2.5 text-[11px]"
                >
                  <KeyRound className="h-3 w-3" />
                  Kelola Kode Pemulihan
                </GlassButton>
                <GlassButton
                  variant="outline"
                  onClick={handleDisable2FA}
                  className="h-[30px] px-2.5 text-[11px] text-[#D92D20]"
                >
                  Nonaktifkan 2FA
                </GlassButton>
              </>
            )}
          </div>
        </div>

        {/* Wizard Pendaftaran QR + Kunci Manual */}
        {enrollData ? (
          <div className="rounded-[12px] border border-[var(--border)] bg-bg-inner p-3 space-y-3">
            <div className="flex flex-col sm:flex-row items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={enrollData.qrSvgDataUrl}
                alt="Kode QR TOTP 2FA"
                className="h-28 w-28 shrink-0 rounded-lg border border-[var(--border)] bg-white p-1"
              />
              <div className="min-w-0 flex-1 space-y-1.5">
                <p className="text-[12px] font-semibold text-ink">
                  1. Pindai QR di Google Authenticator / Authy
                </p>
                <p className="text-[11px] text-muted">
                  Atau masukkan kunci manual Base32 berikut:
                </p>
                <div className="flex items-center gap-1.5">
                  <code className="flex-1 truncate rounded bg-[var(--bg-soft)] px-2 py-1 text-[11px] font-mono text-ink border border-[var(--border)]">
                    {enrollData.secret}
                  </code>
                  <GlassButton
                    variant="outline"
                    onClick={() => {
                      void navigator.clipboard?.writeText(enrollData.secret);
                      showToast({
                        message: "Kunci rahasia disalin.",
                        tone: "info",
                      });
                    }}
                    aria-label="Salin kunci manual 2FA"
                    className="h-[28px] px-2 text-[11px]"
                  >
                    <Copy className="h-3 w-3" />
                  </GlassButton>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={verifyCode}
                onChange={(e) => setVerifyCode(e.target.value)}
                placeholder="Masukkan kode 6 digit..."
                aria-label="Kode verifikasi 2FA 6 digit"
                className="h-[34px] flex-1 min-w-[160px] rounded-[10px] border border-[var(--border)] bg-[var(--bg-soft)] px-3 text-[12px] text-ink"
              />
              <GlassButton
                variant="outline"
                onClick={() => setEnrollData(null)}
                className="h-[34px] px-3 text-[11px]"
              >
                Batal
              </GlassButton>
              <GlassButton
                variant="primary"
                onClick={handleConfirmEnroll2FA}
                className="h-[34px] px-3.5 text-[11px]"
              >
                Verifikasi &amp; Aktifkan
              </GlassButton>
            </div>
          </div>
        ) : null}

        {/* 10 Kode Pemulihan (Tampil Sekali / Pengelola) */}
        {freshRecoveryCodes || showRecoveryManager ? (
          <div className="rounded-[12px] border border-[var(--border)] bg-bg-inner p-3 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[12px] font-semibold text-ink">
                Kode Pemulihan Sekali Pakai (
                {(freshRecoveryCodes ?? snapshot?.recoveryCodes ?? []).length}{" "}
                tersisa)
              </p>
              <div className="flex items-center gap-1.5">
                <GlassButton
                  variant="outline"
                  onClick={() => {
                    const list =
                      freshRecoveryCodes ?? snapshot?.recoveryCodes ?? [];
                    void navigator.clipboard?.writeText(list.join("\n"));
                    showToast({
                      message: "Kode pemulihan disalin.",
                      tone: "info",
                    });
                  }}
                  className="h-[26px] px-2 text-[11px]"
                >
                  <Copy className="h-3 w-3" />
                  Salin
                </GlassButton>
                <GlassButton
                  variant="outline"
                  onClick={() =>
                    downloadRecoveryTxt(
                      freshRecoveryCodes ?? snapshot?.recoveryCodes ?? []
                    )
                  }
                  className="h-[26px] px-2 text-[11px]"
                >
                  <Download className="h-3 w-3" />
                  Unduh
                </GlassButton>
                <GlassButton
                  variant="outline"
                  onClick={() => window.print()}
                  className="h-[26px] px-2 text-[11px]"
                >
                  <Printer className="h-3 w-3" />
                  Cetak
                </GlassButton>
              </div>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
              {(freshRecoveryCodes ?? snapshot?.recoveryCodes ?? []).map(
                (code) => (
                  <code
                    key={code}
                    className="rounded bg-[var(--bg-soft)] px-2 py-1 text-center text-[11px] font-mono text-ink border border-[var(--border)]"
                  >
                    {code}
                  </code>
                )
              )}
            </div>
            {showRecoveryManager ? (
              <div className="flex justify-end">
                <GlassButton
                  variant="outline"
                  onClick={async () => {
                    const res = await authAdapter.kodePemulihan();
                    setFreshRecoveryCodes(res.data?.codes ?? []);
                    addAuditLog(
                      "Membuat ulang kode pemulihan 2FA",
                      email,
                      "profile"
                    );
                    await refreshSnapshot();
                    showToast({
                      message: "10 kode pemulihan baru dibuat.",
                      tone: "success",
                    });
                  }}
                  className="h-[28px] px-2.5 text-[11px]"
                >
                  Buat Ulang 10 Kode
                </GlassButton>
              </div>
            ) : null}
          </div>
        ) : null}

        {/* Kebijakan Super Admin */}
        <label className="flex items-center justify-between gap-2 pt-1 border-t border-[var(--border)] cursor-pointer">
          <div>
            <p className="text-[12px] font-semibold text-ink">
              Kebijakan Super Admin: Wajibkan 2FA untuk semua admin
            </p>
            <p className="text-[10px] text-muted">
              Mencegah akun admin menonaktifkan 2FA selama kebijakan aktif
            </p>
          </div>
          <input
            type="checkbox"
            checked={snapshot?.require2FAForAllAdmins ?? false}
            onChange={async (e) => {
              const next = e.target.checked;
              await authAdapter.aturWajib2FA(next);
              addAuditLog(
                next
                  ? "Mewajibkan 2FA untuk semua admin"
                  : "Mencabut kewajiban 2FA admin",
                "Kebijakan Keamanan",
                "system"
              );
              await refreshSnapshot();
              showToast({
                message: next
                  ? "Kebijakan wajib 2FA diaktifkan."
                  : "Kebijakan wajib 2FA dinonaktifkan.",
                tone: "info",
              });
            }}
            className="h-4 w-4 accent-[#1E6B43]"
          />
        </label>
      </div>

      {/* Daftar Sesi Perangkat */}
      <div className="rounded-[12px] bg-[var(--bg-soft)] border border-[var(--border)] p-3.5 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-[13px] font-semibold text-ink">
            {isSupabaseDataMode()
              ? "Sesi Perangkat Aktif"
              : "Sesi Perangkat Aktif (Mode Demo)"}
          </h3>
          <button
            type="button"
            onClick={async () => {
              await authAdapter.keluarPerangkatLain();
              addAuditLog("Mengeluarkan sesi perangkat lain", email, "profile");
              await refreshSnapshot();
              showToast({
                message: "Semua sesi perangkat lain dikeluarkan.",
                tone: "info",
              });
            }}
            className="text-[11px] font-semibold text-[#D92D20] hover:underline cursor-pointer"
          >
            Keluar dari perangkat lain
          </button>
        </div>

        <ul className="space-y-1.5 text-[12px]">
          {(snapshot?.sessions ?? []).map((s) => (
            <li
              key={s.id}
              className="flex items-center justify-between rounded-lg bg-bg-inner px-3 py-2 border border-[var(--border)]"
            >
              <span className="flex items-center gap-2 min-w-0">
                <Laptop className="h-3.5 w-3.5 text-[#1E6B43] shrink-0" />
                <span className="truncate font-medium text-ink">
                  {s.browserLabel} &bull; {s.deviceLabel}
                  {s.isCurrent ? " (Sesi ini)" : ""}
                </span>
              </span>
              <span className="text-[11px] text-muted whitespace-nowrap">
                {s.lastActiveAt}
              </span>
            </li>
          ))}
        </ul>
      </div>

      <StepUpModal
        isOpen={Boolean(stepUpAction)}
        actionLabel={stepUpAction?.label ?? ""}
        onCancel={() => setStepUpAction(null)}
        onVerified={async () => {
          const pending = stepUpAction;
          setStepUpAction(null);
          if (pending) await pending.run();
        }}
      />
    </div>
  );
}
