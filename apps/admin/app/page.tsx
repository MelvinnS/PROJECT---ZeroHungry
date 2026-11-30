"use client";

import React, { useState } from "react";
import { AdminLayout } from "@/components/layout/AdminLayout";
import { HeroSection } from "@/components/features/dashboard/HeroSection";
import { StatCard } from "@/components/features/dashboard/StatCard";
import { ImpactBanner } from "@/components/features/dashboard/ImpactBanner";
import { UserGrowthChart } from "@/components/features/dashboard/UserGrowthChart";
import { ActivityFeed } from "@/components/features/dashboard/ActivityFeed";
import { ExportRecapModal } from "@/components/features/dashboard/ExportRecapModal";
import { IngredientFormModal } from "@/components/features/ingredients/IngredientFormModal";
import { GlassDrawer } from "@/components/ui/GlassDrawer";
import { GlassButton } from "@/components/ui/GlassButton";
import { SectionCard, SemanticBadge } from "@/components/ui/AdminSystem";
import { useAdminStore, type GlobalPeriod } from "@/lib/admin-store";
import { computeStatsForPeriod } from "@/lib/period-metrics";
import {
  formatNumberID,
  type AdminRoute,
  type GrowthPoint,
  type StatCardData,
} from "@/lib/dashboard-data";
import { AlertCircle, ArrowRight, Calendar, ClipboardCheck, ShieldAlert, UserCheck } from "lucide-react";
import Link from "next/link";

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
  tantangan: "Buka Monitoring & Keamanan AI",
  laporan: "Buka Laporan & Analitik",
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
        { label: "Dalam Antrean Moderasi", value: formatNumberID(antrean) },
      ],
    };
  }
  return {
    summary: `${formatNumberID(stat.value)} mitra usaha pangan terverifikasi`,
    items: [
      { label: "Restoran & Kafe", value: formatNumberID(Math.round(stat.value * 0.55)) },
      { label: "Bakery & Ritel", value: formatNumberID(Math.round(stat.value * 0.45)) },
    ],
  };
}

export default function AdminHomePage() {
  const { navigate, stats, globalPeriod, setGlobalPeriod } = useAdminStore();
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

  return (
    <AdminLayout>
      <div className="flex flex-col gap-[14px]">
        <HeroSection
          onDownloadRecap={() => setExportOpen(true)}
          onAddBatch={() => setIngredientModalOpen(true)}
        />

        {/* Global Period Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[14px] bg-[var(--bg-card)] border border-[var(--border)] px-3.5 py-2">
          <span className="inline-flex items-center gap-1.5 text-[12px] font-medium text-muted">
            <Calendar className="h-3.5 w-3.5 text-[#1E6B43]" aria-hidden="true" />
            Filter Periode Global:
          </span>
          <div className="flex flex-wrap items-center gap-1.5">
            {PERIOD_CHIPS.map((p) => (
              <GlassButton
                key={p.id}
                variant={globalPeriod === p.id ? "primary" : "ghost"}
                onClick={() => setGlobalPeriod(p.id)}
                className="h-[28px] px-3 text-[11px] whitespace-nowrap"
              >
                {p.label}
              </GlassButton>
            ))}
          </div>
        </div>

        <section
          aria-label="Ringkasan statistik utama"
          className="admin-enter"
          style={{ "--enter-index": 1 } as React.CSSProperties}
        >
          <div className="grid grid-cols-1 min-[400px]:grid-cols-2 lg:grid-cols-4 gap-[14px]">
            {periodStats.map((stat) => (
              <div
                key={stat.id}
                className="cursor-pointer"
                onClick={() => setDrilldownStat(stat)}
              >
                <StatCard stat={stat} periodLabel={periodConfig.compareLabel} />
              </div>
            ))}
          </div>
        </section>

        {/* Pusat Kerja Harian Admin: Perlu Tindakan */}
        <SectionCard
          title="Perlu Tindakan Hari Ini"
          description={`Ringkasan antrean prioritas dan SLA operasional (${periodConfig.label} • Data contoh)`}
          rightSlot={
            <SemanticBadge tone="warning">4 antrean aktif</SemanticBadge>
          }
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-[12px]">
            {[
              {
                title: "Antrean Moderasi Resep",
                count: "6 resep",
                note: "2 mendekati batas SLA 24 jam",
                tone: "warning" as const,
                href: "/admin/resep/moderasi",
                icon: ClipboardCheck,
              },
              {
                title: "Verifikasi Mitra Tertunda",
                count: "4 usaha",
                note: "Menunggu tinjauan NIB & higiene",
                tone: "info" as const,
                href: "/admin/pengguna",
                icon: UserCheck,
              },
              {
                title: "Laporan Keamanan Pangan",
                count: "2 laporan",
                note: "Perlu verifikasi kurator",
                tone: "danger" as const,
                href: "/admin/reports",
                icon: ShieldAlert,
              },
              {
                title: "SLA Terlewat (>48 Jam)",
                count: "1 tiket",
                note: "Prioritas tindak lanjut segera",
                tone: "danger" as const,
                href: "/admin/reports",
                icon: AlertCircle,
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.title}
                  href={item.href}
                  className="group flex flex-col justify-between gap-2 rounded-[12px] border border-[var(--border)] bg-[var(--bg-soft)]/70 p-3 hover:border-[#1E6B43]/50 hover:bg-[var(--mint-50)]/60 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2">
                    <Icon className="h-4 w-4 text-[#1E6B43] shrink-0" aria-hidden="true" />
                    <SemanticBadge tone={item.tone}>{item.count}</SemanticBadge>
                  </div>
                  <div>
                    <p className="font-semibold text-ink group-hover:text-[#1E6B43]">
                      {item.title}
                    </p>
                    <p className="mt-0.5 text-[11px] text-muted">{item.note}</p>
                  </div>
                </Link>
              );
            })}
          </div>
        </SectionCard>

        <ImpactBanner onViewReport={() => setExportOpen(true)} />

        <div
          className="admin-enter grid grid-cols-1 lg:grid-cols-[minmax(0,1.62fr)_minmax(290px,1fr)] gap-[14px] items-start"
          style={{ "--enter-index": 3 } as React.CSSProperties}
        >
          <UserGrowthChart
            onSelectPoint={(point, period) =>
              setDrilldownPoint({ point, period })
            }
          />
          <ActivityFeed />
        </div>
      </div>

      {/* Drill-down Drawer for StatCard or Chart Point */}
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
                <p className="text-[12px] font-semibold text-ink">
                  {drilldownStat.title}: {statDetail.summary}
                </p>
                <p className="text-[26px] font-bold text-[#1E6B43] tabular-nums">
                  {formatNumberID(drilldownStat.value)}
                </p>
                <p className="text-[12px] text-muted">
                  Naik <strong>{drilldownStat.trend.replace(/^\+/, "")}</strong>{" "}
                  dibanding {activePeriodMeta.comparison}
                </p>
              </div>

              <div className="rounded-[14px] bg-[var(--bg-card)] border border-[var(--border)] p-4 space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted">
                  Rincian per Kategori
                </p>
                {statDetail.items.map((row) => (
                  <div
                    key={row.label}
                    className="flex items-center justify-between text-[13px] py-1 border-b last:border-b-0 border-[var(--border)]"
                  >
                    <span className="text-muted">{row.label}</span>
                    <strong className="font-semibold text-ink tabular-nums">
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
                  <span className="text-muted">Pertumbuhan Riil</span>
                  <strong>{formatNumberID(drilldownPoint.point.actual)} pengguna</strong>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted">Target Proyeksi</span>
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
    </AdminLayout>
  );
}
