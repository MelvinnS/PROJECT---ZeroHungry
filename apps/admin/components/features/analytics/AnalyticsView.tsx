"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Hourglass,
  PiggyBank,
  Utensils,
  TrendingUp,
  Download,
  ChevronDown,
  Globe,
  MapPin,
  Star,
  RefreshCw,
  CheckCircle2,
  FileSpreadsheet,
  FileJson,
  Printer,
  Calendar,
  ArrowRight,
  X,
} from "lucide-react";
import { FoodImage } from "@/components/ui/FoodImage";
import { Modal } from "@/components/ui/Modal";
import { formatAngka, formatRupiah } from "@/lib/format";
import {
  ANALYTICS_DATASETS,
  TIME_RANGE_OPTIONS,
  buildCustomDataset,
  type CommodityFilterKey,
  type PopularRecipeRankItem,
  type TimeRangeKey,
} from "@/lib/analytics-data";

/** Hook animasi angka halus saat data atau rentang waktu berubah */
function useAnimatedNumber(target: number, duration = 500): number {
  const [display, setDisplay] = useState(target);
  const previousRef = useRef(target);

  useEffect(() => {
    const startVal = previousRef.current;
    if (startVal === target) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) {
      previousRef.current = target;
      const id = requestAnimationFrame(() => setDisplay(target));
      return () => cancelAnimationFrame(id);
    }

    let rafId = 0;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(startVal + (target - startVal) * eased);
      setDisplay(current);

      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        previousRef.current = target;
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [target, duration]);

  return display;
}

/** Menghasilkan SVG smooth cubic bezier path (Catmull-Rom) dari titik koordinat */
function buildSmoothPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[Math.max(0, i - 1)];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[Math.min(points.length - 1, i + 2)];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

