"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Users,
  Store,
  Scale,
  Coins,
  Download,
  Plus,
  ArrowRight,
  Leaf,
  Clock,
  Sparkles,
  CheckCircle2,
  ChefHat,
  RefreshCw,
} from "lucide-react";
import { StatCard } from "@/components/ui/StatCard";
import { Card } from "@/components/ui/Card";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { Modal } from "@/components/ui/Modal";
import { DataTable } from "@/components/ui/DataTable";
import {
  DASHBOARD_GROWTH_DATA,
  DASHBOARD_SURPLUS_BATCHES,
} from "@/lib/mock-core";
import { formatAngka } from "@/lib/format";

type PeriodKey = "mingguan" | "bulanan" | "tahunan";

type Batch = {
  id: string;
  bahan: string;
  jumlah: string;
  sumber: string;
  kota: string;
  urgensi: "segar" | "segera_olah" | "kritis";
  keamanan: "aman" | "waspada";
};

type NewBatch = {
  bahan: string;
  jumlah: string;
  sumber: string;
  kota: string;
  urgensi: "segar" | "segera_olah" | "kritis";
};

export const DashboardView: React.FC = () => {
  const [period, setPeriod] = useState<PeriodKey>("bulanan");
  const [hoveredIdx, setHoveredIdx] = useState<number>(5);
  const [batchModalOpen, setBatchModalOpen] = useState(false);
  const [batches, setBatches] = useState<Batch[]>(DASHBOARD_SURPLUS_BATCHES);
  const [newBatch, setNewBatch] = useState<NewBatch>({
    bahan: "",
    jumlah: "",
    sumber: "",
    kota: "Jakarta Selatan",
    urgensi: "segera_olah",
  });
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const series = DASHBOARD_GROWTH_DATA[period];
  const maxVal = Math.max(...series.map((d) => Math.max(d.riil, d.proyeksi)), 1);

  // Koordinat SVG responsif (viewBox 600x200)
  const chartWidth = 600;
  const chartHeight = 190;
  const padX = 28;
  const padY = 20;

  const getPoints = (key: "riil" | "proyeksi") =>
    series.map((d, i) => {
      const x =
        padX + (i / Math.max(series.length - 1, 1)) * (chartWidth - padX * 2);
      const y =
        chartHeight -
        padY -
        (d[key] / (maxVal * 1.12)) * (chartHeight - padY * 2);
      return { x, y, ...d };
    });

  const riilPoints = getPoints("riil");
  const proyeksiPoints = getPoints("proyeksi");

  const toPolyline = (pts: { x: number; y: number }[]) =>
    pts.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

  const areaPath =
    riilPoints.length > 0
      ? `M ${riilPoints[0].x},${chartHeight - padY} ` +
        riilPoints.map((p) => `L ${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ") +
        ` L ${riilPoints[riilPoints.length - 1].x},${chartHeight - padY} Z`
      : "";

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3200);
  };

  const handleExportCsv = () => {
    const csv = [
      "Periode,Label,Pengguna Riil,Proyeksi,Bahan Diselamatkan (kg)",
      ...series.map((r) => `${period},${r.label},${r.riil},${r.proyeksi},${r.kg}`),
    ].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `rekap-sirkula-${period}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Rekap dampak nasional berhasil diunduh (CSV).");
  };

  const handleAddBatch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBatch.bahan.trim() || !newBatch.sumber.trim()) return;
    const id = `B-${416 + batches.length}`;
    setBatches((prev) => [
      {
        id,
        bahan: newBatch.bahan.trim(),
        jumlah: `${newBatch.jumlah || "20 kg"} · Batch #${id}`,
        sumber: newBatch.sumber.trim(),
        kota: newBatch.kota,
        urgensi: newBatch.urgensi,
        keamanan: newBatch.urgensi === "kritis" ? "waspada" : "aman",
      },
      ...prev,
    ]);
    setNewBatch({
      bahan: "",
      jumlah: "",
      sumber: "",
      kota: "Jakarta Selatan",
      urgensi: "segera_olah",
    });
    setBatchModalOpen(false);
    showToast(`Batch #${id} berhasil ditambahkan ke pantauan surplus.`);
  };

  const activePoint = riilPoints[Math.min(hoveredIdx, riilPoints.length - 1)];

  return (
    <div className="space-y-6">
      {toastMsg && (
        <div className="fixed bottom-20 lg:bottom-6 right-6 z-50 bg-[#14532D] text-white px-4 py-3 rounded-xl shadow-lg text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-[#A6F4BC]" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Top Banner / Greeting & Quick Action Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-2 max-w-2xl">
          <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#DCFCE7] dark:bg-emerald-950/80 text-[#14532D] dark:text-emerald-300 text-xs font-semibold">
            <span className="w-1.5 h-1.5 rounded-full bg-[#15803D]" />
            SDG 12.3 Initiative Tracker · Wilayah Indonesia
          </span>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-[#111827] dark:text-white leading-tight">
            Halo, Admin! Ini{" "}
            <span className="text-[#15803D] dark:text-emerald-400">dampak hari ini.</span>
          </h1>
          <p className="text-sm text-[#64748B] dark:text-emerald-200/75 leading-relaxed">
            Pantau pertumbuhan ekosistem Rumah Tangga, UMKM, dan Petani serta akumulasi
            penyelamatan pangan nasional secara real-time.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Button variant="outline" onClick={handleExportCsv}>
            <Download className="w-4 h-4 text-[#14532D] dark:text-emerald-300" />
            Unduh Rekap
          </Button>
          <Button variant="primary" onClick={() => setBatchModalOpen(true)}>
            <Plus className="w-4 h-4" />
            Tambah Batch Bahan
          </Button>
        </div>
      </div>

      {/* 4 Key KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard
          title="Total Pengguna Aktif"
          value="12.480"
          trend="+14.2%"
          subtitle="Rumah tangga, relawan & pegiat"
          icon={<Users className="w-5 h-5" />}
        />
        <StatCard
          title="UMKM & Petani Terverifikasi"
          value="214"
          trend="+5.2%"
          subtitle="Restoran, bakery, UMKM & kelompok tani"
          icon={<Store className="w-5 h-5" />}
        />
        <StatCard
          title="Total Bahan Diselamatkan"
          value="48.230"
          unit="kg"
          trend="+18.1%"
          subtitle="Setara 144.690 porsi layak makan"
          icon={<Scale className="w-5 h-5" />}
        />
        <StatCard
          title="Total Dampak Ekonomi"
          value="Rp 1,2 M"
          trend="+11.6%"
          subtitle="Akumulasi penghematan & nilai olahan"
          icon={<Coins className="w-5 h-5" />}
        />
      </section>

      {/* Highlight Banner Emerald Gelap (Figma Row 2) */}
      <section className="rounded-2xl bg-[#14532D] dark:bg-gradient-to-r dark:from-[#14532D] dark:to-[#113A22] border border-[#15803D]/30 p-6 sm:p-7 text-white shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="flex items-start sm:items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-white/15 flex items-center justify-center shrink-0">
            <Leaf className="w-6 h-6 text-[#A6F4BC]" />
          </div>
          <div>
            <p className="text-xs font-bold tracking-wider uppercase text-[#A6F4BC]">
              REKAP CAPAIAN BERKELANJUTAN
            </p>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight mt-0.5">
              Total dampak nasional: 48.230 kg makanan diselamatkan · Rp 1,2 M
            </h2>
            <p className="text-xs sm:text-sm text-emerald-100/80 mt-1">
              Berkontribusi langsung pada target reduksi susut pangan di 38 provinsi Indonesia.
            </p>
          </div>
        </div>

        <Link
          href="/admin/analytics"
          className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-full bg-white text-[#14532D] hover:bg-emerald-50 font-bold text-sm transition-colors shrink-0 shadow-sm"
        >
          <span>Lihat Laporan</span>
          <ArrowRight className="w-4 h-4" />
        </Link>
      </section>

      {/* Main Analytics Chart + Recent Activities & Warnings */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left 8 Cols: Interactive Growth & Food Rescue Chart */}
        <Card className="xl:col-span-8 p-6 flex flex-col justify-between gap-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-[#111827] dark:text-white">
                Pertumbuhan & Dampak Penyelamatan
              </h2>
              <p className="text-xs text-[#64748B] dark:text-emerald-200/70 mt-0.5">
                Akumulasi akun aktif & tren penyelamatan pangan ({period})
              </p>
            </div>

            <div className="inline-flex p-1 rounded-full bg-[#F8FAFC] dark:bg-[#0B1911] border border-[#E2E8F0] dark:border-emerald-900/50 self-start">
              {(["mingguan", "bulanan", "tahunan"] as PeriodKey[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setPeriod(key);
                    setHoveredIdx(series.length - 1);
                  }}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold capitalize transition-colors cursor-pointer ${
                    period === key
                      ? "bg-[#14532D] text-white dark:bg-[#15803D]"
                      : "text-[#64748B] dark:text-emerald-200/70 hover:text-[#111827] dark:hover:text-white"
                  }`}
                >
                  {key}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-xl bg-[#F8FAFC] dark:bg-[#0B1911] border border-[#E2E8F0] dark:border-emerald-900/50 p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
              <span className="font-medium text-[#64748B] dark:text-emerald-200/70">
                Target Kuartal: <strong className="text-[#111827] dark:text-white">15.000 Akun</strong>
              </span>
              <div className="flex items-center gap-4">
                <span className="inline-flex items-center gap-1.5 text-[#64748B] dark:text-emerald-200/80">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#15803D]" />
                  Pertumbuhan Riil ({formatAngka(activePoint?.riil ?? 12480)})
                </span>
                <span className="inline-flex items-center gap-1.5 text-[#64748B] dark:text-emerald-200/80">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#86EFAC]" />
                  Tren Proyeksi
                </span>
              </div>
            </div>

            {/* Responsive Interactive SVG Line/Area Chart */}
            <div className="relative w-full">
              <svg
                viewBox={`0 0 ${chartWidth} ${chartHeight}`}
                className="w-full h-48 sm:h-56 overflow-visible"
                role="img"
                aria-label="Grafik pertumbuhan pengguna dan penyelamatan pangan"
              >
                <defs>
                  <linearGradient id="sirkulaArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#15803D" stopOpacity="0.28" />
                    <stop offset="100%" stopColor="#15803D" stopOpacity="0.02" />
                  </linearGradient>
                </defs>

                {/* Horizontal Gridlines */}
                {[0.25, 0.5, 0.75, 1].map((ratio) => {
                  const y = chartHeight - padY - ratio * (chartHeight - padY * 2);
                  return (
                    <line
                      key={ratio}
                      x1={padX}
                      x2={chartWidth - padX}
                      y1={y}
                      y2={y}
                      stroke="currentColor"
                      className="text-slate-200 dark:text-emerald-900/60"
                      strokeDasharray="4 4"
                    />
                  );
                })}

                {/* Area Fill */}
                <path d={areaPath} fill="url(#sirkulaArea)" />

                {/* Proyeksi Dashed Line */}
                <polyline
                  fill="none"
                  stroke="#86EFAC"
                  strokeWidth="2.5"
                  strokeDasharray="6 4"
                  points={toPolyline(proyeksiPoints)}
                />

                {/* Riil Solid Line */}
                <polyline
                  fill="none"
                  stroke="#15803D"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  points={toPolyline(riilPoints)}
                />

                {/* Active Vertical Guideline */}
                {activePoint && (
                  <line
                    x1={activePoint.x}
                    x2={activePoint.x}
                    y1={padY}
                    y2={chartHeight - padY}
                    stroke="#15803D"
                    strokeOpacity="0.3"
                    strokeDasharray="3 3"
                  />
                )}

                {/* Interactive Points */}
                {riilPoints.map((pt, idx) => {
                  const isActive = idx === hoveredIdx;
                  return (
                    <g
                      key={pt.label}
                      className="cursor-pointer"
                      onMouseEnter={() => setHoveredIdx(idx)}
                      onClick={() => setHoveredIdx(idx)}
                    >
                      <circle cx={pt.x} cy={pt.y} r="14" fill="transparent" />
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={isActive ? 6 : 4}
                        fill={isActive ? "#14532D" : "#FFFFFF"}
                        stroke="#15803D"
                        strokeWidth="2.5"
                      />
                    </g>
                  );
                })}
              </svg>

              {/* Active Tooltip Bar */}
              {activePoint && (
                <div className="mt-2 px-3 py-2 rounded-xl bg-[#DCFCE7]/70 dark:bg-emerald-950/70 border border-[#DCFCE7] dark:border-emerald-800/50 flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-[#14532D] dark:text-emerald-200">
                    Periode {activePoint.label}
                  </span>
                  <span className="text-[#111827] dark:text-emerald-100 tabular-nums">
                    Pengguna Aktif: <strong>{formatAngka(activePoint.riil)}</strong> · Pangan
                    Diselamatkan: <strong>{formatAngka(activePoint.kg)} kg</strong>
                  </span>
                </div>
              )}
            </div>

            {/* X-Axis Summary Labels */}
            <div className="grid grid-cols-6 gap-2 pt-2 border-t border-[#E2E8F0] dark:border-emerald-900/50">
              {series.map((item, idx) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => setHoveredIdx(idx)}
                  className={`text-center rounded-lg py-1 transition-colors cursor-pointer ${
                    idx === hoveredIdx
                      ? "bg-[#DCFCE7] dark:bg-emerald-900/40"
                      : "hover:bg-slate-100 dark:hover:bg-emerald-950/40"
                  }`}
                >
                  <p
                    className={`text-xs sm:text-sm font-bold tabular-nums ${
                      idx === hoveredIdx
                        ? "text-[#14532D] dark:text-emerald-300"
                        : "text-[#111827] dark:text-white"
                    }`}
                  >
                    {(item.riil / 1000).toFixed(1)}k
                  </p>
                  <p className="text-[11px] text-[#64748B] dark:text-emerald-200/70">
                    {item.label}
                  </p>
                </button>
              ))}
            </div>
          </div>
        </Card>

        {/* Right 4 Cols: Aktivitas & Peringatan Terbaru */}
        <Card className="xl:col-span-4 p-6 flex flex-col gap-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-[#111827] dark:text-white">
                Aktivitas & Peringatan
              </h2>
              <p className="text-xs text-[#64748B] dark:text-emerald-200/70 mt-0.5">
                Verifikasi usaha, bahan populer & log AI terbaru
              </p>
            </div>
            <Link
              href="/admin/moderation"
              aria-label="Segarkan aktivitas moderasi"
              className="w-9 h-9 rounded-full bg-[#F8FAFC] dark:bg-[#0B1911] border border-[#E2E8F0] dark:border-emerald-900/60 flex items-center justify-center text-[#14532D] dark:text-emerald-300 hover:bg-[#DCFCE7] transition-colors shrink-0"
            >
              <RefreshCw className="w-4 h-4" />
            </Link>
          </div>

          <div className="space-y-3">
            {/* Waiting Verification */}
            <Link
              href="/admin/users"
              className="block p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1911] border border-[#E2E8F0] dark:border-emerald-900/50 hover:border-[#15803D]/40 transition-colors"
            >
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-full bg-[#FEF6E7] dark:bg-amber-950/70 text-[#B87A00] dark:text-amber-300 flex items-center justify-center shrink-0">
                  <Clock className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-[#111827] dark:text-white truncate">
                      Warung Lestari Sejahtera
                    </p>
                    <span className="text-[11px] text-[#64748B] dark:text-emerald-200/60 shrink-0">
                      12 mnt
                    </span>
                  </div>
                  <p className="text-xs text-[#64748B] dark:text-emerald-200/75 mt-0.5">
                    Mengajukan verifikasi mitra UMKM · NIB & Sertifikat Dinkes
                  </p>
                  <div className="mt-2">
                    <StatusBadge status="menunggu" />
                  </div>
                </div>
              </div>
            </Link>

            {/* Most Processed Ingredient */}
            <Link
              href="/admin/ingredients"
              className="block p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1911] border border-[#E2E8F0] dark:border-emerald-900/50 hover:border-[#15803D]/40 transition-colors"
            >
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-full bg-[#DCFCE7] dark:bg-emerald-950/70 text-[#14532D] dark:text-emerald-300 flex items-center justify-center shrink-0">
                  <ChefHat className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-[#111827] dark:text-white truncate">
                      Bahan Paling Sering Diolah
                    </p>
                    <span className="text-[11px] font-bold text-[#15803D] dark:text-emerald-400 shrink-0">
                      Top #1
                    </span>
                  </div>
                  <p className="text-xs text-[#64748B] dark:text-emerald-200/75 mt-0.5">
                    Pisang Kepok & Nasi Putih Sisa (1.420 kali dianalisis minggu ini)
                  </p>
                </div>
              </div>
            </Link>

            {/* New Recipe Moderation */}
            <Link
              href="/admin/moderation"
              className="block p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1911] border border-[#E2E8F0] dark:border-emerald-900/50 hover:border-[#15803D]/40 transition-colors"
            >
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-full bg-[#FEF6E7] dark:bg-amber-950/70 text-[#B87A00] dark:text-amber-300 flex items-center justify-center shrink-0">
                  <Clock className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-[#111827] dark:text-white truncate">
                      Gulai Kulit Semangka
                    </p>
                    <span className="text-[11px] text-[#64748B] dark:text-emerald-200/60 shrink-0">
                      24 mnt
                    </span>
                  </div>
                  <p className="text-xs text-[#64748B] dark:text-emerald-200/75 mt-0.5">
                    Resep baru diajukan oleh Chef Budi Santoso
                  </p>
                  <div className="mt-2">
                    <StatusBadge status="revisi" labelOverride="Menunggu Kurasi" />
                  </div>
                </div>
              </div>
            </Link>

            {/* AI Activity Log */}
            <Link
              href="/admin/ai-monitoring"
              className="block p-3.5 rounded-xl bg-[#F8FAFC] dark:bg-[#0B1911] border border-[#E2E8F0] dark:border-emerald-900/50 hover:border-[#15803D]/40 transition-colors"
            >
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-full bg-[#EFF6FC] dark:bg-sky-950/70 text-[#2F6BA6] dark:text-sky-300 flex items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-[#111827] dark:text-white truncate">
                      Log Aktivitas AI Food Safety
                    </p>
                    <span className="text-[11px] text-[#64748B] dark:text-emerald-200/60 shrink-0">
                      Live
                    </span>
                  </div>
                  <p className="text-xs text-[#64748B] dark:text-emerald-200/75 mt-0.5">
                    386 analisis hari ini · Guardrail otomatis memblokir 4 bahan berjamur
                  </p>
                </div>
              </div>
            </Link>
          </div>
        </Card>
      </section>

      {/* Bottom Table Section (Surplus Ingredients dari Frame P2) */}
      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#111827] dark:text-white">
              Pantauan Batch Bahan Surplus Terbaru
            </h2>
            <p className="text-xs text-[#64748B] dark:text-emerald-200/70">
              Prioritas pengolahan & verifikasi keamanan pangan dari mitra terdaftar
            </p>
          </div>
          <Button variant="outline" size="sm" href="/admin/ingredients">
            Kelola Database Bahan
          </Button>
        </div>

        <DataTable
          footerText={
            <span>
              Menampilkan <strong>{batches.length}</strong> batch surplus aktif hari ini
            </span>
          }
        >
          <table className="w-full text-left border-collapse min-w-[680px]">
            <thead>
              <tr className="border-b border-[#E2E8F0] dark:border-emerald-900/50 bg-[#F8FAFC] dark:bg-[#0E1F15] text-xs font-semibold text-[#64748B] dark:text-emerald-200/70">
                <th className="py-3.5 px-5">Komoditas & Batch</th>
                <th className="py-3.5 px-4">Sumber Mitra</th>
                <th className="py-3.5 px-4">Wilayah</th>
                <th className="py-3.5 px-4">Urgensi</th>
                <th className="py-3.5 px-5 text-right">Keamanan Pangan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E8F0] dark:divide-emerald-900/40 text-sm">
              {batches.map((b) => (
                <tr
                  key={b.id}
                  className="hover:bg-[#F0FDF4]/50 dark:hover:bg-emerald-950/30 transition-colors"
                >
                  <td className="py-3.5 px-5">
                    <p className="font-semibold text-[#111827] dark:text-white">{b.bahan}</p>
                    <p className="text-xs text-[#64748B] dark:text-emerald-200/70">{b.jumlah}</p>
                  </td>
                  <td className="py-3.5 px-4 text-[#111827] dark:text-emerald-100">{b.sumber}</td>
                  <td className="py-3.5 px-4 text-[#64748B] dark:text-emerald-200/70">{b.kota}</td>
                  <td className="py-3.5 px-4">
                    <StatusBadge status={b.urgensi} />
                  </td>
                  <td className="py-3.5 px-5 text-right">
                    <StatusBadge status={b.keamanan} showIcon />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </DataTable>
      </section>

      {/* Modal Tambah Batch Bahan Cepat */}
      <Modal
        open={batchModalOpen}
        onClose={() => setBatchModalOpen(false)}
        title="Tambah Batch Bahan Surplus"
        subtitle="Catat komoditas surplus baru dari mitra UMKM, petani, atau pasar hub."
        footer={
          <>
            <Button variant="outline" onClick={() => setBatchModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" form="add-batch-form" variant="primary">
              Simpan Batch
            </Button>
          </>
        }
      >
        <form id="add-batch-form" onSubmit={handleAddBatch} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#111827] dark:text-emerald-100 mb-1.5">
              Nama Bahan Surplus *
            </label>
            <input
              type="text"
              required
              value={newBatch.bahan}
              onChange={(e) => setNewBatch({ ...newBatch, bahan: e.target.value })}
              placeholder="Contoh: Tomat Merah Matang"
              className="w-full h-10 px-3.5 rounded-xl border border-[#E2E8F0] dark:border-emerald-900/60 bg-white dark:bg-[#0B1911] text-sm focus:outline-none focus:ring-2 focus:ring-[#15803D]/30"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#111827] dark:text-emerald-100 mb-1.5">
                Kuantitas
              </label>
              <input
                type="text"
                value={newBatch.jumlah}
                onChange={(e) => setNewBatch({ ...newBatch, jumlah: e.target.value })}
                placeholder="Contoh: 25 kg"
                className="w-full h-10 px-3.5 rounded-xl border border-[#E2E8F0] dark:border-emerald-900/60 bg-white dark:bg-[#0B1911] text-sm focus:outline-none focus:ring-2 focus:ring-[#15803D]/30"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#111827] dark:text-emerald-100 mb-1.5">
                Tingkat Urgensi
              </label>
              <select
                value={newBatch.urgensi}
                onChange={(e) =>
                  setNewBatch({
                    ...newBatch,
                    urgensi: e.target.value as "segar" | "segera_olah" | "kritis",
                  })
                }
                className="w-full h-10 px-3.5 rounded-xl border border-[#E2E8F0] dark:border-emerald-900/60 bg-white dark:bg-[#0B1911] text-sm focus:outline-none focus:ring-2 focus:ring-[#15803D]/30"
              >
                <option value="segar">Segar</option>
                <option value="segera_olah">Segera Olah</option>
                <option value="kritis">Kritis</option>
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#111827] dark:text-emerald-100 mb-1.5">
                Sumber Mitra / Pasar *
              </label>
              <input
                type="text"
                required
                value={newBatch.sumber}
                onChange={(e) => setNewBatch({ ...newBatch, sumber: e.target.value })}
                placeholder="Contoh: Poktan Lembang"
                className="w-full h-10 px-3.5 rounded-xl border border-[#E2E8F0] dark:border-emerald-900/60 bg-white dark:bg-[#0B1911] text-sm focus:outline-none focus:ring-2 focus:ring-[#15803D]/30"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#111827] dark:text-emerald-100 mb-1.5">
                Kota / Kabupaten
              </label>
              <input
                type="text"
                value={newBatch.kota}
                onChange={(e) => setNewBatch({ ...newBatch, kota: e.target.value })}
                className="w-full h-10 px-3.5 rounded-xl border border-[#E2E8F0] dark:border-emerald-900/60 bg-white dark:bg-[#0B1911] text-sm focus:outline-none focus:ring-2 focus:ring-[#15803D]/30"
              />
            </div>
          </div>
        </form>
      </Modal>
    </div>
  );
};
