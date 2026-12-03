"use client";

import React, { useEffect, useState } from "react";
import { AlertTriangle, CheckCircle2, Minus, ShieldCheck } from "lucide-react";
import { PageHeader } from "@/components/admin/ui/PageHeader";
import { GlassSelect } from "@/components/admin/ui/GlassSelect";
import { StepUpModal } from "@/components/admin/features/auth/StepUpModal";
import { useToast } from "@/components/admin/ui/ToastProvider";
import { useAdminStore } from "@/lib/admin/admin-store";
import { authAdapter, isStepUpValid } from "@/lib/admin/auth";
import { isSupabaseDataMode } from "@/lib/admin/data";
import {
  RBAC_PERMISSION_LABELS,
  RBAC_ROLES,
  hasPermission,
  type RbacPermission,
  type RbacRole,
} from "@/lib/admin/rbac";
import { useRbac } from "@/lib/admin/rbac/use-rbac";

const ROLE_DESCRIPTIONS: Record<RbacRole, string> = {
  "Super Admin": "Akses penuh seluruh modul, peran, audit, dan kebijakan keamanan.",
  "Kurator Resep": "Moderasi, kurasi resep, peta kuliner, dan melihat daftar pengguna.",
  "Verifikator Mitra": "Verifikasi berkas mitra (NIB/sertifikat) & melihat kontak penuh.",
  "Editor Konten": "Mengelola konten edukasi, video, resep, dan peta kuliner.",
  Analis: "Melihat pengguna, mengekspor data CSV, dan meninjau/ekspor log audit.",
  "Hanya-Lihat": "Akses baca terbatas pada dasbor dan daftar pengguna tersamar.",
};

interface ManagedAdminRow {
  userId: string;
  nama: string;
  email: string;
  rbacRole: RbacRole;
  unit: string;
  isActive: boolean;
  require2fa: boolean;
}

