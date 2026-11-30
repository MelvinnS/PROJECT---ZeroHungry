"use client";

import React from "react";
import { AlertTriangle, CheckCircle2, Minus, ShieldCheck } from "lucide-react";
import { PageHeader } from "@/components/ui/PageHeader";
import { GlassSelect } from "@/components/ui/GlassSelect";
import { useToast } from "@/components/ui/ToastProvider";
import { useAdminStore } from "@/lib/admin-store";
import {
  RBAC_PERMISSION_LABELS,
  RBAC_ROLES,
  hasPermission,
  type RbacPermission,
  type RbacRole,
} from "@/lib/rbac";
import { useRbac } from "@/lib/rbac/use-rbac";

const ROLE_DESCRIPTIONS: Record<RbacRole, string> = {
  "Super Admin": "Akses penuh seluruh modul, peran, audit, dan kebijakan keamanan.",
  "Kurator Resep": "Moderasi, kurasi resep, peta kuliner, dan melihat daftar pengguna.",
  "Verifikator Mitra": "Verifikasi berkas mitra (NIB/sertifikat) & melihat kontak penuh.",
  "Editor Konten": "Mengelola konten edukasi, video, resep, dan peta kuliner.",
  Analis: "Melihat pengguna, mengekspor data CSV, dan meninjau/ekspor log audit.",
  "Hanya-Lihat": "Akses baca terbatas pada dasbor dan daftar pengguna tersamar.",
};

export function RolesView() {
  const { role, setRole, can } = useRbac();
  const { showToast } = useToast();
  const { addAuditLog } = useAdminStore();

  const permissions = Object.keys(RBAC_PERMISSION_LABELS) as RbacPermission[];

  return (
    <div className="space-y-4">
      <PageHeader
        breadcrumb="Pengaturan › Peran & Hak Akses"
        sdgBadge="RBAC Terpusat (6 Peran)"
        title="Peran & Izin Admin"
        description="Matriks kontrol akses berbasis peran (RBAC) yang terhubung ke menu sidebar, tombol aksi, dan adapter data."
      />

      {/* Catatan Mode Demo & Simulasi Peran */}
      <div className="rounded-[16px] border border-[var(--border)] bg-[var(--bg-card)] p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 text-[12px] text-[#92400E] dark:text-[#FDE68A]">
          <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <p className="font-semibold">
              Mode demo: penegakan RBAC hanya berjalan di klien.
            </p>
            <p className="text-[11px] text-muted mt-0.5">
              Penegakan server (Supabase RLS &amp; Edge Functions) didokumentasikan di{" "}
              <code>docs/kontrak/panduan-auth.md</code>.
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

      {!can("peran:kelola") ? (
        <div
          role="alert"
          className="rounded-[14px] border border-[#F59E0B]/40 bg-[#FEF3C7]/60 p-4 text-[13px] text-[#92400E] dark:bg-[#78350F]/30 dark:text-[#FDE68A]"
        >
          Peran saat ini (<strong>{role}</strong>) hanya dapat melihat ringkasan
          matriks. Ubah simulasi peran kembali ke <strong>Super Admin</strong>{" "}
          di atas untuk akses penuh.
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
    </div>
  );
}
