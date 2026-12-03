"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  BarChart2,
  Calendar,
  ClipboardCheck,
  Scale,
  ShieldAlert,
  UserCheck,
  Users,
  Wallet,
} from "lucide-react";
import { HeroSection } from "@/components/admin/features/dashboard/HeroSection";
import { StatCard } from "@/components/admin/features/dashboard/StatCard";
import { ImpactBanner } from "@/components/admin/features/dashboard/ImpactBanner";
import { UserGrowthChart } from "@/components/admin/features/dashboard/UserGrowthChart";
import { ActivityFeed } from "@/components/admin/features/dashboard/ActivityFeed";
import { ExportRecapModal } from "@/components/admin/features/dashboard/ExportRecapModal";
import { IngredientFormModal } from "@/components/admin/features/ingredients/IngredientFormModal";
import { GlassDrawer } from "@/components/admin/ui/GlassDrawer";
import { GlassButton } from "@/components/admin/ui/GlassButton";
import { SectionCard, SemanticBadge } from "@/components/admin/ui/AdminSystem";
import { useAdminStore, type GlobalPeriod } from "@/lib/admin/admin-store";
import { computeStatsForPeriod } from "@/lib/admin/period-metrics";
import {
  formatNumberID,
  type AdminRoute,
  type GrowthPoint,
  type StatCardData,
} from "@/lib/admin/dashboard-data";
import { formatRupiah } from "@/lib/kalkulator";

export interface LiveAdminRingkasan {
  total_pengguna: number;
  rumah_tangga: number;
  usaha: number;
  admin: number;
  total_analisis: number;
  total_kg: number;
  total_rupiah: number;
  mingguan: { label: string; jumlah: number }[];
}

const PERIOD_CHIPS: { id: GlobalPeriod; label: string; comparison: string }[] = [
  { id: "7d", label: "7 Hari", comparison: "7 hari sebelumnya" },
  { id: "30d", label: "30 Hari", comparison: "30 hari sebelumnya" },
  { id: "quarter", label: "Kuartal Ini", comparison: "kuartal sebelumnya" },
  { id: "custom", label: "Kustom", comparison: "periode sebelumnya" },
];

const MODULE_CTA_LABEL: Record<AdminRoute, string> = {
  dashboard: "Buka Dasbor",
  pengguna: "Buka Manajemen Pengguna",
  bahan: "Buka Database Bahan",
  resep: "Buka Antrean Moderasi Resep",
  "resep-baru": "Buka Tambah Resep Baru",
  edukasi: "Buka Konten Edukasi",
  peta: "Buka Peta Kuliner",
  pengaturan: "Buka Pengaturan",
  login: "Masuk Panel Admin",
};

function getStatBreakdown(stat: StatCardData): {
  summary: string;
  items: { label: string; value: string }[];
} {
  if (stat.id === "total-users") {
    const relawan = Math.round(stat.value * 0.68);
    const mitra = Math.round(stat.value * 0.19);
    const pegiat = Math.max(0, stat.value - relawan - mitra);
    return {
      summary: `${formatNumberID(stat.value)} akun terdaftar (relawan, mitra, pegiat)`,
      items: [
        { label: "Relawan Penyelamat", value: formatNumberID(relawan) },
        { label: "Mitra Dapur & Resto", value: formatNumberID(mitra) },
        { label: "Pegiat Komunitas", value: formatNumberID(pegiat) },
      ],
    };
  }
  if (stat.id === "active-today") {
    const kurasi = Math.round(stat.value * 0.42);
    const jemput = Math.max(0, stat.value - kurasi);
    return {
      summary: `${formatNumberID(stat.value)} sesi aktif & penjemputan pangan`,
      items: [
        { label: "Penjemputan Surplus", value: formatNumberID(jemput) },
        { label: "Interaksi Kurasi Resep", value: formatNumberID(kurasi) },
      ],
    };
  }
  if (stat.id === "total-recipes") {
    const terbit = Math.round(stat.value * 0.85);
    const antrean = Math.max(0, stat.value - terbit);
    return {
      summary: `${formatNumberID(stat.value)} kreasi olahan pangan sisa terdata`,
      items: [
        { label: "Resep Terbit", value: formatNumberID(terbit) },
        { label: "Menunggu Moderasi", value: formatNumberID(antrean) },
      ],
    };
  }
  return {
    summary: `${formatNumberID(stat.value)} bahan & komoditas pangan aktif`,
    items: [
      { label: "Bahan Pokok & Sayur", value: formatNumberID(Math.round(stat.value * 0.6)) },
      { label: "Protein & Olahan", value: formatNumberID(Math.round(stat.value * 0.4)) },
    ],
  };
}

interface AdminDashboardHubProps {
  liveRingkasan?: LiveAdminRingkasan | null;
  livePendingCount?: number;
  liveError?: string | null;
}

