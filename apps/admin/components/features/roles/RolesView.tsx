"use client";

import React, { useState } from "react";
import {
  ShieldCheck,
  Users,
  Crown,
  PenLine,
  Megaphone,
  BarChart3,
  CheckCircle2,
  XCircle,
  Edit3,
  Trash2,
  Eye,
  Lock,
  Unlock,
  Clock,
  UserPlus,
} from "lucide-react";
import { StatCard } from "@/components/ui/StatCard";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { StatusBadge } from "@/components/ui/StatusBadge";
import type { AdminRoleAccount, PermissionMatrixRow } from "@/lib/types";

// ─── Mock Data ───────────────────────────────────────────────────────────────

type AdminRole = "Super Admin" | "Editor Konten" | "Moderator Komunitas" | "Analis Dampak";

const INITIAL_ACCOUNTS: AdminRoleAccount[] = [
  {
    id: "ADM-001",
    nama: "Siti Rahmawati",
    email: "siti.rahmawati@zerohungry.id",
    peran: "Super Admin",
    status: "aktif",
    terakhirAktif: "Baru saja",
  },
  {
    id: "ADM-002",
    nama: "Budi Santoso",
    email: "budi.santoso@zerohungry.id",
    peran: "Editor Konten",
    status: "aktif",
    terakhirAktif: "2 jam lalu",
  },
  {
    id: "ADM-003",
    nama: "Dewi Lestari",
    email: "dewi.lestari@zerohungry.id",
    peran: "Moderator Komunitas",
    status: "aktif",
    terakhirAktif: "1 hari lalu",
  },
  {
    id: "ADM-004",
    nama: "Ahmad Fauzi",
    email: "ahmad.fauzi@zerohungry.id",
    peran: "Analis Dampak",
    status: "aktif",
    terakhirAktif: "3 jam lalu",
  },
  {
    id: "ADM-005",
    nama: "Rina Kusuma",
    email: "rina.kusuma@zerohungry.id",
    peran: "Editor Konten",
    status: "menunggu",
    terakhirAktif: "Belum login",
  },
];

const PERMISSION_MATRIX: PermissionMatrixRow[] = [
  { modul: "Dashboard & KPI Nasional", superAdmin: "✓ Full", editorKonten: "✓ Lihat", moderator: "✓ Lihat", analis: "✓ Full" },
  { modul: "Manajemen Pengguna", superAdmin: "✓ Full", editorKonten: "– Tidak Ada", moderator: "✓ Lihat", analis: "✓ Lihat" },
  { modul: "Peran & Hak Akses", superAdmin: "✓ Full", editorKonten: "– Tidak Ada", moderator: "– Tidak Ada", analis: "– Tidak Ada" },
  { modul: "Database Bahan Pangan", superAdmin: "✓ Full", editorKonten: "✓ Edit", moderator: "✓ Lihat", analis: "✓ Lihat" },
  { modul: "Resep & Olahan", superAdmin: "✓ Full", editorKonten: "✓ Full", moderator: "✓ Lihat", analis: "✓ Lihat" },
  { modul: "Moderasi Resep", superAdmin: "✓ Full", editorKonten: "✓ Edit", moderator: "✓ Full", analis: "✓ Lihat" },
  { modul: "Konten Edukasi", superAdmin: "✓ Full", editorKonten: "✓ Full", moderator: "✓ Lihat", analis: "– Tidak Ada" },
  { modul: "Peta Kuliner", superAdmin: "✓ Full", editorKonten: "✓ Edit", moderator: "✓ Lihat", analis: "✓ Lihat" },
  { modul: "Editor Landing Page", superAdmin: "✓ Full", editorKonten: "✓ Full", moderator: "– Tidak Ada", analis: "– Tidak Ada" },
  { modul: "Tantangan & Lencana", superAdmin: "✓ Full", editorKonten: "✓ Edit", moderator: "✓ Full", analis: "✓ Lihat" },
  { modul: "Laporan Pengguna", superAdmin: "✓ Full", editorKonten: "– Tidak Ada", moderator: "✓ Full", analis: "✓ Lihat" },
  { modul: "Monitoring AI", superAdmin: "✓ Full", editorKonten: "– Tidak Ada", moderator: "– Tidak Ada", analis: "✓ Full" },
  { modul: "Notifikasi & Siaran", superAdmin: "✓ Full", editorKonten: "✓ Edit", moderator: "✓ Kirim", analis: "– Tidak Ada" },
  { modul: "Laporan & Analitik", superAdmin: "✓ Full", editorKonten: "✓ Lihat", moderator: "✓ Lihat", analis: "✓ Full" },
  { modul: "Pengaturan Sistem", superAdmin: "✓ Full", editorKonten: "– Tidak Ada", moderator: "– Tidak Ada", analis: "– Tidak Ada" },
];