export const AnalyticsView: React.FC = () => {
  const [timeRange, setTimeRange] = useState<TimeRangeKey>("30d");
  const [customOpen, setCustomOpen] = useState(false);
  const [customStart, setCustomStart] = useState("2024-10-01");
  const [customEnd, setCustomEnd] = useState("2024-10-30");
  const [appliedCustom, setAppliedCustom] = useState<{ start: string; end: string } | null>(null);

  const [commodityFilter, setCommodityFilter] = useState<CommodityFilterKey>("semua");
  const [barsMounted, setBarsMounted] = useState(false);

  const [exportOpen, setExportOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [activeMonthIdx, setActiveMonthIdx] = useState<number>(9); // Okt (Rekor Tertinggi)
  const [selectedRecipe, setSelectedRecipe] = useState<PopularRecipeRankItem | null>(null);

  const exportRef = useRef<HTMLDivElement>(null);
  const customRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = setTimeout(() => setBarsMounted(true), 80);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (exportRef.current && !exportRef.current.contains(e.target as Node)) {
        setExportOpen(false);
      }
      if (customRef.current && !customRef.current.contains(e.target as Node)) {
        setCustomOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3200);
  };

  const dataset = useMemo(() => {
    if (timeRange === "custom" && appliedCustom) {
      return buildCustomDataset(appliedCustom.start, appliedCustom.end);
    }
    return ANALYTICS_DATASETS[timeRange === "custom" ? "30d" : timeRange];
  }, [timeRange, appliedCustom]);

  const animTotalKg = useAnimatedNumber(dataset.kpi.totalSavedKg);
  const animValuation = useAnimatedNumber(dataset.kpi.valuationRp);
  const animPortions = useAnimatedNumber(dataset.kpi.distributedPortions);

  const filteredCommodities = useMemo(() => {
    if (commodityFilter === "semua") return dataset.commodities;
    return dataset.commodities.filter((c) => c.kategori === commodityFilter);
  }, [dataset.commodities, commodityFilter]);

  // SVG Chart Geometry
  const chartW = 920;
  const chartH = 260;
  const padLeft = 56;
  const padRight = 28;
  const padTop = 30;
  const padBottom = 34;
  const maxY = 6000;

  const plotW = chartW - padLeft - padRight;
  const plotH = chartH - padTop - padBottom;

  const points = useMemo(() => {
    const len = dataset.trendPoints.length;
    return dataset.trendPoints.map((pt, idx) => {
      const x = padLeft + (idx / Math.max(len - 1, 1)) * plotW;
      const yReal = padTop + plotH - (pt.realisasiKg / maxY) * plotH;
      const yTarget = padTop + plotH - (pt.targetKg / maxY) * plotH;
      return { ...pt, idx, x, yReal, yTarget };
    });
  }, [dataset.trendPoints, plotH, plotW]);

  const realisasiPath = useMemo(
    () => buildSmoothPath(points.map((p) => ({ x: p.x, y: p.yReal }))),
    [points]
  );

  const targetPath = useMemo(() => {
    if (points.length === 0) return "";
    return points
      .map((p, i) => `${i === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.yTarget.toFixed(1)}`)
      .join(" ");
  }, [points]);

  const areaPath = useMemo(() => {
    if (points.length === 0 || !realisasiPath) return "";
    const first = points[0];
    const last = points[points.length - 1];
    const bottomY = padTop + plotH;
    return `${realisasiPath} L ${last.x.toFixed(1)} ${bottomY} L ${first.x.toFixed(1)} ${bottomY} Z`;
  }, [points, realisasiPath, plotH]);

  const activePoint = points[Math.min(activeMonthIdx, points.length - 1)] ?? points[0];

  // Export Handlers
  const handleExportCsv = () => {
    const rows: string[][] = [
      ["Laporan & Analitik Dampak SIRKULA", dataset.label],
      [],
      ["RINGKASAN KPI", "Nilai", "Keterangan"],
      ["Total Pangan Terselamatkan (kg)", String(dataset.kpi.totalSavedKg), dataset.kpi.metricTonsLabel],
      ["Total Valuasi Ekonomi (Rp)", String(dataset.kpi.valuationRp), dataset.kpi.valuationSubtitle],
      ["Porsi Pangan Terdistribusi", String(dataset.kpi.distributedPortions), dataset.kpi.beneficiariesLabel],
      ["Emisi CO2e Tercegah (Ton)", String(dataset.kpi.co2PreventedTon), dataset.kpi.sdgNote],
      [],
      ["BAHAN PALING SERING DISELAMATKAN", "Kategori", "Risiko/Tag", "Volume (kg)", "Persentase (%)"],
      ...dataset.commodities.map((c) => [c.nama, c.kategori, c.tag, String(c.kg), `${c.persen}%`]),
      [],
      ["PERINGKAT OLAHAN POPULER", "Resep", "Total Dibuat", "Pangan Terselamatkan (kg)", "Rating"],
      ...dataset.topRecipes.map((r) => [
        `#${r.rank}`,
        r.nama,
        String(r.dibuatCount),
        String(r.kgSaved),
        String(r.rating),
      ]),
      [],
      ["TREN BULANAN 2024", "Realisasi (kg)", "Target SDG 12.3 (kg)", "Pertumbuhan YoY (%)"],
      ...dataset.trendPoints.map((t) => [
        t.bulan,
        String(t.realisasiKg),
        String(t.targetKg),
        `${t.yoyPct}%`,
      ]),
    ];

    const csvContent =
      "\uFEFF" +
      rows
        .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
        .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `laporan-analitik-sirkula-${timeRange}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setExportOpen(false);
    showToast(`File CSV (${dataset.label}) berhasil diunduh.`);
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(dataset, null, 2)], {
      type: "application/json;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `laporan-analitik-sirkula-${timeRange}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setExportOpen(false);
    showToast("Ringkasan JSON berhasil diunduh.");
  };

  const handlePrintPdf = () => {
    setExportOpen(false);
    window.print();
  };

  const handleApplyCustom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customStart || !customEnd) return;
    setAppliedCustom({ start: customStart, end: customEnd });
    setTimeRange("custom");
    setCustomOpen(false);
    showToast(`Rentang kustom ${customStart} s/d ${customEnd} diterapkan.`);
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Toast Feedback */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 rounded-xl bg-[#14532D] px-4 py-3 text-sm font-medium text-white shadow-lg animate-fade-scale-in">
          <CheckCircle2 className="h-4 w-4 text-emerald-300 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Header Section */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between animate-fade-slide-up">
        <div className="max-w-2xl">
          <div className="flex flex-wrap items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Laporan &amp; Analitik</span>
            <span className="text-slate-300 dark:text-slate-600">&rsaquo;</span>
            <span className="font-semibold text-[#15803D] dark:text-emerald-400">
              Ikhtisar Dampak &amp; Tren Penyelamatan Pangan
            </span>
          </div>
          <h1 className="mt-1.5 text-[26px] sm:text-[28px] font-bold tracking-tight text-slate-900 dark:text-white">
            Laporan &amp; Analitik Dampak
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
            Pemantauan komprehensif susut pangan tereduksi, konversi nilai ekonomi sirkular, dan
            metrik keterlibatan komunitas.
          </p>
        </div>

        {/* Filter Pill + Ekspor Data */}
        <div className="flex flex-col items-start lg:items-end gap-2.5 shrink-0">
          <div className="relative" ref={customRef}>
            <div className="flex flex-wrap items-center gap-1 rounded-2xl border border-slate-200/90 dark:border-emerald-900/60 bg-white dark:bg-[#112419] p-1 shadow-xs">
              {TIME_RANGE_OPTIONS.map((opt) => {
                const isActive = timeRange === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => {
                      if (opt.key === "custom") {
                        setCustomOpen((prev) => !prev);
                      } else {
                        setTimeRange(opt.key);
                        setCustomOpen(false);
                      }
                    }}
                    className={`rounded-xl px-3.5 py-2 text-xs font-semibold transition-all duration-200 cursor-pointer ${
                      isActive
                        ? "bg-[#14532D] text-white shadow-xs"
                        : "text-slate-600 dark:text-slate-300 hover:bg-slate-100/80 dark:hover:bg-emerald-950/60 hover:text-slate-900"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>

            {customOpen && (
              <form
                onSubmit={handleApplyCustom}
                className="absolute right-0 top-full mt-2 z-30 w-72 rounded-2xl border border-slate-200 dark:border-emerald-900 bg-white dark:bg-[#112419] p-4 shadow-xl animate-fade-scale-in"
              >
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs font-bold text-slate-800 dark:text-white flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5 text-[#15803D]" />
                    Pilih Rentang Tanggal
                  </span>
                  <button
                    type="button"
                    onClick={() => setCustomOpen(false)}
                    className="text-slate-400 hover:text-slate-600"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <div className="space-y-2.5">
                  <div>
                    <label className="block text-[11px] font-medium text-slate-500 mb-1">
                      Dari Tanggal
                    </label>
                    <input
                      type="date"
                      value={customStart}
                      onChange={(e) => setCustomStart(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 dark:border-emerald-900 bg-slate-50 dark:bg-[#0B1911] px-3 py-1.5 text-xs text-slate-800 dark:text-slate-200 focus:border-[#14532D] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-medium text-slate-500 mb-1">
                      Sampai Tanggal
                    </label>
                    <input
                      type="date"
                      value={customEnd}
                      onChange={(e) => setCustomEnd(e.target.value)}
                      className="w-full rounded-xl border border-slate-200 dark:border-emerald-900 bg-slate-50 dark:bg-[#0B1911] px-3 py-1.5 text-xs text-slate-800 dark:text-slate-200 focus:border-[#14532D] focus:outline-none"
                    />
                  </div>
                  <button
                    type="submit"
                    className="w-full rounded-xl bg-[#14532D] hover:bg-[#15803D] py-2 text-xs font-semibold text-white transition-colors cursor-pointer"
                  >
                    Terapkan Rentang
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* Ekspor Data Dropdown */}
          <div className="relative" ref={exportRef}>
            <button
              type="button"
              onClick={() => setExportOpen((prev) => !prev)}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200/90 dark:border-emerald-900/60 bg-white dark:bg-[#112419] px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 shadow-xs hover:bg-slate-50 dark:hover:bg-emerald-950/60 transition-all duration-200 cursor-pointer"
            >
              <Download className="h-3.5 w-3.5 text-slate-600 dark:text-slate-300" />
              <span>Ekspor Data</span>
              <ChevronDown
                className={`h-3.5 w-3.5 text-slate-400 transition-transform duration-200 ${
                  exportOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {exportOpen && (
              <div className="absolute right-0 top-full mt-2 z-30 w-56 rounded-2xl border border-slate-200 dark:border-emerald-900 bg-white dark:bg-[#112419] p-1.5 shadow-xl animate-fade-scale-in">
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-[#F0FDF4] dark:hover:bg-emerald-950/60 hover:text-[#14532D] transition-colors cursor-pointer"
                >
                  <FileSpreadsheet className="h-4 w-4 text-[#15803D]" />
                  <div>
                    <p className="font-semibold">Unduh Laporan CSV</p>
                    <p className="text-[10px] text-slate-400">Kompatibel Excel &amp; Sheets</p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={handleExportJson}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-[#F0FDF4] dark:hover:bg-emerald-950/60 hover:text-[#14532D] transition-colors cursor-pointer"
                >
                  <FileJson className="h-4 w-4 text-emerald-600" />
                  <div>
                    <p className="font-semibold">Unduh Ringkasan JSON</p>
                    <p className="text-[10px] text-slate-400">Format data terstruktur</p>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={handlePrintPdf}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-[#F0FDF4] dark:hover:bg-emerald-950/60 hover:text-[#14532D] transition-colors cursor-pointer"
                >
                  <Printer className="h-4 w-4 text-slate-500" />
                  <div>
                    <p className="font-semibold">Cetak / Simpan PDF</p>
                    <p className="text-[10px] text-slate-400">Tampilan siap presentasi</p>
                  </div>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 3 KPI Cards Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* KPI 1: Total Pangan Terselamatkan */}
        <div
          style={{ animationDelay: "60ms" }}
          className="rounded-2xl border border-slate-200/80 dark:border-emerald-900/50 bg-white dark:bg-[#112419] p-6 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 flex flex-col justify-between animate-fade-slide-up"
        >
          <div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 leading-snug">
                TOTAL PANGAN
                <br />
                TERSELAMATKAN
              </span>
              <div className="w-11 h-11 rounded-xl bg-[#ECFDF5] dark:bg-emerald-950/80 text-[#15803D] dark:text-emerald-400 flex items-center justify-center shrink-0">
                <Hourglass className="w-5 h-5" />
              </div>
            </div>

            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-[36px] font-extrabold tracking-tight text-slate-900 dark:text-white leading-none">
                {formatAngka(animTotalKg)}
              </span>
              <span className="text-base font-medium text-slate-500 dark:text-slate-400">kg</span>
            </div>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              {dataset.kpi.metricTonsLabel}
            </p>
          </div>

          <div className="mt-6 space-y-3">
            <div className="flex items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] dark:bg-emerald-950/80 px-2.5 py-0.5 font-bold text-[#15803D] dark:text-emerald-400">
                <TrendingUp className="w-3 h-3" />+{dataset.kpi.savedDeltaPct}%
              </span>
              <span className="text-slate-500 dark:text-slate-400">
                {dataset.kpi.savedDeltaText}
              </span>
            </div>

            <div>
              <div className="flex items-center justify-between text-xs mb-1.5">
                <span className="text-slate-500 dark:text-slate-400">
                  {dataset.kpi.targetLabel}
                </span>
                <span className="font-bold text-[#15803D] dark:text-emerald-400">
                  {dataset.kpi.targetPct}%
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-100 dark:bg-emerald-950 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#14532D] dark:bg-emerald-500 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  style={{ width: barsMounted ? `${dataset.kpi.targetPct}%` : "0%" }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* KPI 2: Total Valuasi Ekonomi */}
        <div
          style={{ animationDelay: "120ms" }}
          className="rounded-2xl border border-slate-200/80 dark:border-emerald-900/50 bg-white dark:bg-[#112419] p-6 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 flex flex-col justify-between animate-fade-slide-up"
        >
          <div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                TOTAL VALUASI EKONOMI
              </span>
              <div className="w-11 h-11 rounded-xl bg-[#ECFDF5] dark:bg-emerald-950/80 text-[#15803D] dark:text-emerald-400 flex items-center justify-center shrink-0">
                <PiggyBank className="w-5 h-5" />
              </div>
            </div>

            <div className="mt-2">
              <div className="text-[28px] font-extrabold tracking-tight text-slate-900 dark:text-white leading-tight">
                Rp
              </div>
              <div className="text-[34px] font-extrabold tracking-tight text-slate-900 dark:text-white leading-none">
                {formatAngka(animValuation)}
              </div>
            </div>
            <p className="mt-2 text-xs text-slate-500 dark:text-slate-400">
              {dataset.kpi.valuationSubtitle}
            </p>
          </div>

          <div className="mt-6 space-y-3">
            <div className="flex items-center gap-2 text-xs">
              <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] dark:bg-emerald-950/80 px-2.5 py-0.5 font-bold text-[#15803D] dark:text-emerald-400">
                <TrendingUp className="w-3 h-3" />+{dataset.kpi.valuationDeltaPct}%
              </span>
              <span className="text-slate-500 dark:text-slate-400">
                {dataset.kpi.valuationDeltaText}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 dark:bg-[#0E1F15] px-4 py-2.5 text-xs">
              <span className="text-slate-500 dark:text-slate-400">Rata-rata hemat per mitra</span>
              <span className="font-bold text-slate-900 dark:text-white whitespace-nowrap">
                {formatRupiah(dataset.kpi.avgSavingsPerPartnerRp)}/bln
              </span>
            </div>
          </div>
        </div>

        {/* KPI 3: Porsi Pangan Terdistribusi */}
        <div
          style={{ animationDelay: "180ms" }}
          className="rounded-2xl border border-slate-200/80 dark:border-emerald-900/50 bg-white dark:bg-[#112419] p-6 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 flex flex-col justify-between animate-fade-slide-up"
        >
          <div>
            <div className="flex items-start justify-between gap-3">
              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                PORSI PANGAN TERDISTRIBUSI
              </span>
              <div className="w-11 h-11 rounded-xl bg-[#ECFDF5] dark:bg-emerald-950/80 text-[#15803D] dark:text-emerald-400 flex items-center justify-center shrink-0">
                <Utensils className="w-5 h-5" />
              </div>
            </div>

            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-[36px] font-extrabold tracking-tight text-slate-900 dark:text-white leading-none">
                {formatAngka(animPortions)}
              </span>
              <span className="text-base font-medium text-slate-500 dark:text-slate-400">
                Porsi
              </span>
            </div>
            <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
              {dataset.kpi.beneficiariesLabel}
            </p>
          </div>

          <div className="mt-6 space-y-3">
            <div className="flex items-center justify-between gap-2 text-xs">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#DCFCE7] dark:bg-emerald-950/90 px-3 py-1 font-semibold text-[#14532D] dark:text-emerald-300">
                <Globe className="w-3.5 h-3.5" />
                Emisi Tercegah
              </span>
              <span className="font-extrabold text-slate-900 dark:text-white">
                -{dataset.kpi.co2PreventedTon} Ton CO₂e
              </span>
            </div>

            <div className="flex items-center gap-2.5 rounded-xl bg-slate-50 dark:bg-[#0E1F15] px-4 py-2.5 text-xs text-slate-500 dark:text-slate-400">
              <Globe className="w-4 h-4 text-[#15803D] shrink-0" />
              <span>{dataset.kpi.sdgNote}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Middle 2-Column Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left Card: Bahan Paling Sering Diselamatkan */}
        <div
          style={{ animationDelay: "220ms" }}
          className="lg:col-span-7 rounded-2xl border border-slate-200/80 dark:border-emerald-900/50 bg-white dark:bg-[#112419] p-6 shadow-xs flex flex-col justify-between animate-fade-slide-up"
        >
          <div>
            <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Bahan Paling Sering Diselamatkan
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  Distribusi volume bahan surplus berdasarkan frekuensi pengolahan
                </p>
              </div>

              <div className="inline-flex items-center rounded-xl border border-slate-200 dark:border-emerald-900/60 bg-slate-50/70 dark:bg-[#0E1F15] p-1 shrink-0 self-start">
                {(
                  [
                    { key: "semua", label: "Semua" },
                    { key: "sayuran", label: "Sayuran" },
                    { key: "buah", label: "Buah" },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setCommodityFilter(tab.key)}
                    className={`rounded-lg px-3 py-1 text-xs font-semibold transition-all duration-200 cursor-pointer ${
                      commodityFilter === tab.key
                        ? "bg-[#14532D] text-white shadow-xs"
                        : "text-slate-600 dark:text-slate-300 hover:text-slate-900"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Commodity Progress Bars */}
            <div className="mt-6 space-y-4">
              {filteredCommodities.map((item) => (
                <div
                  key={item.id}
                  className="group rounded-xl p-1.5 -mx-1.5 transition-colors duration-200 hover:bg-slate-50/80 dark:hover:bg-emerald-950/30"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-sm font-bold text-slate-800 dark:text-slate-100">
                        {item.nama}
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                          item.tagVariant === "high"
                            ? "bg-[#ECFDF5] text-[#15803D] dark:bg-emerald-950 dark:text-emerald-300"
                            : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                        }`}
                      >
                        {item.tag}
                      </span>
                    </div>
                    <div className="text-xs">
                      <span className="font-bold text-slate-900 dark:text-white">
                        {formatAngka(item.kg)} kg
                      </span>{" "}
                      <span className="text-slate-400">({item.persen}%)</span>
                    </div>
                  </div>
                  <div className="h-2.5 w-full rounded-full bg-slate-100 dark:bg-emerald-950/80 overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:brightness-110"
                      style={{
                        width: barsMounted ? `${item.persen}%` : "0%",
                        backgroundColor: item.barColor,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Insight Callout */}
          <div className="mt-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl bg-slate-50 dark:bg-[#0E1F15] px-4 py-3 text-xs">
            <div className="flex items-start sm:items-center gap-2.5 text-slate-600 dark:text-slate-300">
              <MapPin className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5 sm:mt-0" />
              <span>{dataset.insightText}</span>
            </div>
            <Link
              href="/admin/ingredients"
              className="inline-flex items-center gap-1 font-bold text-[#15803D] dark:text-emerald-400 hover:underline whitespace-nowrap shrink-0"
            >
              Detail Bahan
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
        </div>

        {/* Right Card: Peringkat Olahan Populer */}
        <div
          style={{ animationDelay: "280ms" }}
          className="lg:col-span-5 rounded-2xl border border-slate-200/80 dark:border-emerald-900/50 bg-white dark:bg-[#112419] p-6 shadow-xs flex flex-col animate-fade-slide-up"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Peringkat Olahan Populer
              </h2>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Kreasi resep dengan replikasi tertinggi
              </p>
            </div>
            <span className="rounded-full bg-[#ECFDF5] dark:bg-emerald-950/90 px-3 py-1 text-xs font-bold text-[#15803D] dark:text-emerald-300 shrink-0">
              Top 5 Resep
            </span>
          </div>

          <div className="mt-5 divide-y divide-slate-100 dark:divide-emerald-950/60">
            {dataset.topRecipes.map((recipe) => (
              <button
                key={recipe.id}
                type="button"
                onClick={() => setSelectedRecipe(recipe)}
                className="group flex w-full items-center justify-between gap-3 py-3.5 text-left transition-all duration-200 hover:bg-slate-50/80 dark:hover:bg-emerald-950/30 rounded-xl px-2 -mx-2 cursor-pointer"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#14532D] text-xs font-bold text-white shadow-xs transition-transform duration-200 group-hover:scale-105">
                    {recipe.rank}
                  </span>
                  <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-full border border-slate-200 dark:border-emerald-900">
                    <FoodImage src={recipe.gambar} alt={recipe.nama} sizes="44px" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900 dark:text-white group-hover:text-[#14532D] dark:group-hover:text-emerald-300 transition-colors">
                      {recipe.nama}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-semibold text-[#15803D] dark:text-emerald-400">
                        {formatAngka(recipe.dibuatCount)}x dibuat
                      </span>{" "}
                      &bull; {formatAngka(recipe.kgSaved)} kg
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-1 text-xs font-bold text-slate-800 dark:text-slate-200 shrink-0">
                  <Star className="w-3.5 h-3.5 fill-[#15803D] text-[#15803D]" />
                  <span>{recipe.rating.toFixed(1)}</span>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Bottom Full-Width Card: Tren Penyelamatan Pangan Bulanan */}
      <div
        style={{ animationDelay: "340ms" }}
        className="rounded-2xl border border-slate-200/80 dark:border-emerald-900/50 bg-white dark:bg-[#112419] p-6 shadow-xs animate-fade-slide-up"
      >
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                {dataset.trendTitle}
              </h2>
              <span className="rounded-full bg-[#ECFDF5] dark:bg-emerald-950/90 px-3 py-0.5 text-xs font-semibold text-[#15803D] dark:text-emerald-300">
                Realisasi vs Target
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 max-w-2xl">
              Perbandingan target bulanan (garis hijau muda putus-putus) vs realisasi penyelamatan
              riil (kurva hijau Food Rescue).
            </p>
          </div>

          <div className="inline-flex items-center gap-5 rounded-2xl border border-slate-100 dark:border-emerald-900/60 bg-slate-50/80 dark:bg-[#0E1F15] px-5 py-3 shrink-0 self-start">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                RATA-RATA BULANAN
              </p>
              <p className="mt-0.5 text-sm font-extrabold text-slate-900 dark:text-white">
                {formatAngka(dataset.monthlyAverageKg)} kg/bln
              </p>
            </div>
            <div className="h-8 w-px bg-slate-200 dark:bg-emerald-900" />
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                BULAN TERTINGGI
              </p>
              <p className="mt-0.5 text-sm font-extrabold text-[#15803D] dark:text-emerald-400">
                {dataset.peakMonthLabel}
              </p>
            </div>
          </div>
        </div>

        {/* Interactive Smooth SVG Chart */}
        <div className="mt-6 relative overflow-x-auto">
          <div className="min-w-[680px] relative">
            {/* Floating Active Tooltip */}
            {activePoint && (
              <div
                className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full rounded-xl bg-[#14532D] px-3.5 py-2 text-center text-white shadow-lg transition-all duration-300 ease-out"
                style={{
                  left: `${(activePoint.x / chartW) * 100}%`,
                  top: `${Math.max(16, ((activePoint.yReal - 14) / chartH) * 100)}%`,
                }}
              >
                <p className="text-[10px] font-medium text-emerald-100 whitespace-nowrap">
                  {activePoint.fullLabel}
                </p>
                <p className="text-xs font-extrabold whitespace-nowrap">
                  {formatAngka(activePoint.realisasiKg)} kg &bull; +{activePoint.yoyPct}% YoY
                </p>
              </div>
            )}

            <svg
              viewBox={`0 0 ${chartW} ${chartH}`}
              className="w-full h-auto overflow-visible select-none"
              role="img"
              aria-label="Grafik Tren Penyelamatan Pangan Bulanan 2024"
            >
              <defs>
                <linearGradient id="rescueAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#14532D" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#14532D" stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {/* Y-Axis Gridlines */}
              {[0, 2000, 4000, 6000].map((val) => {
                const y = padTop + plotH - (val / maxY) * plotH;
                return (
                  <g key={val}>
                    <line
                      x1={padLeft}
                      y1={y}
                      x2={chartW - padRight}
                      y2={y}
                      stroke={val === 0 ? "#E2E8F0" : "#F1F5F9"}
                      strokeWidth="1"
                    />
                    <text
                      x={padLeft - 10}
                      y={y + 4}
                      textAnchor="end"
                      className="fill-slate-400 text-[10px] font-medium"
                    >
                      {formatAngka(val)} kg
                    </text>
                  </g>
                );
              })}

              {/* Area Fill */}
              <path d={areaPath} fill="url(#rescueAreaGrad)" />

              {/* Target Dashed Line */}
              <path
                d={targetPath}
                fill="none"
                stroke="#4ADE80"
                strokeWidth="2"
                strokeDasharray="5 5"
              />

              {/* Realisasi Smooth Curve */}
              <path
                key={timeRange}
                d={realisasiPath}
                fill="none"
                stroke="#14532D"
                strokeWidth="2.8"
                strokeLinecap="round"
                className="animate-draw-line"
              />

              {/* Active Vertical Dotted Line */}
              {activePoint && (
                <line
                  x1={activePoint.x}
                  y1={activePoint.yReal}
                  x2={activePoint.x}
                  y2={padTop + plotH}
                  stroke="#15803D"
                  strokeWidth="1.5"
                  strokeDasharray="3 3"
                  className="transition-all duration-300"
                />
              )}

              {/* Interactive Month Dots & X-Axis Labels */}
              {points.map((pt) => {
                const isActive = pt.idx === activeMonthIdx;
                return (
                  <g
                    key={pt.bulan}
                    className="cursor-pointer"
                    onMouseEnter={() => setActiveMonthIdx(pt.idx)}
                    onClick={() => setActiveMonthIdx(pt.idx)}
                  >
                    {/* Invisible wider hit target */}
                    <rect
                      x={pt.x - 24}
                      y={padTop}
                      width="48"
                      height={plotH + 28}
                      fill="transparent"
                    />

                    {isActive && (
                      <circle
                        cx={pt.x}
                        cy={pt.yReal}
                        r="11"
                        fill="#14532D"
                        fillOpacity="0.14"
                      />
                    )}
                    <circle
                      cx={pt.x}
                      cy={pt.yReal}
                      r={isActive ? 5.5 : 3.5}
                      fill={isActive ? "#14532D" : "#FFFFFF"}
                      stroke="#14532D"
                      strokeWidth={isActive ? 2.5 : 2}
                      className="transition-all duration-200"
                    />

                    <text
                      x={pt.x}
                      y={chartH - 8}
                      textAnchor="middle"
                      className={`text-[11px] transition-colors duration-200 ${
                        isActive
                          ? "fill-[#14532D] font-bold"
                          : "fill-slate-400 font-medium"
                      }`}
                    >
                      {pt.bulan}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>
        </div>

        {/* Chart Legend & Footer */}
        <div className="mt-4 pt-4 border-t border-slate-100 dark:border-emerald-950/60 space-y-2.5">
          <div className="flex flex-wrap items-center gap-6 text-xs font-semibold text-slate-700 dark:text-slate-300">
            <div className="flex items-center gap-2">
              <span className="inline-block h-1 w-4 rounded-full bg-[#14532D]" />
              <span>Realisasi Pangan Terselamatkan (kg)</span>
            </div>
            <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400 font-medium">
              <span className="inline-block w-4 border-t-2 border-dashed border-[#4ADE80]" />
              <span>Target SDG 12.3 Bulanan</span>
            </div>
          </div>

          <div className="flex items-center gap-1.5 text-[11px] text-slate-400">
            <RefreshCw className="w-3 h-3 text-[#15803D]" />
            <span>Diperbarui otomatis secara real-time dari log timbangan mitra</span>
          </div>
        </div>
      </div>

      {/* Quick Recipe Detail Modal */}
      <Modal
        open={Boolean(selectedRecipe)}
        onClose={() => setSelectedRecipe(null)}
        title={selectedRecipe ? `Peringkat #${selectedRecipe.rank} — ${selectedRecipe.nama}` : ""}
      >
        {selectedRecipe && (
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl border border-slate-200">
                <FoodImage src={selectedRecipe.gambar} alt={selectedRecipe.nama} sizes="80px" />
              </div>
              <div>
                <span className="inline-block rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-semibold text-[#15803D]">
                  {selectedRecipe.kategori}
                </span>
                <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300">
                  Direplikasi sebanyak{" "}
                  <strong className="text-slate-900 dark:text-white">
                    {formatAngka(selectedRecipe.dibuatCount)} kali
                  </strong>{" "}
                  dengan total pangan terselamatkan{" "}
                  <strong className="text-[#15803D]">
                    {formatAngka(selectedRecipe.kgSaved)} kg
                  </strong>
                  .
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-emerald-950">
              <button
                type="button"
                onClick={() => setSelectedRecipe(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Tutup
              </button>
              <Link
                href="/admin/recipes"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#14532D] hover:bg-[#15803D] px-4 py-2 text-xs font-semibold text-white transition-colors"
              >
                Buka Katalog Resep
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