export function RolesView() {
  const { role, setRole, can } = useRbac();
  const { showToast } = useToast();
  const { addAuditLog } = useAdminStore();
  const supabaseMode = isSupabaseDataMode();

  const [adminAccounts, setAdminAccounts] = useState<ManagedAdminRow[]>([]);
  const [loadingAdmins, setLoadingAdmins] = useState(false);
  const [pendingRoleChange, setPendingRoleChange] = useState<{
    targetUserId: string;
    targetName: string;
    nextRole: RbacRole;
  } | null>(null);
  const [stepUpOpen, setStepUpOpen] = useState(false);

  const permissions = Object.keys(RBAC_PERMISSION_LABELS) as RbacPermission[];

  const loadAdminAccounts = async () => {
    if (!supabaseMode || !can("peran:kelola")) return;
    setLoadingAdmins(true);
    try {
      const res = await fetch("/api/admin/roles", {
        credentials: "same-origin",
        cache: "no-store",
      });
      const body = await res.json();
      if (body?.ok && Array.isArray(body.data?.items)) {
        setAdminAccounts(body.data.items);
      }
    } catch {
      // Abaikan bila belum tersambung
    } finally {
      setLoadingAdmins(false);
    }
  };

  useEffect(() => {
    if (!supabaseMode || !can("peran:kelola")) return;
    let active = true;
    fetch("/api/admin/roles", { credentials: "same-origin", cache: "no-store" })
      .then((r) => r.json())
      .then((body) => {
        if (active && body?.ok && Array.isArray(body.data?.items)) {
          setAdminAccounts(body.data.items);
        }
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [supabaseMode, can]);

  const applyServerRoleChange = async (change: {
    targetUserId: string;
    targetName: string;
    nextRole: RbacRole;
  }) => {
    try {
      const res = await fetch("/api/admin/roles", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        credentials: "same-origin",
        body: JSON.stringify({
          targetUserId: change.targetUserId,
          rbacRole: change.nextRole,
        }),
      });
      const body = await res.json();
      if (!res.ok || !body?.ok) {
        showToast({
          message: body?.error?.message ?? "Gagal memperbarui peran akun admin.",
          tone: "warning",
        });
        return;
      }
      showToast({
        message: `Peran ${change.targetName} diperbarui menjadi ${change.nextRole}.`,
        tone: "success",
      });
      await loadAdminAccounts();
    } catch {
      showToast({
        message: "Gagal menghubungi server saat mengubah peran.",
        tone: "warning",
      });
    }
  };

  const requestServerRoleChange = async (change: {
    targetUserId: string;
    targetName: string;
    nextRole: RbacRole;
  }) => {
    const snap = await authAdapter.sesi();
    if (isStepUpValid(snap)) {
      await applyServerRoleChange(change);
      return;
    }
    setPendingRoleChange(change);
    setStepUpOpen(true);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumb="Pengaturan › Peran & Hak Akses"
        sdgBadge="RBAC Terpusat (6 Peran)"
        title="Peran & Izin Admin"
        description="Matriks kontrol akses berbasis peran (RBAC) yang terhubung ke menu sidebar, tombol aksi, guard server, dan RLS database."
      />

      {!supabaseMode ? (
        <div className="rounded-[16px] border border-[var(--border)] bg-[var(--bg-card)] p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-[12px] text-[#92400E] dark:text-[#FDE68A]">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <p className="font-semibold">
                Mode demo: penegakan RBAC berjalan di peramban.
              </p>
              <p className="text-[11px] text-muted mt-0.5">
                Pada mode Supabase, peran dan izin ditegakkan oleh guard server
                dan Row Level Security (RLS).
              </p>
            </div>
          </div>

          <div className="w-full md:w-[240px] shrink-0">
            <label
              htmlFor="rbac-role-sim"
              className="block text-[11px] font-semibold text-ink mb-1"
            >
              Simulasi Peran Aktif
            </label>
            <GlassSelect
              id="rbac-role-sim"
              ariaLabel="Simulasi peran aktif"
              value={role}
              onChange={(val) => {
                const next = val as RbacRole;
                setRole(next);
                addAuditLog("Menguji peran RBAC (demo)", next, "system");
                showToast({
                  message: `Peran aktif diubah ke ${next}.`,
                  tone: "info",
                });
              }}
              options={RBAC_ROLES.map((r) => ({ value: r, label: r }))}
            />
          </div>
        </div>
      ) : (
        <div className="rounded-[16px] border border-[#1E6B43]/30 bg-[var(--mint-50)] p-4 flex items-center justify-between gap-3 text-[12.5px]">
          <div className="flex items-center gap-2.5 text-ink">
            <ShieldCheck className="h-4 w-4 text-[#1E6B43]" aria-hidden="true" />
            <span>
              Penegakan RBAC Server &amp; RLS Aktif &bull; Peran Anda saat ini:{" "}
              <strong>{role}</strong>
            </span>
          </div>
        </div>
      )}

      {!can("peran:kelola") ? (
        <div
          role="alert"
          className="rounded-[14px] border border-[#F59E0B]/40 bg-[#FEF3C7]/60 p-4 text-[13px] text-[#92400E] dark:bg-[#78350F]/30 dark:text-[#FDE68A]"
        >
          Peran saat ini (<strong>{role}</strong>) hanya memiliki akses baca pada
          ringkasan matriks izin.
        </div>
      ) : null}

      {/* Daftar Akun Admin (Mode Supabase + izin peran:kelola) */}
      {supabaseMode && can("peran:kelola") ? (
        <div className="rounded-[16px] border border-[var(--border)] bg-[var(--bg-card)] overflow-hidden">
          <div className="border-b border-[var(--border)] px-4 py-3 flex items-center justify-between">
            <h2 className="text-[14px] font-bold text-ink">
              Daftar Akun Admin Terdaftar ({adminAccounts.length})
            </h2>
            {loadingAdmins ? (
              <span className="text-[11px] text-muted">Memuat...</span>
            ) : null}
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-[12px]">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[var(--bg-soft)] text-muted">
                  <th className="py-2.5 px-4 font-semibold">Nama &amp; Email</th>
                  <th className="py-2.5 px-3 font-semibold">Unit</th>
                  <th className="py-2.5 px-3 font-semibold">Status</th>
                  <th className="py-2.5 px-4 font-semibold w-[220px]">Peran RBAC</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {adminAccounts.map((acc) => (
                  <tr key={acc.userId}>
                    <td className="py-2.5 px-4">
                      <p className="font-semibold text-ink">{acc.nama}</p>
                      <p className="text-[11px] text-muted">{acc.email}</p>
                    </td>
                    <td className="py-2.5 px-3 text-muted">{acc.unit}</td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`inline-flex rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${
                          acc.isActive
                            ? "bg-[#E6F4EA] text-[#14532D]"
                            : "bg-[var(--bg-soft)] text-muted"
                        }`}
                      >
                        {acc.isActive ? "Aktif" : "Nonaktif"}
                      </span>
                    </td>
                    <td className="py-2.5 px-4">
                      <GlassSelect
                        ariaLabel={`Ubah peran ${acc.nama}`}
                        value={acc.rbacRole}
                        onChange={(val) => {
                          void requestServerRoleChange({
                            targetUserId: acc.userId,
                            targetName: acc.nama,
                            nextRole: val as RbacRole,
                          });
                        }}
                        options={RBAC_ROLES.map((r) => ({ value: r, label: r }))}
                        className="h-[34px]"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      {/* Kartu Ringkasan 6 Peran */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {RBAC_ROLES.map((r) => (
          <div
            key={r}
            className={`rounded-[14px] border p-3.5 transition-colors ${
              role === r
                ? "border-[#1E6B43] bg-[var(--mint-50)]"
                : "border-[var(--border)] bg-[var(--bg-card)]"
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-[13px] font-bold text-ink">
                <ShieldCheck className="h-4 w-4 text-[#1E6B43]" aria-hidden="true" />
                {r}
              </span>
              {role === r ? (
                <span className="rounded-full bg-[#1E6B43] px-2 py-0.5 text-[10px] font-semibold text-white">
                  Aktif
                </span>
              ) : null}
            </div>
            <p className="mt-1.5 text-[12px] text-muted">{ROLE_DESCRIPTIONS[r]}</p>
          </div>
        ))}
      </div>

      {/* Matriks Peran x Izin */}
      <div className="rounded-[16px] border border-[var(--border)] bg-[var(--bg-card)] overflow-hidden">
        <div className="border-b border-[var(--border)] px-4 py-3">
          <h2 className="text-[14px] font-bold text-ink">
            Matriks Peran &times; Izin ({permissions.length} Izin Terpusat)
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-[12px]">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--bg-soft)] text-muted">
                <th className="py-2.5 px-4 font-semibold">Izin / Kemampuan</th>
                {RBAC_ROLES.map((r) => (
                  <th
                    key={r}
                    className="py-2.5 px-3 text-center font-semibold whitespace-nowrap"
                  >
                    {r}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {permissions.map((perm) => (
                <tr key={perm} className="hover:bg-[var(--bg-soft)]/60">
                  <td className="py-2.5 px-4">
                    <p className="font-medium text-ink">
                      {RBAC_PERMISSION_LABELS[perm]}
                    </p>
                    <p className="text-[10px] font-mono text-muted">{perm}</p>
                  </td>
                  {RBAC_ROLES.map((r) => {
                    const allowed = hasPermission(r, perm);
                    return (
                      <td key={r} className="py-2.5 px-3 text-center">
                        {allowed ? (
                          <CheckCircle2
                            className="mx-auto h-4 w-4 text-[#1E6B43]"
                            aria-label={`${r}: diizinkan`}
                          />
                        ) : (
                          <Minus
                            className="mx-auto h-4 w-4 text-muted/40"
                            aria-label={`${r}: tidak diizinkan`}
                          />
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <StepUpModal
        isOpen={stepUpOpen}
        actionLabel="Ubah Peran Akun Admin"
        onCancel={() => {
          setStepUpOpen(false);
          setPendingRoleChange(null);
        }}
        onVerified={() => {
          setStepUpOpen(false);
          if (pendingRoleChange) {
            void applyServerRoleChange(pendingRoleChange);
            setPendingRoleChange(null);
          }
        }}
      />
    </div>
  );
}
