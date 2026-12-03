"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Apple,
  ArrowRight,
  BarChart2,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Download,
  Leaf,
  Plus,
  Scale,
  UserPlus,
  Users,
  Wallet,
  XCircle,
} from "lucide-react";
import { formatRupiah } from "@/lib/kalkulator";
import type { LiveAdminRingkasan } from "@/components/admin/features/dashboard/AdminDashboardHub";

export interface LiveUserSummary {
  id: string;
  nama: string;
  role: string;
  created_at: string;
}

export interface LiveRecipeSummary {
  id: string;
  nama: string;
  status: "menunggu" | "disetujui" | "ditolak";
  pembuat_nama: string;
  created_at: string;
}

type PeriodKey = "7d" | "30d" | "90d";

const PERIOD_OPTIONS: { id: PeriodKey; label: string; days: number }[] = [
  { id: "7d", label: "7 Hari Terakhir", days: 7 },
  { id: "30d", label: "30 Hari Terakhir", days: 30 },
  { id: "90d", label: "Kuartal (90 Hari)", days: 90 },
];

interface LiveAdminDashboardProps {
  ringkasan: LiveAdminRingkasan | null;
  users: LiveUserSummary[];
  recipes: LiveRecipeSummary[];
  totalBahan?: number;
  bahanTableMissing?: boolean;
  loadError?: string | null;
}

function parseTimestamp(iso: string): number | null {
  if (!iso) return null;
  const ts = Date.parse(iso);
  return Number.isFinite(ts) ? ts : null;
}

function formatDateTimeID(iso: string): string {
  const ts = parseTimestamp(iso);
  if (ts === null) return "-";
  try {
    return new Date(ts).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  } catch {
    return "-";
  }
}

function escapeCsv(value: string | number): string {
  const raw = String(value);
  return `"${raw.replace(/"/g, '""')}"`;
}