// ─── Helpers ──────────────────────────────────────────────────────────────────

const ROLE_CONFIG: Record<AdminRole, { icon: React.ComponentType<{ className?: string }>; color: string; bg: string; desc: string }> = {
  "Super Admin": {
    icon: Crown,
    color: "text-[#14532D] dark:text-emerald-300",
    bg: "bg-[#DCFCE7] dark:bg-emerald-950/70",
    desc: "Akses penuh ke semua modul & pengaturan sistem.",
  },
  "Editor Konten": {
    icon: PenLine,
    color: "text-[#2F6BA6] dark:text-sky-300",
    bg: "bg-[#EFF6FC] dark:bg-sky-950/60",
    desc: "Kelola resep, artikel, dan konten edukasi platform.",
  },
  "Moderator Komunitas": {
    icon: Megaphone,
    color: "text-[#B87A00] dark:text-amber-300",
    bg: "bg-[#FEF6E7] dark:bg-amber-950/50",
    desc: "Moderasi kiriman komunitas & laporan pengguna.",
  },
  "Analis Dampak": {
    icon: BarChart3,
    color: "text-[#7C3AED] dark:text-violet-300",
    bg: "bg-[#F5F3FF] dark:bg-violet-950/50",
    desc: "Akses data analitik & KPI dampak nasional.",
  },
};