export function AdminDashboardHub({
  liveRingkasan = null,
  livePendingCount = 0,
  liveError = null,
}: AdminDashboardHubProps) {
  const { stats, globalPeriod, setGlobalPeriod, navigate } = useAdminStore();
  const [exportOpen, setExportOpen] = useState(false);
  const [ingredientModalOpen, setIngredientModalOpen] = useState(false);
  const [drilldownStat, setDrilldownStat] = useState<StatCardData | null>(null);
  const [drilldownPoint, setDrilldownPoint] = useState<{
    point: GrowthPoint;
    period: string;
  } | null>(null);

  const activePeriodMeta =
    PERIOD_CHIPS.find((p) => p.id === globalPeriod) ?? PERIOD_CHIPS[1];
  const { stats: periodStats, config: periodConfig } = computeStatsForPeriod(
    stats,
    globalPeriod
  );
  const statDetail = drilldownStat ? getStatBreakdown(drilldownStat) : null;

  const urgentItems = [
    {
      title: "Antrean Moderasi Resep",
      note:
        livePendingCount > 0
          ? `${livePendingCount} kiriman menunggu tinjauan dari database`
          : "Tinjau resep komunitas yang menunggu kurasi",
      href: "/dashboard/admin/resep",
      icon: ClipboardCheck,
      tone: "warning" as const,
      badge: livePendingCount > 0 ? `${livePendingCount} menunggu` : "Perlu tinjau",
    },
    {
      title: "Verifikasi Pengguna & Mitra",
      note: "Kelola akun, peran, dan status verifikasi pengguna",
      href: "/dashboard/admin/pengguna",
      icon: UserCheck,
      tone: "info" as const,
      badge: "Manajemen",
    },
    {
      title: "Laporan & Keamanan Sistem",
      note: "Pantau laporan keamanan dan aktivitas admin",
      href: "/dashboard/admin/reports",
      icon: ShieldAlert,
      tone: "danger" as const,
      badge: "Pantau",
    },
  ];

  return (
    <div className="flex flex-col gap-5 pb-12">
      {liveError && (
        <div
          role="alert"
          className="rounded-2xl border border-[#133E2B]/25 bg-[var(--bg-card)] px-4 py-3 text-sm font-semibold text-[var(--text)] flex items-center gap-3"
        >
          <AlertCircle className="w-4 h-4 shrink-0 text-[#B45309]" />
          <span>{liveError}</span>
        </div>
      )}

      {/* Ringkasan Database Live (muncul saat Supabase aktif & mengembalikan data) */}
      {liveRingkasan && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="bg-[var(--bg-card)] rounded-[22px] border border-[var(--border)] p-4 shadow-sm flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
                Pengguna Live
              </span>
              <div className="w-8 h-8 rounded-xl bg-[#E8F5EC] text-[#133E2B] flex items-center justify-center">
                <Users className="w-4 h-4" aria-hidden="true" />
              </div>
            </div>
            <div className="text-2xl font-black text-[var(--text)] tabular-nums">
              {liveRingkasan.total_pengguna.toLocaleString("id-ID")}
            </div>
            <p className="text-[11px] text-[var(--muted)]">
              RT {liveRingkasan.rumah_tangga} · Usaha {liveRingkasan.usaha} · Admin{" "}
              {liveRingkasan.admin}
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
              {liveRingkasan.total_analisis.toLocaleString("id-ID")}
            </div>
            <p className="text-[11px] text-[var(--muted)]">Riwayat analisis database</p>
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
              {liveRingkasan.total_kg.toLocaleString("id-ID", {
                maximumFractionDigits: 1,
              })}{" "}
              kg
            </div>
            <p className="text-[11px] text-[var(--muted)]">Akumulasi bahan pangan</p>
          </div>

          <div className="bg-[var(--bg-card)] rounded-[22px] border border-[var(--border)] p-4 shadow-sm flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
                Estimasi Hemat
              </span>
              <div className="w-8 h-8 rounded-xl bg-[#E8F5EC] text-[#133E2B] flex items-center justify-center">
                <Wallet className="w-4 h-4" aria-hidden="true" />
              </div>
            </div>
            <div className="text-xl font-black text-[#133E2B] dark:text-[#6EE7B7] tabular-nums truncate">
              {formatRupiah(liveRingkasan.total_rupiah)}
            </div>
            <p className="text-[11px] text-[var(--muted)]">Potensi nilai ekonomi</p>
          </div>
        </div>
      )}

      <HeroSection
        onDownloadRecap={() => setExportOpen(true)}
        onAddBatch={() => setIngredientModalOpen(true)}
      />

      {/* Filter Periode Global */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-[12px] text-[var(--muted)]">
          <Calendar className="h-3.5 w-3.5 text-[#133E2B] dark:text-[#6EE7B7]" aria-hidden="true" />
          <span>Periode metrik:</span>
        </div>
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Filter periode dasbor"
        >
          {PERIOD_CHIPS.map((p) => {
            const active = globalPeriod === p.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => setGlobalPeriod(p.id)}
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

      {/* 4 Kartu KPI */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5">
        {periodStats.map((stat) => (
          <StatCard
            key={stat.id}
            stat={stat}
            periodLabel={`vs ${periodConfig.compareLabel}`}
            onClick={(s) => setDrilldownStat(s)}
          />
        ))}
      </div>

      {/* Prioritas & Aksi Cepat */}
      <SectionCard title="Prioritas Operasional Hari Ini">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {urgentItems.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.title}
                href={item.href}
                className="group flex items-start gap-3 rounded-[14px] border border-[var(--border)] bg-[var(--bg-soft)]/70 p-3.5 hover:border-[#133E2B] transition-colors"
              >
                <div className="w-9 h-9 rounded-xl bg-[#E8F5EC] text-[#133E2B] dark:bg-[#163425] dark:text-[#A7F3C0] flex items-center justify-center shrink-0">
                  <Icon className="w-4 h-4" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-[13px] text-[var(--text)] group-hover:text-[#133E2B] dark:group-hover:text-[#6EE7B7] truncate">
                      {item.title}
                    </p>
                    <SemanticBadge tone={item.tone}>{item.badge}</SemanticBadge>
                  </div>
                  <p className="mt-1 text-[11px] text-[var(--muted)]">
                    {item.note}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </SectionCard>

      <ImpactBanner onViewReport={() => setExportOpen(true)} />

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.62fr)_minmax(290px,1fr)] gap-3.5 items-start">
        <UserGrowthChart
          onSelectPoint={(point, period) => setDrilldownPoint({ point, period })}
        />
        <ActivityFeed />
      </div>

      {/* Drill-down Drawer */}
      <GlassDrawer
        isOpen={Boolean(drilldownStat || drilldownPoint)}
        onClose={() => {
          setDrilldownStat(null);
          setDrilldownPoint(null);
        }}
        side="right"
        title={
          drilldownStat
            ? `Rincian: ${drilldownStat.title}`
            : `Rincian Titik: ${drilldownPoint?.point.label ?? ""}`
        }
        subtitle={
          drilldownStat
            ? drilldownStat.description
            : `Periode ${drilldownPoint?.period ?? ""}`
        }
      >
        <div className="p-4 space-y-4">
          {drilldownStat && statDetail ? (
            <>
              <div className="rounded-[14px] bg-[var(--bg-soft)] border border-[var(--border)] p-4 space-y-2">
                <p className="text-[12px] font-semibold text-[var(--text)]">
                  {drilldownStat.title}: {statDetail.summary}
                </p>
                <p className="text-[26px] font-bold text-[#133E2B] dark:text-[#6EE7B7] tabular-nums">
                  {formatNumberID(drilldownStat.value)}
                </p>
                <p className="text-[12px] text-[var(--muted)]">
                  Naik <strong>{drilldownStat.trend.replace(/^\+/, "")}</strong>{" "}
                  dibanding {activePeriodMeta.comparison}
                </p>
              </div>

              <div className="rounded-[14px] bg-[var(--bg-card)] border border-[var(--border)] p-4 space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
                  Rincian per Kategori
                </p>
                {statDetail.items.map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between text-[13px] py-1 border-b last:border-b-0 border-[var(--border)]"
                  >
                    <span className="text-[var(--muted)]">{row.label}</span>
                    <strong className="font-semibold text-[var(--text)] tabular-nums">
                      {row.value}
                    </strong>
                  </div>
                ))}
              </div>

              <GlassButton
                variant="primary"
                onClick={() => {
                  const target = drilldownStat.targetRoute;
                  setDrilldownStat(null);
                  navigate(target);
                }}
                className="h-[36px] w-full text-[13px]"
              >
                <span>{MODULE_CTA_LABEL[drilldownStat.targetRoute]}</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </GlassButton>
            </>
          ) : drilldownPoint ? (
            <div className="space-y-3">
              <div className="rounded-[14px] bg-[var(--bg-soft)] border border-[var(--border)] p-4 space-y-2 text-[13px]">
                <div className="flex justify-between">
                  <span className="text-[var(--muted)]">Pertumbuhan Riil</span>
                  <strong>{formatNumberID(drilldownPoint.point.actual)} pengguna</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--muted)]">Target Proyeksi</span>
                  <strong>
                    {formatNumberID(drilldownPoint.point.projected)} pengguna
                  </strong>
                </div>
              </div>
              <GlassButton
                variant="primary"
                onClick={() => {
                  setDrilldownPoint(null);
                  navigate("pengguna");
                }}
                className="h-[36px] w-full text-[13px]"
              >
                Buka Manajemen Pengguna
              </GlassButton>
            </div>
          ) : null}
        </div>
      </GlassDrawer>

      <ExportRecapModal
        isOpen={exportOpen}
        onClose={() => setExportOpen(false)}
      />

      <IngredientFormModal
        isOpen={ingredientModalOpen}
        onClose={() => setIngredientModalOpen(false)}
        editingItem={null}
      />
    </div>
  );
}