export function LiveAdminDashboard({
  ringkasan,
  users,
  recipes,
  totalBahan = 0,
  bahanTableMissing = false,
  loadError = null,
}: LiveAdminDashboardProps) {
  const [period, setPeriod] = useState<PeriodKey>("30d");
  const [referenceNow] = useState<number>(() => Date.now());
  const selectedPeriod =
    PERIOD_OPTIONS.find((p) => p.id === period) ?? PERIOD_OPTIONS[1];

  const periodStats = useMemo(() => {
    const cutoffMs = referenceNow - selectedPeriod.days * 24 * 60 * 60 * 1000;
    const newUsers = users.filter((u) => {
      const ts = parseTimestamp(u.created_at);
      return ts !== null && ts >= cutoffMs;
    }).length;
    const newRecipes = recipes.filter((r) => {
      const ts = parseTimestamp(r.created_at);
      return ts !== null && ts >= cutoffMs;
    }).length;

    const menunggu = recipes.filter((r) => r.status === "menunggu").length;
    const disetujui = recipes.filter((r) => r.status === "disetujui").length;
    const ditolak = recipes.filter((r) => r.status === "ditolak").length;

    return { newUsers, newRecipes, menunggu, disetujui, ditolak };
  }, [users, recipes, selectedPeriod.days, referenceNow]);

  // Grafik Pertumbuhan Pengguna (8 minggu terakhir dari profiles.created_at)
  const weeklyUserBuckets = useMemo(() => {
    if (users.length === 0) return [];
    const weekMs = 7 * 24 * 60 * 60 * 1000;
    const buckets: { label: string; count: number }[] = [];
    for (let i = 7; i >= 0; i--) {
      const end = referenceNow - i * weekMs;
      const start = end - weekMs;
      const endDate = new Date(end);
      const label = endDate.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
      });
      const count = users.filter((u) => {
        const ts = parseTimestamp(u.created_at);
        return ts !== null && ts > start && ts <= end;
      }).length;
      buckets.push({ label, count });
    }
    return buckets;
  }, [users, referenceNow]);

  const maxUserBucket = Math.max(1, ...weeklyUserBuckets.map((b) => b.count));
  const hasUserGrowthData = weeklyUserBuckets.some((b) => b.count > 0);

  const mingguanAnalisis = ringkasan?.mingguan ?? [];
  const maxAnalisis = Math.max(1, ...mingguanAnalisis.map((m) => m.jumlah || 0));
  const hasAnalisisData = mingguanAnalisis.some((m) => m.jumlah > 0);

  // Feed aktivitas terbaru real gabungan resep_pengguna + profiles
  const realActivities = useMemo(() => {
    const recipeEvents = recipes.map((r) => ({
      id: `resep-${r.id}`,
      kind: "resep" as const,
      title: r.nama,
      subtitle: `${r.pembuat_nama} · Resep ${r.status}`,
      status: r.status,
      created_at: r.created_at,
      ts: parseTimestamp(r.created_at) ?? 0,
      href: `/dashboard/admin/resep?status=${r.status}`,
    }));

    const userEvents = users.map((u) => ({
      id: `user-${u.id}`,
      kind: "user" as const,
      title: u.nama,
      subtitle:
        u.role === "admin"
          ? "Akun Administrator terdaftar"
          : u.role === "usaha"
          ? "Akun Pelaku Usaha mendaftar"
          : "Akun Rumah Tangga mendaftar",
      status: u.role,
      created_at: u.created_at,
      ts: parseTimestamp(u.created_at) ?? 0,
      href: "/dashboard/admin/pengguna",
    }));

    return [...recipeEvents, ...userEvents]
      .sort((a, b) => b.ts - a.ts)
      .slice(0, 8);
  }, [recipes, users]);

  const handleDownloadCsv = () => {
    const rows: [string, string | number][] = [
      ["Metrik", "Nilai"],
      ["Periode Filter", selectedPeriod.label],
      ["Total Pengguna", ringkasan?.total_pengguna ?? 0],
      ["Pengguna Rumah Tangga", ringkasan?.rumah_tangga ?? 0],
      ["Pengguna Pelaku Usaha", ringkasan?.usaha ?? 0],
      ["Pengguna Admin", ringkasan?.admin ?? 0],
      [`Pengguna Baru (${selectedPeriod.label})`, periodStats.newUsers],
      ["Total Analisis Bahan", ringkasan?.total_analisis ?? 0],
      ["Pangan Diselamatkan (kg)", ringkasan?.total_kg ?? 0],
      ["Estimasi Nilai Hemat (Rp)", ringkasan?.total_rupiah ?? 0],
      ["Resep Menunggu Moderasi", periodStats.menunggu],
      ["Resep Disetujui", periodStats.disetujui],
      ["Resep Ditolak", periodStats.ditolak],
      [`Resep Masuk (${selectedPeriod.label})`, periodStats.newRecipes],
    ];
    const csv = rows.map((r) => `${escapeCsv(r[0])},${escapeCsv(r[1])}`).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rekap-admin-sirkula-${period}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex flex-col gap-5 pb-12">
      {/* Header */}
      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
        <div>
          <span className="inline-flex h-[24px] items-center gap-1.5 rounded-full bg-[#E8F5EC] px-2.5 text-[11px] font-semibold text-[#133E2B] dark:bg-[#163425] dark:text-[#A7F3C0]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#133E2B] dark:bg-[#6EE7B7]" aria-hidden="true" />
            Data Langsung Supabase
          </span>
          <h1 className="mt-1.5 text-2xl sm:text-3xl font-extrabold text-[var(--text)] tracking-tight">
            Dasbor Admin Sirkula
          </h1>
          <p className="text-xs sm:text-sm text-[var(--muted)] mt-1">
            Ringkasan pengguna, analisis bahan pangan, dan antrean moderasi resep.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleDownloadCsv}
            className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-full border border-[var(--border-strong)] bg-[var(--bg-card)] px-4 py-2 text-xs font-bold text-[var(--text)] hover:border-[#133E2B] transition-colors"
          >
            <Download className="h-4 w-4 text-[#133E2B] dark:text-[#6EE7B7]" aria-hidden="true" />
            <span>Unduh Rekap CSV</span>
          </button>

          <Link
            href="/dashboard/admin/bahan?tambah=1"
            className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-full bg-[#133E2B] px-4 py-2 text-xs font-bold text-white hover:bg-[#1B6B3A] transition-colors"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Tambah Bahan</span>
          </Link>
        </div>
      </div>

      {loadError && (
        <div
          role="alert"
          className="rounded-2xl border border-[#B45309]/40 bg-[var(--bg-card)] px-4 py-3 text-sm font-semibold text-[var(--text)] flex items-center gap-3"
        >
          <AlertCircle className="w-4 h-4 shrink-0 text-[#B45309]" />
          <span>{loadError}</span>
        </div>
      )}

      {/* 4 Kartu Utama dari RPC admin_ringkasan */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        <div className="bg-[var(--bg-card)] rounded-[22px] border border-[var(--border)] p-4 shadow-sm flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
              Total Pengguna
            </span>
            <div className="w-8 h-8 rounded-xl bg-[#E8F5EC] text-[#133E2B] flex items-center justify-center">
              <Users className="w-4 h-4" aria-hidden="true" />
            </div>
          </div>
          <div className="text-2xl font-black text-[var(--text)] tabular-nums">
            {(ringkasan?.total_pengguna ?? 0).toLocaleString("id-ID")}
          </div>
          <p className="text-[11px] text-[var(--muted)]">
            RT {ringkasan?.rumah_tangga ?? 0} · Usaha {ringkasan?.usaha ?? 0} · Admin{" "}
            {ringkasan?.admin ?? 0}
          </p>
        </div>

        <div className="bg-[var(--bg-card)] rounded-[22px] border border-[var(--border)] p-4 shadow-sm flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
              Total Analisis
            </span>
            <div className="w-8 h-8 rounded-xl bg-[#E8F5EC] text-[#133E2B] flex items-center justify-center">
              <BarChart2 className="w-4 h-4" aria-hidden="true" />
            </div>
          </div>
          <div className="text-2xl font-black text-[var(--text)] tabular-nums">
            {(ringkasan?.total_analisis ?? 0).toLocaleString("id-ID")}
          </div>
          <p className="text-[11px] text-[var(--muted)]">Riwayat analisis tersimpan</p>
        </div>

        <div className="bg-[var(--bg-card)] rounded-[22px] border border-[var(--border)] p-4 shadow-sm flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
              Pangan Diselamatkan
            </span>
            <div className="w-8 h-8 rounded-xl bg-[#E8F5EC] text-[#133E2B] flex items-center justify-center">
              <Scale className="w-4 h-4" aria-hidden="true" />
            </div>
          </div>
          <div className="text-2xl font-black text-[#133E2B] dark:text-[#6EE7B7] tabular-nums">
            {(ringkasan?.total_kg ?? 0).toLocaleString("id-ID", {
              maximumFractionDigits: 1,
            })}{" "}
            kg
          </div>
          <p className="text-[11px] text-[var(--muted)]">Akumulasi bahan pangan</p>
        </div>

        <div className="bg-[var(--bg-card)] rounded-[22px] border border-[var(--border)] p-4 shadow-sm flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
              Estimasi Nilai Hemat
            </span>
            <div className="w-8 h-8 rounded-xl bg-[#E8F5EC] text-[#133E2B] flex items-center justify-center">
              <Wallet className="w-4 h-4" aria-hidden="true" />
            </div>
          </div>
          <div className="text-xl font-black text-[#133E2B] dark:text-[#6EE7B7] tabular-nums truncate">
            {formatRupiah(ringkasan?.total_rupiah ?? 0)}
          </div>
          <p className="text-[11px] text-[var(--muted)]">Potensi nilai ekonomi</p>
        </div>
      </div>

      {/* Filter Periode & Kartu Periode + Status Resep Real */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
        <div className="flex items-center gap-2 text-[12px] text-[var(--muted)]">
          <Calendar className="h-3.5 w-3.5 text-[#133E2B] dark:text-[#6EE7B7]" aria-hidden="true" />
          <span>Filter periode pendaftaran &amp; resep masuk:</span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter periode dasbor">
          {PERIOD_OPTIONS.map((p) => {
            const active = period === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setPeriod(p.id)}
                className={`rounded-full px-3 py-1 text-[12px] font-semibold border transition-colors ${
                  active
                    ? "bg-[#133E2B] text-white border-[#133E2B]"
                    : "bg-[var(--bg-card)] text-[var(--text-2)] border-[var(--border)] hover:border-[#133E2B]"
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3.5">
        <Link
          href="/dashboard/admin/bahan"
          className="bg-[var(--bg-card)] rounded-[22px] border border-[var(--border)] p-4 shadow-sm hover:border-[#133E2B] transition-colors flex flex-col gap-1.5"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
              Total Bahan
            </span>
            <Apple className="w-4 h-4 text-[#133E2B] dark:text-[#6EE7B7]" aria-hidden="true" />
          </div>
          <div className="text-2xl font-black text-[var(--text)] tabular-nums">
            {bahanTableMissing ? "-" : totalBahan.toLocaleString("id-ID")}
          </div>
          <p className="text-[11px] text-[var(--muted)]">
            {bahanTableMissing
              ? "Tabel belum tersedia"
              : "Komoditas tercatat di database"}
          </p>
        </Link>

        <Link
          href="/dashboard/admin/pengguna"
          className="bg-[var(--bg-card)] rounded-[22px] border border-[var(--border)] p-4 shadow-sm hover:border-[#133E2B] transition-colors flex flex-col gap-1.5"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
              Pengguna Baru
            </span>
            <UserPlus className="w-4 h-4 text-[#133E2B] dark:text-[#6EE7B7]" aria-hidden="true" />
          </div>
          <div className="text-2xl font-black text-[var(--text)] tabular-nums">
            {periodStats.newUsers.toLocaleString("id-ID")}
          </div>
          <p className="text-[11px] text-[var(--muted)]">Dalam {selectedPeriod.label.toLowerCase()}</p>
        </Link>

        <Link
          href="/dashboard/admin/resep?status=menunggu"
          className="bg-[var(--bg-card)] rounded-[22px] border border-[var(--border)] p-4 shadow-sm hover:border-[#133E2B] transition-colors flex flex-col gap-1.5"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
              Resep Menunggu
            </span>
            <Clock className="w-4 h-4 text-[#B45309]" aria-hidden="true" />
          </div>
          <div className="text-2xl font-black text-[var(--text)] tabular-nums">
            {periodStats.menunggu.toLocaleString("id-ID")}
          </div>
          <p className="text-[11px] text-[var(--muted)]">Perlu peninjauan admin</p>
        </Link>

        <Link
          href="/dashboard/admin/resep?status=disetujui"
          className="bg-[var(--bg-card)] rounded-[22px] border border-[var(--border)] p-4 shadow-sm hover:border-[#133E2B] transition-colors flex flex-col gap-1.5"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
              Resep Disetujui
            </span>
            <CheckCircle2 className="w-4 h-4 text-[#133E2B] dark:text-[#6EE7B7]" aria-hidden="true" />
          </div>
          <div className="text-2xl font-black text-[var(--text)] tabular-nums">
            {periodStats.disetujui.toLocaleString("id-ID")}
          </div>
          <p className="text-[11px] text-[var(--muted)]">Tayang di katalog publik</p>
        </Link>

        <Link
          href="/dashboard/admin/resep?status=ditolak"
          className="bg-[var(--bg-card)] rounded-[22px] border border-[var(--border)] p-4 shadow-sm hover:border-[#133E2B] transition-colors flex flex-col gap-1.5"
        >
          <div className="flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
              Resep Ditolak
            </span>
            <XCircle className="w-4 h-4 text-[#B42318]" aria-hidden="true" />
          </div>
          <div className="text-2xl font-black text-[var(--text)] tabular-nums">
            {periodStats.ditolak.toLocaleString("id-ID")}
          </div>
          <p className="text-[11px] text-[var(--muted)]">
            {periodStats.newRecipes} resep masuk pada periode ini
          </p>
        </Link>
      </div>

      {/* Banner Dampak Real + Tautan Moderasi */}
      <div className="rounded-[22px] bg-[#133E2B] px-5 py-4 text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/15 border border-white/20">
            <Leaf className="h-5 w-5 text-[#9BF5A8]" aria-hidden="true" />
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-[#9BF5A8]">
              Akumulasi Dampak Terdata
            </p>
            <p className="text-base sm:text-lg font-bold">
              {(ringkasan?.total_kg ?? 0).toLocaleString("id-ID", {
                maximumFractionDigits: 1,
              })}{" "}
              kg pangan diselamatkan · {formatRupiah(ringkasan?.total_rupiah ?? 0)}
            </p>
          </div>
        </div>
        <Link
          href="/dashboard/admin/resep"
          className="inline-flex min-h-[40px] items-center justify-center gap-2 rounded-full bg-white px-4 py-2 text-xs font-bold text-[#133E2B] hover:bg-[#E8F5EC] transition-colors shrink-0"
        >
          <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
          <span>Antrean Moderasi ({periodStats.menunggu})</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
      </div>

      {/* Grafik Pertumbuhan Pengguna & Analisis Mingguan (100% Data Real) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <section className="bg-[var(--bg-card)] rounded-[22px] border border-[var(--border)] p-5 shadow-sm">
          <h2 className="text-base font-extrabold text-[var(--text)]">
            Pertumbuhan Pengguna (8 Minggu Terakhir)
          </h2>
          <p className="text-xs text-[var(--muted)] mb-5">
            Pendaftaran akun baru per minggu berdasarkan data profil terdaftar.
          </p>

          {!hasUserGrowthData ? (
            <div className="py-10 text-center text-sm text-[var(--muted)] font-medium">
              Belum ada data
            </div>
          ) : (
            <div className="flex items-end justify-between gap-2 h-44 pt-4 border-b border-[var(--border)]">
              {weeklyUserBuckets.map((b, idx) => {
                const heightPct = b.count > 0 ? Math.max(8, Math.round((b.count / maxUserBucket) * 100)) : 2;
                return (
                  <div
                    key={`${b.label}-${idx}`}
                    className="flex-1 flex flex-col items-center justify-end h-full gap-1.5 min-w-0"
                  >
                    <span className="text-[11px] font-bold text-[#133E2B] dark:text-[#6EE7B7] tabular-nums">
                      {b.count}
                    </span>
                    <div
                      className="w-full max-w-[36px] rounded-t-lg bg-[#133E2B] dark:bg-[#2E8B57] transition-all"
                      style={{ height: `${heightPct}%` }}
                      aria-label={`${b.label}: ${b.count} pengguna baru`}
                    />
                    <span className="text-[10px] font-medium text-[var(--muted)] truncate max-w-full pb-1">
                      {b.label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        <section className="bg-[var(--bg-card)] rounded-[22px] border border-[var(--border)] p-5 shadow-sm">
          <h2 className="text-base font-extrabold text-[var(--text)]">
            Analisis Bahan per Minggu
          </h2>
          <p className="text-xs text-[var(--muted)] mb-5">
            Jumlah analisis bahan pangan yang dicatat pengguna per minggu.
          </p>

          {!hasAnalisisData ? (
            <div className="py-10 text-center text-sm text-[var(--muted)] font-medium">
              Belum ada data
            </div>
          ) : (
            <div className="flex items-end justify-between gap-2 h-44 pt-4 border-b border-[var(--border)]">
              {mingguanAnalisis.map((item, idx) => {
                const heightPct =
                  item.jumlah > 0
                    ? Math.max(8, Math.round((item.jumlah / maxAnalisis) * 100))
                    : 2;
                return (
                  <div
                    key={`${item.label}-${idx}`}
                    className="flex-1 flex flex-col items-center justify-end h-full gap-1.5 min-w-0"
                  >
                    <span className="text-[11px] font-bold text-[#133E2B] dark:text-[#6EE7B7] tabular-nums">
                      {item.jumlah}
                    </span>
                    <div
                      className="w-full max-w-[40px] rounded-t-lg bg-[#1B6B3A] dark:bg-[#34D399] transition-all"
                      style={{ height: `${heightPct}%` }}
                      aria-label={`${item.label}: ${item.jumlah} analisis`}
                    />
                    <span className="text-[10px] font-medium text-[var(--muted)] truncate max-w-full pb-1">
                      {item.label}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Feed Aktivitas Terbaru Real */}
      <section className="bg-[var(--bg-card)] rounded-[22px] border border-[var(--border)] p-5 shadow-sm">
        <div className="flex items-center justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-extrabold text-[var(--text)]">
              Aktivitas Terbaru
            </h2>
            <p className="text-xs text-[var(--muted)]">
              Kiriman resep komunitas dan pendaftaran akun terbaru dari database.
            </p>
          </div>
        </div>

        {realActivities.length === 0 ? (
          <div className="py-8 text-center text-sm text-[var(--muted)] font-medium">
            Belum ada data
          </div>
        ) : (
          <div className="divide-y divide-[var(--border)]">
            {realActivities.map((act) => (
              <Link
                key={act.id}
                href={act.href}
                className="py-3 flex items-center justify-between gap-3 hover:bg-[var(--bg-soft)]/60 px-2 rounded-xl transition-colors"
              >
                <div className="min-w-0">
                  <p className="text-sm font-bold text-[var(--text)] truncate">
                    {act.title}
                  </p>
                  <p className="text-xs text-[var(--muted)] truncate">
                    {act.subtitle}
                  </p>
                </div>
                <span className="text-[11px] font-medium text-[var(--muted)] shrink-0">
                  {formatDateTimeID(act.created_at)}
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