function permissionCell(value: string) {
  if (value.startsWith("✓")) {
    return (
      <span className="inline-flex items-center gap-1 text-[#15803D] dark:text-emerald-400 font-semibold text-xs">
        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
        {value.replace("✓ ", "")}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-[#94A3B8] dark:text-emerald-200/40 text-xs">
      <XCircle className="w-3.5 h-3.5 shrink-0" />
      Tidak Ada
    </span>
  );
}

function initials(name: string) {
  return name
    .split(" ")
    .slice(0, 2)
    .map((n) => n[0])
    .join("")
    .toUpperCase();
}

const AVATAR_COLORS: Record<AdminRole, string> = {
  "Super Admin": "bg-[#14532D] text-white",
  "Editor Konten": "bg-[#2F6BA6] text-white",
  "Moderator Komunitas": "bg-[#B87A00] text-white",
  "Analis Dampak": "bg-[#7C3AED] text-white",
};

// ─── Component ────────────────────────────────────────────────────────────────

export const RolesView: React.FC = () => {
  const [accounts, setAccounts] = useState<AdminRoleAccount[]>(INITIAL_ACCOUNTS);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<AdminRoleAccount | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<AdminRoleAccount | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [form, setForm] = useState({
    nama: "",
    email: "",
    peran: "Editor Konten" as AdminRole,
  });

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3200);
  };

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.nama.trim() || !form.email.trim()) return;
    const created: AdminRoleAccount = {
      id: `ADM-00${accounts.length + 1}`,
      nama: form.nama.trim(),
      email: form.email.trim(),
      peran: form.peran,
      status: "menunggu",
      terakhirAktif: "Belum login",
    };
    setAccounts((prev) => [...prev, created]);
    setForm({ nama: "", email: "", peran: "Editor Konten" });
    setAddModalOpen(false);
    notify(`Admin ${created.nama} berhasil ditambahkan sebagai ${created.peran}.`);
  };

  const handleEditSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    setAccounts((prev) =>
      prev.map((a) =>
        a.id === editTarget.id
          ? { ...a, nama: editTarget.nama, email: editTarget.email, peran: editTarget.peran }
          : a
      )
    );
    notify(`Peran ${editTarget.nama} berhasil diperbarui.`);
    setEditTarget(null);
  };

  const handleDelete = () => {
    if (!deleteTarget) return;
    setAccounts((prev) => prev.filter((a) => a.id !== deleteTarget.id));
    notify(`Akun ${deleteTarget.nama} telah dihapus.`);
    setDeleteTarget(null);
  };

  const toggleStatus = (id: string) => {
    setAccounts((prev) =>
      prev.map((a) => {
        if (a.id !== id) return a;
        const next = a.status === "aktif" ? "menunggu" : "aktif";
        notify(`${a.nama} sekarang ${next === "aktif" ? "aktif" : "dinonaktifkan"}.`);
        return { ...a, status: next };
      })
    );
  };

  const totalAktif = accounts.filter((a) => a.status === "aktif").length;
  const totalMenunggu = accounts.filter((a) => a.status === "menunggu").length;

  return (
    <div className="space-y-6">
      {/* Toast */}
      {toast && (
        <div className="fixed bottom-20 lg:bottom-6 right-6 z-50 bg-[#14532D] text-white px-4 py-3 rounded-xl shadow-lg text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#A6F4BC]" />
          <span>{toast}</span>
        </div>
      )}

      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#DCFCE7] dark:bg-emerald-950/80 text-[#14532D] dark:text-emerald-300 text-xs font-semibold">
            <span className="w-1.5 h-1.5 rounded-full bg-[#15803D]" />
            Manajemen Hak Akses
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#111827] dark:text-white leading-tight">
            Peran &amp;{" "}
            <span className="text-[#15803D] dark:text-emerald-400">Hak Akses Admin</span>
          </h1>
          <p className="text-sm text-[#64748B] dark:text-emerald-200/75 leading-relaxed">
            Kelola akun administrator, atur peran, dan pantau matriks izin akses modul platform SIRKULA.
          </p>
        </div>
        <Button variant="primary" onClick={() => setAddModalOpen(true)}>
          <UserPlus className="w-4 h-4" />
          Tambah Admin
        </Button>
      </div>

      {/* Stats Row */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Total Admin Aktif"
          value={String(totalAktif)}
          trend={`${accounts.length} total`}
          trendType="neutral"
          subtitle="Akun admin yang dapat login"
          icon={<Users className="w-5 h-5" />}
        />
        <StatCard
          title="Super Admin"
          value={String(accounts.filter((a) => a.peran === "Super Admin").length)}
          trend="Akses penuh"
          trendType="neutral"
          subtitle="Memiliki kontrol seluruh modul"
          icon={<Crown className="w-5 h-5" />}
        />
        <StatCard
          title="Editor & Moderator"
          value={String(
            accounts.filter(
              (a) => a.peran === "Editor Konten" || a.peran === "Moderator Komunitas"
            ).length
          )}
          trend="Konten & komunitas"
          trendType="neutral"
          subtitle="Kelola konten & moderasi"
          icon={<ShieldCheck className="w-5 h-5" />}
        />
        <StatCard
          title="Menunggu Aktivasi"
          value={String(totalMenunggu)}
          trend={totalMenunggu > 0 ? "Perlu tindakan" : "Semua aktif"}
          trendType={totalMenunggu > 0 ? "warning" : "up"}
          subtitle="Undangan admin belum diterima"
          icon={<Clock className="w-5 h-5" />}
          highlightWarning={totalMenunggu > 0}
        />
      </section>

      {/* Role Cards Overview */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {(Object.entries(ROLE_CONFIG) as [AdminRole, typeof ROLE_CONFIG[AdminRole]][]).map(
          ([role, cfg]) => {
            const Icon = cfg.icon;
            const count = accounts.filter((a) => a.peran === role).length;
            return (
              <Card key={role} className="p-5 flex flex-col gap-3">
                <div className={`w-11 h-11 rounded-xl ${cfg.bg} flex items-center justify-center`}>
                  <Icon className={`w-5 h-5 ${cfg.color}`} />
                </div>
                <div>
                  <p className="text-sm font-bold text-[#111827] dark:text-white">{role}</p>
                  <p className="text-xs text-[#64748B] dark:text-emerald-200/70 mt-0.5 leading-relaxed">
                    {cfg.desc}
                  </p>
                </div>
                <div className="mt-auto">
                  <span className="text-2xl font-extrabold text-[#111827] dark:text-white tabular-nums">
                    {count}
                  </span>
                  <span className="text-xs text-[#64748B] dark:text-emerald-200/60 ml-1.5">admin</span>
                </div>
              </Card>
            );
          }
        )}
      </section>

      {/* Admin Accounts Table */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#111827] dark:text-white">
              Daftar Akun Administrator
            </h2>
            <p className="text-xs text-[#64748B] dark:text-emerald-200/70">
              {accounts.length} akun terdaftar · {totalAktif} aktif · {totalMenunggu} menunggu aktivasi
            </p>
          </div>
        </div>

        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[700px]">
              <thead>
                <tr className="border-b border-[#E2E8F0] dark:border-emerald-900/50 bg-[#F8FAFC] dark:bg-[#0E1F15] text-xs font-semibold text-[#64748B] dark:text-emerald-200/70">
                  <th className="py-3.5 px-5">Admin</th>
                  <th className="py-3.5 px-4">Peran</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Terakhir Aktif</th>
                  <th className="py-3.5 px-5 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-emerald-900/40 text-sm">
                {accounts.map((acc) => {
                  const cfg = ROLE_CONFIG[acc.peran];
                  const Icon = cfg.icon;
                  return (
                    <tr
                      key={acc.id}
                      className="hover:bg-[#F0FDF4]/50 dark:hover:bg-emerald-950/30 transition-colors"
                    >
                      {/* Admin Info */}
                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-3">
                          <div
                            className={`w-9 h-9 rounded-full ${AVATAR_COLORS[acc.peran]} text-xs font-bold flex items-center justify-center shrink-0`}
                          >
                            {initials(acc.nama)}
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-[#111827] dark:text-white truncate">
                              {acc.nama}
                            </p>
                            <p className="text-xs text-[#64748B] dark:text-emerald-200/60 truncate">
                              {acc.email}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Peran */}
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ${cfg.bg} ${cfg.color}`}
                        >
                          <Icon className="w-3 h-3 shrink-0" />
                          {acc.peran}
                        </span>
                      </td>

                      {/* Status */}
                      <td className="py-3.5 px-4">
                        <StatusBadge status={acc.status} />
                      </td>

                      {/* Terakhir Aktif */}
                      <td className="py-3.5 px-4 text-xs text-[#64748B] dark:text-emerald-200/70">
                        {acc.terakhirAktif}
                      </td>

                      {/* Aksi */}
                      <td className="py-3.5 px-5">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => setEditTarget({ ...acc })}
                            title="Edit peran"
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#64748B] hover:text-[#14532D] hover:bg-[#F0FDF4] dark:hover:bg-emerald-950/60 dark:text-emerald-200/60 dark:hover:text-emerald-300 transition-colors cursor-pointer"
                          >
                            <Edit3 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => toggleStatus(acc.id)}
                            title={acc.status === "aktif" ? "Nonaktifkan" : "Aktifkan"}
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#64748B] hover:text-amber-600 hover:bg-amber-50 dark:hover:bg-amber-950/40 dark:text-emerald-200/60 transition-colors cursor-pointer"
                          >
                            {acc.status === "aktif" ? (
                              <Lock className="w-3.5 h-3.5" />
                            ) : (
                              <Unlock className="w-3.5 h-3.5" />
                            )}
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(acc)}
                            title="Hapus admin"
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-[#64748B] hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 dark:text-emerald-200/60 transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="px-5 py-3 border-t border-[#E2E8F0] dark:border-emerald-900/40 text-xs text-[#64748B] dark:text-emerald-200/60">
            Menampilkan <strong>{accounts.length}</strong> akun administrator terdaftar
          </div>
        </Card>
      </section>

      {/* Permission Matrix */}
      <section className="space-y-3">
        <div>
          <h2 className="text-lg font-bold text-[#111827] dark:text-white">
            Matriks Izin Akses Modul
          </h2>
          <p className="text-xs text-[#64748B] dark:text-emerald-200/70">
            Ringkasan hak akses setiap peran terhadap modul platform
          </p>
        </div>

        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[720px]">
              <thead>
                <tr className="border-b border-[#E2E8F0] dark:border-emerald-900/50 bg-[#F8FAFC] dark:bg-[#0E1F15]">
                  <th className="py-3.5 px-5 text-xs font-semibold text-[#64748B] dark:text-emerald-200/70 w-[220px]">
                    Modul
                  </th>
                  {(["Super Admin", "Editor Konten", "Moderator Komunitas", "Analis Dampak"] as AdminRole[]).map(
                    (role) => {
                      const cfg = ROLE_CONFIG[role];
                      const Icon = cfg.icon;
                      return (
                        <th key={role} className="py-3.5 px-4 text-xs font-semibold text-[#64748B] dark:text-emerald-200/70">
                          <span className={`inline-flex items-center gap-1.5 ${cfg.color}`}>
                            <Icon className="w-3.5 h-3.5 shrink-0" />
                            {role}
                          </span>
                        </th>
                      );
                    }
                  )}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E2E8F0] dark:divide-emerald-900/40 text-sm">
                {PERMISSION_MATRIX.map((row, i) => (
                  <tr
                    key={i}
                    className="hover:bg-[#F8FAFC] dark:hover:bg-emerald-950/20 transition-colors"
                  >
                    <td className="py-3 px-5 text-xs font-semibold text-[#111827] dark:text-emerald-100">
                      {row.modul}
                    </td>
                    <td className="py-3 px-4">{permissionCell(row.superAdmin)}</td>
                    <td className="py-3 px-4">{permissionCell(row.editorKonten)}</td>
                    <td className="py-3 px-4">{permissionCell(row.moderator)}</td>
                    <td className="py-3 px-4">{permissionCell(row.analis)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </section>

      {/* ── Modal: Tambah Admin ── */}
      <Modal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        title="Tambah Akun Administrator"
        subtitle="Undang admin baru dan tetapkan perannya di platform SIRKULA."
        maxWidthClass="max-w-lg"
        footer={
          <>
            <Button variant="outline" onClick={() => setAddModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" form="add-admin-form" variant="primary">
              <UserPlus className="w-4 h-4" />
              Kirim Undangan
            </Button>
          </>
        }
      >
        <form id="add-admin-form" onSubmit={handleAdd} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#111827] dark:text-emerald-100 mb-1.5">
              Nama Lengkap *
            </label>
            <input
              type="text"
              required
              value={form.nama}
              onChange={(e) => setForm({ ...form, nama: e.target.value })}
              placeholder="Nama admin baru"
              className="w-full h-10 px-3.5 rounded-xl border border-[#E2E8F0] dark:border-emerald-900/60 bg-white dark:bg-[#0B1911] text-sm focus:outline-none focus:ring-2 focus:ring-[#15803D]/30 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#111827] dark:text-emerald-100 mb-1.5">
              Email *
            </label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="admin@zerohungry.id"
              className="w-full h-10 px-3.5 rounded-xl border border-[#E2E8F0] dark:border-emerald-900/60 bg-white dark:bg-[#0B1911] text-sm focus:outline-none focus:ring-2 focus:ring-[#15803D]/30 dark:text-white"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#111827] dark:text-emerald-100 mb-1.5">
              Peran
            </label>
            <select
              value={form.peran}
              onChange={(e) => setForm({ ...form, peran: e.target.value as AdminRole })}
              className="w-full h-10 px-3.5 rounded-xl border border-[#E2E8F0] dark:border-emerald-900/60 bg-white dark:bg-[#0B1911] text-sm focus:outline-none focus:ring-2 focus:ring-[#15803D]/30 dark:text-white"
            >
              <option value="Editor Konten">Editor Konten</option>
              <option value="Moderator Komunitas">Moderator Komunitas</option>
              <option value="Analis Dampak">Analis Dampak</option>
              <option value="Super Admin">Super Admin</option>
            </select>
          </div>
          <div className="p-3.5 rounded-xl bg-[#F0FDF4] dark:bg-emerald-950/40 border border-[#DCFCE7] dark:border-emerald-900/50 text-xs text-[#14532D] dark:text-emerald-300 leading-relaxed">
            Admin baru akan menerima email undangan untuk mengatur kata sandi dan mengakses dashboard sesuai perannya.
          </div>
        </form>
      </Modal>

      {/* ── Modal: Edit Peran ── */}
      {editTarget && (
        <Modal
          open={!!editTarget}
          onClose={() => setEditTarget(null)}
          title="Edit Peran Administrator"
          subtitle={`Ubah peran dan informasi untuk ${editTarget.nama}`}
          maxWidthClass="max-w-lg"
          footer={
            <>
              <Button variant="outline" onClick={() => setEditTarget(null)}>
                Batal
              </Button>
              <Button type="submit" form="edit-admin-form" variant="primary">
                <Eye className="w-4 h-4" />
                Simpan Perubahan
              </Button>
            </>
          }
        >
          <form id="edit-admin-form" onSubmit={handleEditSave} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#111827] dark:text-emerald-100 mb-1.5">
                Nama Lengkap
              </label>
              <input
                type="text"
                required
                value={editTarget.nama}
                onChange={(e) => setEditTarget({ ...editTarget, nama: e.target.value })}
                className="w-full h-10 px-3.5 rounded-xl border border-[#E2E8F0] dark:border-emerald-900/60 bg-white dark:bg-[#0B1911] text-sm focus:outline-none focus:ring-2 focus:ring-[#15803D]/30 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#111827] dark:text-emerald-100 mb-1.5">
                Email
              </label>
              <input
                type="email"
                required
                value={editTarget.email}
                onChange={(e) => setEditTarget({ ...editTarget, email: e.target.value })}
                className="w-full h-10 px-3.5 rounded-xl border border-[#E2E8F0] dark:border-emerald-900/60 bg-white dark:bg-[#0B1911] text-sm focus:outline-none focus:ring-2 focus:ring-[#15803D]/30 dark:text-white"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#111827] dark:text-emerald-100 mb-1.5">
                Peran
              </label>
              <select
                value={editTarget.peran}
                onChange={(e) =>
                  setEditTarget({ ...editTarget, peran: e.target.value as AdminRole })
                }
                className="w-full h-10 px-3.5 rounded-xl border border-[#E2E8F0] dark:border-emerald-900/60 bg-white dark:bg-[#0B1911] text-sm focus:outline-none focus:ring-2 focus:ring-[#15803D]/30 dark:text-white"
              >
                <option value="Editor Konten">Editor Konten</option>
                <option value="Moderator Komunitas">Moderator Komunitas</option>
                <option value="Analis Dampak">Analis Dampak</option>
                <option value="Super Admin">Super Admin</option>
              </select>
            </div>
          </form>
        </Modal>
      )}

      {/* ── Modal: Konfirmasi Hapus ── */}
      {deleteTarget && (
        <Modal
          open={!!deleteTarget}
          onClose={() => setDeleteTarget(null)}
          title="Hapus Akun Admin?"
          subtitle="Tindakan ini tidak dapat dibatalkan."
          maxWidthClass="max-w-md"
          footer={
            <>
              <Button variant="outline" onClick={() => setDeleteTarget(null)}>
                Batal
              </Button>
              <Button variant="danger" onClick={handleDelete}>
                <Trash2 className="w-4 h-4" />
                Ya, Hapus
              </Button>
            </>
          }
        >
          <div className="space-y-3">
            <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/50">
              <p className="text-sm font-semibold text-[#111827] dark:text-white">
                {deleteTarget.nama}
              </p>
              <p className="text-xs text-[#64748B] dark:text-emerald-200/70 mt-0.5">
                {deleteTarget.email} · {deleteTarget.peran}
              </p>
            </div>
            <p className="text-sm text-[#64748B] dark:text-emerald-200/70 leading-relaxed">
              Akun ini akan dihapus permanen dan tidak dapat masuk ke platform. Pastikan tugas admin
              ini telah dialihkan ke admin lain sebelum menghapus.
            </p>
          </div>
        </Modal>
      )}
    </div>
  );
};
