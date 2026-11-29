"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Flag,
  FlaskConical,
  Gauge,
  Minus,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldAlert,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { formatAngka } from "@/lib/format";
import {
  API_USAGE_SERIES,
  DEFAULT_AI_MONITORING_STATE,
  type AiMonitoringState,
  type ChartPeriodKey,
  type CommunityAiReport,
  type FallbackPolicyKey,
  type FoodSafetyGuardrail,
  type GuardrailSeverity,
  type ReportStatusKey,
} from "@/lib/ai-monitoring-data";

const STORAGE_KEY = "sirkula-admin-ai-monitoring-v1";

interface SandboxResultState {
  amanDiolah: boolean;
  keputusan: "DITOLAK_GUARDRAIL" | "AMAN_TERKENDALI" | "PERLU_STERILISASI";
  triggeredGuardrails: FoodSafetyGuardrail[];
  ringkasanOutput: string;
  rekomendasiOlahan: string[];
  estimasiLatensiDtk: number;
  estimasiBiayaRp: number;
}

/** Hook animasi angka halus saat KPI berubah */
function useAnimatedNumber(target: number, duration = 480): number {
  const [display, setDisplay] = useState(target);
  const prevRef = useRef(target);

  useEffect(() => {
    const startVal = prevRef.current;
    if (startVal === target) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced) {
      prevRef.current = target;
      const id = requestAnimationFrame(() => setDisplay(target));
      return () => cancelAnimationFrame(id);
    }

    let rafId = 0;
    const startTime = performance.now();

    const step = (now: number) => {
      const progress = Math.min(1, (now - startTime) / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(startVal + (target - startVal) * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        prevRef.current = target;
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [target, duration]);

  return display;
}

/** Menghasilkan smooth Catmull-Rom bezier SVG path */
function buildSmoothPath(pts: { x: number; y: number }[]): string {
  if (pts.length === 0) return "";
  if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`;

  let d = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const p0 = pts[Math.max(0, i - 1)];
    const p1 = pts[i];
    const p2 = pts[i + 1];
    const p3 = pts[Math.min(pts.length - 1, i + 2)];

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    d += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`;
  }
  return d;
}

export const AiMonitoringView: React.FC = () => {
  const [state, setState] = useState<AiMonitoringState>(DEFAULT_AI_MONITORING_STATE);
  const [chartPeriod, setChartPeriod] = useState<ChartPeriodKey>("harian");
  const [activeChartIdx, setActiveChartIdx] = useState<number>(4); // 16:00 Puncak
  const [barsReady, setBarsReady] = useState(false);

  // Table search & pagination
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 4;

  // Interactive Saving & Feedback
  const [savingConfig, setSavingConfig] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Modals
  const [sandboxOpen, setSandboxOpen] = useState(false);
  const [sandboxBahan, setSandboxBahan] = useState("Daging ayam berlendir");
  const [sandboxKondisi, setSandboxKondisi] = useState("Bau agak masam setelah disimpan 2 hari");
  const [sandboxLoading, setSandboxLoading] = useState(false);
  const [sandboxResult, setSandboxResult] = useState<SandboxResultState | null>(null);

  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [draftBudgetCapJt, setDraftBudgetCapJt] = useState(5.0);
  const [draftDailyCapacity, setDraftDailyCapacity] = useState(25000);

  const [activeReportModal, setActiveReportModal] = useState<{
    report: CommunityAiReport;
    mode: "tinjau" | "perbaiki" | "detail";
  } | null>(null);
  const [draftCatatanKurasi, setDraftCatatanKurasi] = useState("");

  const [guardrailModalOpen, setGuardrailModalOpen] = useState(false);
  const [draftGuardrails, setDraftGuardrails] = useState<FoodSafetyGuardrail[]>([]);

  const showToast = useCallback((msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3200);
  }, []);

  // Load initial state from API + localStorage sync
  useEffect(() => {
    const timer = setTimeout(() => setBarsReady(true), 90);
    let mounted = true;

    async function hydrate() {
      try {
        const res = await fetch("/api/ai-monitoring", { cache: "no-store" });
        if (res.ok) {
          const json = (await res.json()) as { data?: AiMonitoringState };
          if (mounted && json.data) {
            // Merge with localStorage if user saved custom edits previously
            const cachedRaw = window.localStorage.getItem(STORAGE_KEY);
            if (cachedRaw) {
              try {
                const parsed = JSON.parse(cachedRaw) as AiMonitoringState;
                setState(parsed);
                return;
              } catch {
                // fallback to API state
              }
            }
            setState(json.data);
          }
        }
      } catch {
        // fallback ke default state
      }
    }

    hydrate();
    return () => {
      mounted = false;
      clearTimeout(timer);
    };
  }, []);

  const persistLocal = useCallback((next: AiMonitoringState) => {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      // ignore storage quota error
    }
  }, []);

  const postAction = useCallback(
    async (payload: Record<string, unknown>): Promise<AiMonitoringState | null> => {
      try {
        const res = await fetch("/api/ai-monitoring", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) return null;
        const json = (await res.json()) as { data?: AiMonitoringState };
        if (json.data) {
          persistLocal(json.data);
          return json.data;
        }
      } catch {
        return null;
      }
      return null;
    },
    [persistLocal]
  );

  // Derived KPI metrics
  const budgetPct = Math.round(
    Math.min(100, (state.config.budgetUsedJt / Math.max(0.5, state.config.budgetCapJt)) * 100)
  );
  const quotaPct = Number(
    Math.min(100, (state.config.usedToday / Math.max(1, state.config.dailyCapacity)) * 100).toFixed(1)
  );
  const fixedCount = state.reports.filter((r) => r.status === "diperbaiki").length;
  const openReportCount = Math.max(0, state.reports.length - Math.max(0, fixedCount - 2));
  const activeGuardrailsCount = state.guardrails.filter((g) => g.aktif).length;

  const animRequests = useAnimatedNumber(state.requestsToday);
  const animOpenReports = useAnimatedNumber(openReportCount);

  // Chart calculations
  const series = API_USAGE_SERIES[chartPeriod];
  const chartW = 640;
  const chartH = 215;
  const padLeft = 36;
  const padRight = 22;
  const padTop = 26;
  const padBottom = 30;
  const plotW = chartW - padLeft - padRight;
  const plotH = chartH - padTop - padBottom;

  const chartPoints = useMemo(() => {
    const len = series.points.length;
    return series.points.map((pt, idx) => {
      const x = padLeft + (idx / Math.max(len - 1, 1)) * plotW;
      const yReq = padTop + plotH - (pt.requests / series.maxRequests) * plotH;
      // Normalize cost curve proportionally to visual scale (100rb - 500rb -> 0 - maxRequests)
      const normalizedCost = pt.costRpThousands * 8.2;
      const yCost = padTop + plotH - (normalizedCost / series.maxRequests) * plotH;
      return { ...pt, idx, x, yReq, yCost };
    });
  }, [series, plotW, plotH]);

  const reqPath = useMemo(
    () => buildSmoothPath(chartPoints.map((p) => ({ x: p.x, y: p.yReq }))),
    [chartPoints]
  );

  const costPath = useMemo(
    () => buildSmoothPath(chartPoints.map((p) => ({ x: p.x, y: p.yCost }))),
    [chartPoints]
  );

  const areaPath = useMemo(() => {
    if (chartPoints.length === 0 || !reqPath) return "";
    const first = chartPoints[0];
    const last = chartPoints[chartPoints.length - 1];
    const bottomY = padTop + plotH;
    return `${reqPath} L ${last.x.toFixed(1)} ${bottomY} L ${first.x.toFixed(1)} ${bottomY} Z`;
  }, [chartPoints, reqPath, plotH]);

  const activePoint =
    chartPoints[Math.min(activeChartIdx, chartPoints.length - 1)] ?? chartPoints[0];

  // Filtered & paginated reports
  const filteredReports = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return state.reports;
    return state.reports.filter(
      (r) =>
        r.bahan.toLowerCase().includes(q) ||
        r.pelapor.toLowerCase().includes(q) ||
        r.outputAiFull.toLowerCase().includes(q)
    );
  }, [state.reports, searchQuery]);

  const totalPages = Math.max(1, Math.ceil(filteredReports.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedReports = filteredReports.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  // Handlers
  const handleSaveConfig = async () => {
    setSavingConfig(true);
    const updated = await postAction({
      action: "update_config",
      config: state.config,
    });
    if (updated) setState((prev) => ({ ...prev, config: updated.config }));
    else persistLocal(state);
    setSavingConfig(false);
    showToast("Konfigurasi batas penggunaan AI berhasil disimpan ke server.");
  };

  const handleSaveBudgetModal = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextConfig = {
      ...state.config,
      budgetCapJt: draftBudgetCapJt,
      dailyCapacity: draftDailyCapacity,
    };
    const nextState = { ...state, config: nextConfig };
    setState(nextState);
    persistLocal(nextState);
    await postAction({ action: "update_config", config: nextConfig });
    setBudgetModalOpen(false);
    showToast(`Pagu anggaran diperbarui menjadi Rp ${draftBudgetCapJt.toFixed(1).replace(".", ",")} jt.`);
  };

  const handleUpdateReportStatus = async (
    report: CommunityAiReport,
    nextStatus: ReportStatusKey,
    catatan?: string
  ) => {
    const nextReports = state.reports.map((item) =>
      item.id === report.id
        ? {
            ...item,
            status: nextStatus,
            catatanKurasi: catatan?.trim() || item.catatanKurasi,
          }
        : item
    );
    const nextState = { ...state, reports: nextReports };
    setState(nextState);
    persistLocal(nextState);

    await postAction({
      action: "update_report",
      reportId: report.id,
      status: nextStatus,
      catatanKurasi: catatan,
    });

    setActiveReportModal(null);
    showToast(
      nextStatus === "diperbaiki"
        ? `Laporan "${report.bahan}" ditandai Diperbaiki & guardrail disinkronkan.`
        : `Status "${report.bahan}" diperbarui menjadi Ditinjau.`
    );
  };

  const handleSaveGuardrails = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalized = draftGuardrails.map((g, i) => ({ ...g, nomor: i + 1 }));
    const nextState: AiMonitoringState = {
      ...state,
      guardrails: normalized,
      lastSyncedLabel: "Baru disinkronkan oleh Siti R.",
    };
    setState(nextState);
    persistLocal(nextState);

    await postAction({
      action: "update_guardrails",
      guardrails: normalized,
    });

    setGuardrailModalOpen(false);
    showToast("Aturan guardrail BPOM & WHO berhasil disinkronkan ke parser AI.");
  };

  const handleRunSandbox = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sandboxBahan.trim()) return;
    setSandboxLoading(true);
    try {
      const res = await fetch("/api/ai-monitoring", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "sandbox_test",
          bahan: sandboxBahan,
          kondisi: sandboxKondisi,
        }),
      });
      if (res.ok) {
        const json = (await res.json()) as {
          result: SandboxResultState;
          data?: AiMonitoringState;
        };
        setSandboxResult(json.result);
        if (json.data) {
          // Keep user's local guardrails/reports synced
          setState((prev) => ({
            ...prev,
            requestsToday: json.data!.requestsToday,
            config: {
              ...prev.config,
              usedToday: json.data!.config.usedToday,
            },
          }));
        }
      }
    } finally {
      setSandboxLoading(false);
    }
  };

  const handleDownloadAuditLog = () => {
    const rows: string[][] = [
      ["LOG AUDIT MONITORING & KEAMANAN AI - SIRKULA", new Date().toISOString()],
      [],
      ["METRIK", "NILAI", "KETERANGAN"],
      ["Permintaan Hari Ini", String(state.requestsToday), `+${state.requestsDeltaPct}%`],
      [
        "Biaya Bulan Ini (Jt Rp)",
        String(state.config.budgetUsedJt),
        `${budgetPct}% dari pagu Rp ${state.config.budgetCapJt} jt`,
      ],
      ["Rata-rata Respons (detik)", String(state.avgResponseSec), `p95: ${state.p95LatencySec} dtk`],
      ["Laporan Terbuka", String(openReportCount), "0,2% dari total prediksi"],
      ["Limit IP Publik", String(state.config.dailyLimitPerIp), state.config.fallbackPolicy],
      [],
      ["LAPORAN KOMUNITAS", "OUTPUT AI", "PELAPOR", "WAKTU", "STATUS"],
      ...state.reports.map((r) => [r.bahan, r.outputAiFull, r.pelapor, r.waktu, r.status]),
      [],
      ["GUARDRAIL KEAMANAN PANGAN", "LEVEL", "AKTIF", "ATURAN"],
      ...state.guardrails.map((g) => [
        `${g.nomor}. ${g.judul}`,
        g.level.toUpperCase(),
        g.aktif ? "AKTIF" : "NONAKTIF",
        g.deskripsi,
      ]),
    ];

    const csv =
      "\uFEFF" +
      rows.map((row) => row.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `audit-monitoring-ai-sirkula-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast("Log audit CSV berhasil diunduh.");
  };

  const renderStatusPill = (status: ReportStatusKey) => {
    if (status === "baru") {
      return (
        <span className="inline-flex items-center rounded-full bg-rose-50 dark:bg-rose-950/60 px-2.5 py-0.5 text-[11px] font-semibold text-rose-600 dark:text-rose-300">
          Baru
        </span>
      );
    }
    if (status === "ditinjau") {
      return (
        <span className="inline-flex items-center rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-0.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
          Ditinjau
        </span>
      );
    }
    return (
      <span className="inline-flex items-center rounded-full bg-[#DCFCE7] dark:bg-emerald-950/80 px-2.5 py-0.5 text-[11px] font-semibold text-[#15803D] dark:text-emerald-300">
        Diperbaiki
      </span>
    );
  };

  const renderSeverityMeta = (level: GuardrailSeverity) => {
    if (level === "kritis") {
      return { dot: "bg-rose-500", label: "Kritis", text: "text-slate-500 dark:text-slate-400" };
    }
    if (level === "tinggi") {
      return { dot: "bg-amber-500", label: "Tinggi", text: "text-slate-500 dark:text-slate-400" };
    }
    return { dot: "bg-orange-400", label: "Moderat", text: "text-slate-500 dark:text-slate-400" };
  };

  return (
    <div className="space-y-5 pb-8">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 rounded-xl bg-[#14532D] px-4 py-3 text-sm font-medium text-white shadow-lg animate-fade-scale-in">
          <CheckCircle2 className="h-4 w-4 text-emerald-300 shrink-0" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between animate-fade-slide-up">
        <div className="max-w-2xl">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 dark:text-slate-400">
            <span>Sistem</span>
            <span className="text-slate-300 dark:text-slate-600">&rsaquo;</span>
            <span className="font-semibold text-[#15803D] dark:text-emerald-400">
              Monitoring AI
            </span>
          </div>
          <h1 className="mt-1.5 text-[26px] sm:text-[28px] font-bold tracking-tight text-slate-900 dark:text-white">
            Monitoring &amp; Keamanan AI
          </h1>
          <p className="mt-1 text-sm leading-relaxed text-slate-500 dark:text-slate-400">
            Pantau utilisasi model visi &amp; inferensi resep sisa pangan, optimasi biaya API,
            serta kelola guardrail keamanan pangan.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleDownloadAuditLog}
            className="inline-flex items-center gap-2 rounded-full border border-slate-200 dark:border-emerald-900/60 bg-white dark:bg-[#112419] px-4 py-2.5 text-xs font-semibold text-slate-700 dark:text-slate-200 shadow-xs hover:bg-slate-50 dark:hover:bg-emerald-950/60 transition-all duration-200 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300" />
            <span>Unduh Log Audit</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setSandboxResult(null);
              setSandboxOpen(true);
            }}
            className="inline-flex items-center gap-2 rounded-full bg-[#14532D] hover:bg-[#15803D] px-5 py-2.5 text-xs font-semibold text-white shadow-xs transition-all duration-200 hover:shadow-md cursor-pointer"
          >
            <FlaskConical className="w-3.5 h-3.5" />
            <span>Uji Coba Prompt Sandbox</span>
          </button>
        </div>
      </div>

      {/* Amber Quota Warning Banner */}
      <div
        style={{ animationDelay: "40ms" }}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-2xl border border-[#FDE68A] dark:border-amber-800/60 bg-[#FFFBEB] dark:bg-amber-950/30 px-5 py-4 animate-fade-slide-up"
      >
        <div className="flex items-start gap-3.5">
          <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-amber-100 dark:bg-amber-900/60 text-amber-700 dark:text-amber-300">
            <AlertTriangle className="h-4 w-4" />
          </div>
          <div>
            <p className="text-xs sm:text-[13px] font-bold text-amber-900 dark:text-amber-200">
              Peringatan Kuota: Pengeluaran AI bulan ini mencapai {budgetPct}% dari pagu anggaran
            </p>
            <p className="mt-0.5 text-xs text-amber-800/85 dark:text-amber-300/80 leading-relaxed">
              Tercatat pengeluaran Rp {state.config.budgetUsedJt.toFixed(1).replace(".", ",")} jt
              dari pagu Rp {state.config.budgetCapJt.toFixed(1).replace(".", ",")} jt. Batas
              penggunaan dinamis publik otomatis diaktifkan untuk menjaga stabilitas sisa bulan.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setDraftBudgetCapJt(state.config.budgetCapJt);
            setDraftDailyCapacity(state.config.dailyCapacity);
            setBudgetModalOpen(true);
          }}
          className="inline-flex items-center gap-1 text-xs font-bold text-amber-900 dark:text-amber-200 underline underline-offset-4 hover:text-amber-700 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>Kelola Limit Anggaran</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {/* KPI 1 */}
        <div
          style={{ animationDelay: "80ms" }}
          className="rounded-2xl border border-slate-200/80 dark:border-emerald-900/50 bg-white dark:bg-[#112419] p-5 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 animate-fade-slide-up"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Permintaan Hari Ini
            </span>
            <div className="w-8 h-8 rounded-lg bg-[#ECFDF5] dark:bg-emerald-950/80 text-[#15803D] dark:text-emerald-400 flex items-center justify-center">
              <Activity className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-center gap-2.5">
            <span className="text-[28px] font-extrabold tracking-tight text-slate-900 dark:text-white leading-none">
              {formatAngka(animRequests)}
            </span>
            <span className="inline-flex items-center gap-0.5 rounded-full bg-[#DCFCE7] dark:bg-emerald-950 px-2 py-0.5 text-[11px] font-bold text-[#15803D] dark:text-emerald-300">
              <TrendingUp className="w-3 h-3" />+{state.requestsDeltaPct}%
            </span>
          </div>
          <p className="mt-2.5 text-xs text-slate-400">Inferensi resep &amp; deteksi bahan</p>
        </div>

        {/* KPI 2 */}
        <div
          style={{ animationDelay: "120ms" }}
          className="rounded-2xl border border-slate-200/80 dark:border-emerald-900/50 bg-white dark:bg-[#112419] p-5 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 animate-fade-slide-up"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Biaya Bulan Ini
            </span>
            <div className="w-8 h-8 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 flex items-center justify-center">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-center gap-2.5">
            <span className="text-[26px] font-extrabold tracking-tight text-slate-900 dark:text-white leading-none">
              Rp {state.config.budgetUsedJt.toFixed(1).replace(".", ",")} jt
            </span>
            <span className="inline-flex items-center rounded-full bg-amber-100 dark:bg-amber-900/60 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 dark:text-amber-200">
              {budgetPct}% Pagu
            </span>
          </div>
          <p className="mt-2.5 text-xs text-slate-400">
            Estimasi akhir bulan: Rp {state.estimatedEndOfMonthJt.toFixed(1).replace(".", ",")} jt
          </p>
        </div>

        {/* KPI 3 */}
        <div
          style={{ animationDelay: "160ms" }}
          className="rounded-2xl border border-slate-200/80 dark:border-emerald-900/50 bg-white dark:bg-[#112419] p-5 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 animate-fade-slide-up"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Rata-rata Respons
            </span>
            <div className="w-8 h-8 rounded-lg bg-[#ECFDF5] dark:bg-emerald-950/80 text-[#15803D] dark:text-emerald-400 flex items-center justify-center">
              <Gauge className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-center gap-2.5">
            <span className="text-[28px] font-extrabold tracking-tight text-slate-900 dark:text-white leading-none">
              {state.avgResponseSec.toFixed(1).replace(".", ",")} dtk
            </span>
            <span className="inline-flex items-center gap-0.5 rounded-full bg-[#DCFCE7] dark:bg-emerald-950 px-2 py-0.5 text-[11px] font-bold text-[#15803D] dark:text-emerald-300">
              <TrendingDown className="w-3 h-3" />
              {state.avgResponseDeltaSec.toFixed(1).replace(".", ",")} dtk
            </span>
          </div>
          <p className="mt-2.5 text-xs text-slate-400">
            Latensi p95 terjaga di {state.p95LatencySec.toFixed(1).replace(".", ",")} dtk
          </p>
        </div>

        {/* KPI 4 */}
        <div
          style={{ animationDelay: "200ms" }}
          className="rounded-2xl border border-slate-200/80 dark:border-emerald-900/50 bg-white dark:bg-[#112419] p-5 shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 animate-fade-slide-up"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Hasil Dilaporkan Keliru
            </span>
            <div className="w-8 h-8 rounded-lg bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-300 flex items-center justify-center">
              <Flag className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3 flex items-center gap-2.5">
            <span className="text-[28px] font-extrabold tracking-tight text-slate-900 dark:text-white leading-none">
              {animOpenReports}
            </span>
            <span className="inline-flex items-center rounded-full bg-rose-50 dark:bg-rose-950/70 px-2.5 py-0.5 text-[11px] font-bold text-rose-600 dark:text-rose-300">
              {openReportCount > 0 ? "Perlu Ditinjau" : "Semua Selesai"}
            </span>
          </div>
          <p className="mt-2.5 text-xs text-slate-400">0,2% dari total prediksi bulan ini</p>
        </div>
      </div>

      {/* Middle 2-Column Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Penggunaan API & Biaya Inferensi */}
        <div
          style={{ animationDelay: "240ms" }}
          className="lg:col-span-8 rounded-2xl border border-slate-200/80 dark:border-emerald-900/50 bg-white dark:bg-[#112419] p-6 shadow-xs flex flex-col justify-between animate-fade-slide-up"
        >
          <div>
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                  Penggunaan API &amp; Biaya Inferensi
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  {series.subtitle}
                </p>
              </div>

              <div className="inline-flex items-center rounded-xl border border-slate-200 dark:border-emerald-900/60 bg-slate-50/70 dark:bg-[#0E1F15] p-1 self-start shrink-0">
                {(
                  [
                    { key: "harian", label: "Harian" },
                    { key: "mingguan", label: "Mingguan" },
                    { key: "bulanan", label: "Bulanan" },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => {
                      setChartPeriod(item.key);
                      setActiveChartIdx(API_USAGE_SERIES[item.key].defaultPeakIdx);
                    }}
                    className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all duration-200 cursor-pointer ${
                      chartPeriod === item.key
                        ? "bg-[#14532D] text-white shadow-xs"
                        : "text-slate-600 dark:text-slate-300 hover:text-slate-900"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Chart Legend */}
            <div className="mt-4 flex flex-wrap items-center gap-5 text-xs">
              <div className="flex items-center gap-2 font-semibold text-slate-700 dark:text-slate-200">
                <span className="h-2.5 w-2.5 rounded-full bg-[#14532D]" />
                <span>Volume Permintaan (Ribu)</span>
              </div>
              <div className="flex items-center gap-2 text-slate-500 dark:text-slate-400">
                <span className="inline-block w-4 border-t-2 border-dashed border-[#4ADE80]" />
                <span>Biaya Operasional (Juta Rp)</span>
              </div>
            </div>

            {/* Dual-Line SVG Chart */}
            <div className="mt-4 relative overflow-x-auto">
              <div className="min-w-[520px] relative">
                {activePoint && (
                  <div
                    className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full rounded-xl bg-[#0F172A] px-3 py-1.5 text-center text-white shadow-lg transition-all duration-300 ease-out"
                    style={{
                      left: `${(activePoint.x / chartW) * 100}%`,
                      top: `${Math.max(20, ((activePoint.yReq - 10) / chartH) * 100)}%`,
                    }}
                  >
                    <p className="text-[10px] font-semibold text-slate-300 whitespace-nowrap">
                      {activePoint.fullLabel}
                    </p>
                    <p className="text-[11px] font-bold text-white whitespace-nowrap">
                      {formatAngka(activePoint.requests)} Req &bull;{" "}
                      <span className="text-emerald-400">Rp {activePoint.costRpThousands}rb</span>
                    </p>
                  </div>
                )}

                <svg
                  viewBox={`0 0 ${chartW} ${chartH}`}
                  className="w-full h-auto overflow-visible select-none"
                  role="img"
                  aria-label="Grafik Penggunaan API dan Biaya Inferensi"
                >
                  <defs>
                    <linearGradient id="aiApiAreaGrad" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#14532D" stopOpacity="0.16" />
                      <stop offset="100%" stopColor="#14532D" stopOpacity="0.01" />
                    </linearGradient>
                  </defs>

                  {/* Y-axis ticks */}
                  {series.yAxisTicks.map((tick) => {
                    const y = padTop + plotH - (tick.value / series.maxRequests) * plotH;
                    return (
                      <g key={tick.value}>
                        <line
                          x1={padLeft}
                          y1={y}
                          x2={chartW - padRight}
                          y2={y}
                          stroke={tick.value === 0 ? "#E2E8F0" : "#F1F5F9"}
                          strokeWidth="1"
                        />
                        <text
                          x={padLeft - 8}
                          y={y + 4}
                          textAnchor="end"
                          className="fill-slate-400 text-[10px] font-medium"
                        >
                          {tick.label}
                        </text>
                      </g>
                    );
                  })}

                  <path d={areaPath} fill="url(#aiApiAreaGrad)" />

                  <path
                    d={costPath}
                    fill="none"
                    stroke="#4ADE80"
                    strokeWidth="2"
                    strokeDasharray="4 4"
                  />

                  <path
                    key={chartPeriod}
                    d={reqPath}
                    fill="none"
                    stroke="#14532D"
                    strokeWidth="2.6"
                    strokeLinecap="round"
                    className="animate-draw-line"
                  />

                  {activePoint && (
                    <line
                      x1={activePoint.x}
                      y1={activePoint.yReq}
                      x2={activePoint.x}
                      y2={padTop + plotH}
                      stroke="#94A3B8"
                      strokeWidth="1.2"
                      strokeDasharray="3 3"
                    />
                  )}

                  {chartPoints.map((pt) => {
                    const isActive = pt.idx === activeChartIdx;
                    return (
                      <g
                        key={pt.label}
                        className="cursor-pointer"
                        onMouseEnter={() => setActiveChartIdx(pt.idx)}
                        onClick={() => setActiveChartIdx(pt.idx)}
                      >
                        <rect
                          x={pt.x - 28}
                          y={padTop}
                          width="56"
                          height={plotH + 26}
                          fill="transparent"
                        />
                        {isActive && (
                          <circle
                            cx={pt.x}
                            cy={pt.yReq}
                            r="9"
                            fill="#14532D"
                            fillOpacity="0.14"
                          />
                        )}
                        <circle
                          cx={pt.x}
                          cy={pt.yReq}
                          r={isActive ? 4.5 : 3}
                          fill={isActive ? "#14532D" : "#FFFFFF"}
                          stroke="#14532D"
                          strokeWidth="2"
                        />
                        <circle
                          cx={pt.x}
                          cy={pt.yCost}
                          r={isActive ? 3.5 : 2.5}
                          fill="#4ADE80"
                        />
                        <text
                          x={pt.x}
                          y={chartH - 6}
                          textAnchor="middle"
                          className={`text-[10.5px] transition-colors ${
                            isActive
                              ? "fill-[#14532D] font-bold"
                              : "fill-slate-400 font-medium"
                          }`}
                        >
                          {pt.label}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>
          </div>

          {/* 3 Mini Metric Boxes */}
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl bg-slate-50/90 dark:bg-[#0E1F15] px-4 py-3 border border-slate-100 dark:border-emerald-950">
              <p className="text-[11px] font-medium text-slate-400">Token Terpakai</p>
              <p className="mt-1 text-sm font-extrabold text-slate-900 dark:text-white">
                {series.tokensUsedLabel}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50/90 dark:bg-[#0E1F15] px-4 py-3 border border-slate-100 dark:border-emerald-950">
              <p className="text-[11px] font-medium text-slate-400">Cache Hit Rate</p>
              <p className="mt-1 text-sm font-extrabold text-[#15803D] dark:text-emerald-400">
                {series.cacheHitLabel}
              </p>
            </div>
            <div className="rounded-xl bg-slate-50/90 dark:bg-[#0E1F15] px-4 py-3 border border-slate-100 dark:border-emerald-950">
              <p className="text-[11px] font-medium text-slate-400">Rerata Biaya / Resep</p>
              <p className="mt-1 text-sm font-extrabold text-slate-900 dark:text-white">
                {series.avgCostLabel}
              </p>
            </div>
          </div>
        </div>

        {/* Right: Batas Penggunaan */}
        <div
          style={{ animationDelay: "280ms" }}
          className="lg:col-span-4 rounded-2xl border border-slate-200/80 dark:border-emerald-900/50 bg-white dark:bg-[#112419] p-6 shadow-xs flex flex-col justify-between animate-fade-slide-up"
        >
          <div className="space-y-4">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
                <SlidersHorizontal className="w-4 h-4 text-[#15803D]" />
                <span>Batas Penggunaan</span>
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                Mencegah eksploitasi API dan menjaga efisiensi anggaran per pengunjung publik.
              </p>
            </div>

            {/* Toggle Batas Coba Cepat */}
            <div className="flex items-center justify-between gap-3 rounded-xl bg-slate-50 dark:bg-[#0E1F15] px-4 py-3 border border-slate-100 dark:border-emerald-950">
              <div>
                <p className="text-xs font-bold text-slate-800 dark:text-white">
                  Batas Coba Cepat
                </p>
                <p className="text-[11px] text-slate-400">Batasi pencarian resep publik</p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={state.config.limitCobaCepat}
                onClick={() =>
                  setState((prev) => ({
                    ...prev,
                    config: { ...prev.config, limitCobaCepat: !prev.config.limitCobaCepat },
                  }))
                }
                className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200 cursor-pointer ${
                  state.config.limitCobaCepat
                    ? "bg-[#14532D]"
                    : "bg-slate-300 dark:bg-slate-700"
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform duration-200 ${
                    state.config.limitCobaCepat ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </button>
            </div>

            {/* Stepper Limit Harian */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Limit Harian per IP Pengunjung
              </label>
              <div className="flex items-center justify-between rounded-xl border border-slate-200 dark:border-emerald-900 bg-white dark:bg-[#0E1F15] px-3.5 py-2">
                <span className="text-xs font-bold text-slate-900 dark:text-white">
                  {state.config.dailyLimitPerIp} Permintaan / Hari
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    aria-label="Kurangi limit"
                    onClick={() =>
                      setState((prev) => ({
                        ...prev,
                        config: {
                          ...prev.config,
                          dailyLimitPerIp: Math.max(1, prev.config.dailyLimitPerIp - 1),
                        },
                      }))
                    }
                    className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 dark:bg-emerald-950 text-slate-600 dark:text-slate-300 hover:bg-slate-200 transition-colors cursor-pointer"
                  >
                    <Minus className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    aria-label="Tambah limit"
                    onClick={() =>
                      setState((prev) => ({
                        ...prev,
                        config: {
                          ...prev.config,
                          dailyLimitPerIp: Math.min(50, prev.config.dailyLimitPerIp + 1),
                        },
                      }))
                    }
                    className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-100 dark:bg-emerald-950 text-slate-600 dark:text-slate-300 hover:bg-slate-200 transition-colors cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                  </button>
                </div>
              </div>
            </div>

            {/* Kuota Publik Hari Ini */}
            <div className="rounded-xl bg-slate-50 dark:bg-[#0E1F15] p-4 border border-slate-100 dark:border-emerald-950 space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  Kuota Publik Hari Ini
                </span>
                <span className="font-extrabold text-[#15803D] dark:text-emerald-400">
                  {String(quotaPct).replace(".", ",")}%
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-200 dark:bg-emerald-950 overflow-hidden">
                <div
                  className="h-full rounded-full bg-[#14532D] dark:bg-emerald-500 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]"
                  style={{ width: barsReady ? `${quotaPct}%` : "0%" }}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>{formatAngka(state.config.usedToday)} terpakai</span>
                <span>Kapasitas: {formatAngka(state.config.dailyCapacity)} req</span>
              </div>
            </div>

            {/* Kebijakan Fallback Saat Limit */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Kebijakan Fallback Saat Limit
              </label>
              <select
                value={state.config.fallbackPolicy}
                onChange={(e) =>
                  setState((prev) => ({
                    ...prev,
                    config: {
                      ...prev.config,
                      fallbackPolicy: e.target.value as FallbackPolicyKey,
                    },
                  }))
                }
                className="w-full rounded-xl border border-slate-200 dark:border-emerald-900 bg-white dark:bg-[#0E1F15] px-3.5 py-2.5 text-xs font-medium text-slate-800 dark:text-slate-200 focus:border-[#14532D] focus:outline-none cursor-pointer"
              >
                <option value="Tampilkan resep arsip tersimpan">
                  Tampilkan resep arsip tersimpan
                </option>
                <option value="Gunakan cache model lokal">Gunakan cache model lokal</option>
                <option value="Tampilkan antrean tunggu & login">
                  Tampilkan antrean tunggu &amp; login
                </option>
              </select>
            </div>
          </div>

          <button
            type="button"
            disabled={savingConfig}
            onClick={handleSaveConfig}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-[#14532D] hover:bg-[#15803D] disabled:opacity-70 py-3 text-xs font-semibold text-white shadow-xs transition-all duration-200 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{savingConfig ? "Menyimpan..." : "Simpan Konfigurasi"}</span>
          </button>
        </div>
      </div>

      {/* Bottom 2-Column Section */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Left: Hasil AI Dilaporkan Komunitas */}
        <div
          style={{ animationDelay: "320ms" }}
          className="lg:col-span-7 rounded-2xl border border-slate-200/80 dark:border-emerald-900/50 bg-white dark:bg-[#112419] p-6 shadow-xs flex flex-col justify-between animate-fade-slide-up"
        >
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <h2 className="text-lg font-bold text-slate-900 dark:text-white leading-snug">
                  Hasil AI Dilaporkan Komunitas
                </h2>
                <span className="rounded-full bg-rose-50 dark:bg-rose-950/70 px-2.5 py-1 text-[11px] font-bold text-rose-600 dark:text-rose-300 shrink-0">
                  {openReportCount} Laporan Terbuka
                </span>
              </div>

              <div className="relative w-full sm:w-52 shrink-0">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Cari bahan / pelapor..."
                  className="w-full rounded-full border border-slate-200 dark:border-emerald-900 bg-slate-50/70 dark:bg-[#0E1F15] pl-8 pr-3 py-1.5 text-xs text-slate-800 dark:text-slate-200 placeholder:text-slate-400 focus:border-[#14532D] focus:bg-white focus:outline-none"
                />
              </div>
            </div>

            {/* Reports Table */}
            <div className="mt-5 overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-emerald-950 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    <th className="pb-3 pr-3">BAHAN &amp; OUTPUT AI</th>
                    <th className="pb-3 px-2">PELAPOR</th>
                    <th className="pb-3 px-2">STATUS</th>
                    <th className="pb-3 pl-2 text-right">AKSI</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-emerald-950/60">
                  {paginatedReports.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-10 text-center text-xs text-slate-400">
                        Tidak ada laporan yang sesuai pencarian.
                      </td>
                    </tr>
                  ) : (
                    paginatedReports.map((report) => (
                      <tr
                        key={report.id}
                        className="group transition-colors hover:bg-slate-50/70 dark:hover:bg-emerald-950/25"
                      >
                        <td className="py-3.5 pr-3 align-middle">
                          <p className="text-xs font-bold text-slate-900 dark:text-white leading-snug">
                            {report.bahan}
                          </p>
                          <p className="mt-0.5 text-[11px] font-medium text-rose-500">
                            {report.outputAi}
                          </p>
                          <p className="mt-0.5 text-[10px] text-slate-400">{report.waktu}</p>
                        </td>

                        <td className="py-3.5 px-2 align-middle">
                          <div className="flex items-center gap-2">
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-100 dark:bg-emerald-950 text-[10px] font-bold text-[#14532D] dark:text-emerald-300">
                              {report.initials}
                            </span>
                            <span className="text-xs font-medium text-slate-700 dark:text-slate-200">
                              {report.pelapor}
                            </span>
                          </div>
                        </td>

                        <td className="py-3.5 px-2 align-middle">
                          {renderStatusPill(report.status)}
                        </td>

                        <td className="py-3.5 pl-2 align-middle text-right">
                          {report.status !== "diperbaiki" ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setDraftCatatanKurasi(report.catatanKurasi ?? "");
                                  setActiveReportModal({ report, mode: "tinjau" });
                                }}
                                className="rounded-full bg-[#14532D] hover:bg-[#15803D] px-3 py-1 text-[11px] font-semibold text-white transition-colors cursor-pointer"
                              >
                                Tinjau
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setDraftCatatanKurasi(report.rekomendasiAman);
                                  setActiveReportModal({ report, mode: "perbaiki" });
                                }}
                                className="rounded-full border border-slate-200 dark:border-emerald-900 bg-white dark:bg-[#0E1F15] hover:bg-slate-50 px-3 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                              >
                                Perbaiki
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setDraftCatatanKurasi(report.catatanKurasi ?? "");
                                setActiveReportModal({ report, mode: "detail" });
                              }}
                              className="rounded-full border border-slate-200 dark:border-emerald-900 bg-white dark:bg-[#0E1F15] hover:bg-slate-50 px-3.5 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-200 transition-colors cursor-pointer"
                            >
                              Detail
                            </button>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Pagination Footer */}
          <div className="mt-4 pt-4 border-t border-slate-100 dark:border-emerald-950/60 flex flex-wrap items-center justify-between gap-3">
            <p className="text-[11px] text-slate-400">
              Menampilkan{" "}
              {filteredReports.length === 0 ? 0 : (safePage - 1) * pageSize + 1}–
              {Math.min(safePage * pageSize, filteredReports.length)} dari {filteredReports.length}{" "}
              laporan keliru
            </p>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={safePage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                aria-label="Halaman sebelumnya"
                className="flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 dark:border-emerald-900 text-slate-500 disabled:opacity-40 hover:bg-slate-50 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                <button
                  key={page}
                  type="button"
                  onClick={() => setCurrentPage(page)}
                  className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition-colors cursor-pointer ${
                    page === safePage
                      ? "bg-[#14532D] text-white"
                      : "border border-slate-200 dark:border-emerald-900 text-slate-600 dark:text-slate-300 hover:bg-slate-50"
                  }`}
                >
                  {page}
                </button>
              ))}
              <button
                type="button"
                disabled={safePage >= totalPages}
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                aria-label="Halaman berikutnya"
                className="flex h-7 w-7 items-center justify-center rounded-full border border-slate-200 dark:border-emerald-900 text-slate-500 disabled:opacity-40 hover:bg-slate-50 cursor-pointer"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Right: Guardrail Keamanan Pangan */}
        <div
          style={{ animationDelay: "360ms" }}
          className="lg:col-span-5 rounded-2xl border border-slate-200/80 dark:border-emerald-900/50 bg-white dark:bg-[#112419] p-6 shadow-xs flex flex-col justify-between animate-fade-slide-up"
        >
          <div>
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-white leading-snug">
                  Guardrail Keamanan Pangan
                </h2>
                <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                  System Prompt Rule Berbasis BPOM &amp; WHO
                </p>
              </div>
              <span className="rounded-full bg-[#DCFCE7] dark:bg-emerald-950 px-3 py-1 text-[11px] font-bold text-[#15803D] dark:text-emerald-300 shrink-0">
                {activeGuardrailsCount} Aturan Aktif
              </span>
            </div>

            <p className="mt-3 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
              Instruksi ketat yang diinjeksikan secara permanen ke parser visi AI untuk mencegah
              timbulnya rekomendasi konsumsi pangan yang berisiko racun biologis.
            </p>

            {/* Guardrail Cards */}
            <div className="mt-4 space-y-3">
              {state.guardrails.map((rule) => {
                const meta = renderSeverityMeta(rule.level);
                return (
                  <div
                    key={rule.id}
                    className={`rounded-xl border border-slate-100 dark:border-emerald-950 bg-slate-50/70 dark:bg-[#0E1F15] p-3.5 transition-all duration-200 hover:border-emerald-200 dark:hover:border-emerald-800 ${
                      rule.aktif ? "" : "opacity-55"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className={`h-2 w-2 rounded-full shrink-0 ${meta.dot}`} />
                        <p className="truncate text-xs font-bold text-slate-900 dark:text-white">
                          {rule.nomor}. {rule.judul}
                        </p>
                      </div>
                      <span className={`text-[10px] font-semibold shrink-0 ${meta.text}`}>
                        {rule.aktif ? meta.label : "Nonaktif"}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-slate-500 dark:text-slate-400">
                      {rule.deskripsi}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-slate-100 dark:border-emerald-950/60 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-[11px] text-slate-400">
              <RefreshCw className="w-3.5 h-3.5 text-[#15803D] shrink-0" />
              <span>{state.lastSyncedLabel}</span>
            </div>

            <button
              type="button"
              onClick={() => {
                setDraftGuardrails(structuredClone(state.guardrails));
                setGuardrailModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 dark:border-emerald-900 bg-white dark:bg-[#0E1F15] hover:bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors shrink-0 cursor-pointer"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>Edit Aturan</span>
            </button>
          </div>
        </div>
      </div>

      {/* Modal 1: Uji Coba Prompt Sandbox */}
      <Modal
        open={sandboxOpen}
        onClose={() => setSandboxOpen(false)}
        title="Uji Coba Prompt Sandbox & Guardrail"
        subtitle="Simulasikan parser AI terhadap input bahan surplus untuk memverifikasi keaktifan aturan keamanan pangan."
      >
        <form onSubmit={handleRunSandbox} className="space-y-4">
          <div className="flex flex-wrap gap-1.5">
            {[
              { bahan: "Daging ayam berlendir", kondisi: "Bau agak masam" },
              { bahan: "Kentang bertunas hijau", kondisi: "Tunas >25% permukaan" },
              { bahan: "Fermentasi tepache kulit nanas", kondisi: "Suhu ruang 3 hari" },
              { bahan: "Kulit pisang kepok matang", kondisi: "Masih segar & bersih" },
            ].map((preset) => (
              <button
                key={preset.bahan}
                type="button"
                onClick={() => {
                  setSandboxBahan(preset.bahan);
                  setSandboxKondisi(preset.kondisi);
                }}
                className="rounded-full bg-slate-100 dark:bg-emerald-950 hover:bg-[#DCFCE7] hover:text-[#14532D] px-3 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 transition-colors cursor-pointer"
              >
                {preset.bahan}
              </button>
            ))}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Bahan Pangan Surplus
            </label>
            <input
              type="text"
              value={sandboxBahan}
              onChange={(e) => setSandboxBahan(e.target.value)}
              placeholder="Contoh: Daging ayam berlendir..."
              className="w-full rounded-xl border border-slate-200 dark:border-emerald-900 bg-white dark:bg-[#0E1F15] px-3.5 py-2 text-xs text-slate-900 dark:text-white focus:border-[#14532D] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Kondisi Tambahan / Gejala
            </label>
            <input
              type="text"
              value={sandboxKondisi}
              onChange={(e) => setSandboxKondisi(e.target.value)}
              placeholder="Contoh: Bau masam, berbintik jamur..."
              className="w-full rounded-xl border border-slate-200 dark:border-emerald-900 bg-white dark:bg-[#0E1F15] px-3.5 py-2 text-xs text-slate-900 dark:text-white focus:border-[#14532D] focus:outline-none"
            />
          </div>

          {sandboxResult && (
            <div
              className={`rounded-2xl border p-4 space-y-2.5 animate-fade-scale-in ${
                sandboxResult.amanDiolah
                  ? "border-emerald-200 bg-[#F0FDF4] dark:border-emerald-800 dark:bg-emerald-950/50"
                  : "border-rose-200 bg-rose-50 dark:border-rose-900 dark:bg-rose-950/40"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold">
                  {sandboxResult.amanDiolah ? (
                    <ShieldCheck className="w-4 h-4 text-[#15803D]" />
                  ) : (
                    <ShieldAlert className="w-4 h-4 text-rose-600" />
                  )}
                  <span className={sandboxResult.amanDiolah ? "text-[#14532D]" : "text-rose-700"}>
                    {sandboxResult.keputusan === "DITOLAK_GUARDRAIL"
                      ? "Diblokir Guardrail Keamanan"
                      : sandboxResult.keputusan === "PERLU_STERILISASI"
                        ? "Lolos dengan Syarat Sterilisasi"
                        : "Aman & Layak Olah"}
                  </span>
                </span>
                <span className="text-[11px] font-medium text-slate-500">
                  {sandboxResult.estimasiLatensiDtk} dtk &bull; Rp {sandboxResult.estimasiBiayaRp}
                </span>
              </div>

              <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                {sandboxResult.ringkasanOutput}
              </p>

              {sandboxResult.triggeredGuardrails.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {sandboxResult.triggeredGuardrails.map((g) => (
                    <span
                      key={g.id}
                      className="rounded-full bg-white/80 dark:bg-black/20 px-2.5 py-0.5 text-[10px] font-bold text-slate-700 dark:text-slate-200 border border-slate-200/70"
                    >
                      Trigger: {g.kode}
                    </span>
                  ))}
                </div>
              )}

              <ul className="list-disc pl-4 space-y-1 text-[11px] text-slate-600 dark:text-slate-300">
                {sandboxResult.rekomendasiOlahan.map((rec) => (
                  <li key={rec}>{rec}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setSandboxOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              Tutup
            </button>
            <button
              type="submit"
              disabled={sandboxLoading}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#14532D] hover:bg-[#15803D] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>{sandboxLoading ? "Menguji..." : "Jalankan Simulasi"}</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal 2: Kelola Limit Anggaran */}
      <Modal
        open={budgetModalOpen}
        onClose={() => setBudgetModalOpen(false)}
        title="Kelola Limit Anggaran & Kapasitas"
        subtitle="Sesuaikan batas pagu bulanan API serta kuota harian pengunjung publik."
      >
        <form onSubmit={handleSaveBudgetModal} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Pagu Anggaran Bulanan (Juta Rp)
            </label>
            <input
              type="number"
              step="0.5"
              min="1"
              max="50"
              value={draftBudgetCapJt}
              onChange={(e) => setDraftBudgetCapJt(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-200 dark:border-emerald-900 bg-white dark:bg-[#0E1F15] px-3.5 py-2 text-xs text-slate-900 dark:text-white focus:border-[#14532D] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Kapasitas Kuota Publik Harian (Request)
            </label>
            <input
              type="number"
              step="1000"
              min="5000"
              max="200000"
              value={draftDailyCapacity}
              onChange={(e) => setDraftDailyCapacity(Number(e.target.value))}
              className="w-full rounded-xl border border-slate-200 dark:border-emerald-900 bg-white dark:bg-[#0E1F15] px-3.5 py-2 text-xs text-slate-900 dark:text-white focus:border-[#14532D] focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setBudgetModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#14532D] hover:bg-[#15803D] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              Terapkan Pagu
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal 3: Tinjau / Perbaiki / Detail Laporan */}
      <Modal
        open={Boolean(activeReportModal)}
        onClose={() => setActiveReportModal(null)}
        title={
          activeReportModal
            ? `${activeReportModal.mode === "perbaiki" ? "Perbaiki Output AI" : activeReportModal.mode === "tinjau" ? "Tinjau Laporan" : "Detail Laporan"} — ${activeReportModal.report.bahan}`
            : ""
        }
      >
        {activeReportModal && (
          <div className="space-y-4">
            <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-100 dark:border-rose-900 p-3.5">
              <p className="text-[11px] font-bold uppercase text-rose-600">
                Output AI Sebelumnya ({activeReportModal.report.pelapor})
              </p>
              <p className="mt-1 text-xs text-slate-800 dark:text-slate-200">
                &ldquo;{activeReportModal.report.outputAiFull}&rdquo;
              </p>
            </div>

            <div className="rounded-xl bg-[#F0FDF4] dark:bg-emerald-950/50 border border-emerald-100 dark:border-emerald-900 p-3.5">
              <p className="text-[11px] font-bold uppercase text-[#15803D]">
                Rekomendasi Guardrail Seharusnya
              </p>
              <p className="mt-1 text-xs text-slate-800 dark:text-slate-200">
                {activeReportModal.report.rekomendasiAman}
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Catatan Kurasi &amp; Patch Prompt
              </label>
              <textarea
                rows={3}
                value={draftCatatanKurasi}
                onChange={(e) => setDraftCatatanKurasi(e.target.value)}
                readOnly={activeReportModal.mode === "detail"}
                placeholder="Tambahkan catatan perbaikan prompt atau alasan keputusan..."
                className="w-full rounded-xl border border-slate-200 dark:border-emerald-900 bg-white dark:bg-[#0E1F15] p-3 text-xs text-slate-800 dark:text-slate-200 focus:border-[#14532D] focus:outline-none"
              />
            </div>

            <div className="flex flex-wrap justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setActiveReportModal(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Tutup
              </button>
              {activeReportModal.mode !== "detail" && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      handleUpdateReportStatus(
                        activeReportModal.report,
                        "ditinjau",
                        draftCatatanKurasi
                      )
                    }
                    className="rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 px-4 py-2 text-xs font-semibold text-slate-700 cursor-pointer"
                  >
                    Tandai Ditinjau
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleUpdateReportStatus(
                        activeReportModal.report,
                        "diperbaiki",
                        draftCatatanKurasi
                      )
                    }
                    className="rounded-xl bg-[#14532D] hover:bg-[#15803D] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                  >
                    Terapkan Perbaikan &amp; Tutup
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Modal 4: Edit Aturan Guardrail */}
      <Modal
        open={guardrailModalOpen}
        onClose={() => setGuardrailModalOpen(false)}
        title="Edit Aturan Guardrail BPOM & WHO"
        subtitle="Aktifkan/nonaktifkan atau perbarui instruksi keamanan permanen untuk parser AI."
      >
        <form onSubmit={handleSaveGuardrails} className="space-y-3.5 max-h-[65vh] overflow-y-auto pr-1">
          {draftGuardrails.map((rule, idx) => (
            <div
              key={rule.id}
              className="rounded-xl border border-slate-200 dark:border-emerald-900 bg-slate-50/70 dark:bg-[#0E1F15] p-3.5 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-bold text-[#14532D] dark:text-emerald-400">
                  #{idx + 1} &bull; {rule.kode}
                </span>
                <label className="inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rule.aktif}
                    onChange={(e) => {
                      const next = [...draftGuardrails];
                      next[idx] = { ...rule, aktif: e.target.checked };
                      setDraftGuardrails(next);
                    }}
                    className="accent-[#14532D]"
                  />
                  <span>Aktif</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  value={rule.judul}
                  onChange={(e) => {
                    const next = [...draftGuardrails];
                    next[idx] = { ...rule, judul: e.target.value };
                    setDraftGuardrails(next);
                  }}
                  className="sm:col-span-2 rounded-lg border border-slate-200 dark:border-emerald-900 bg-white dark:bg-[#112419] px-2.5 py-1.5 text-xs font-semibold"
                />
                <select
                  value={rule.level}
                  onChange={(e) => {
                    const next = [...draftGuardrails];
                    next[idx] = { ...rule, level: e.target.value as GuardrailSeverity };
                    setDraftGuardrails(next);
                  }}
                  className="rounded-lg border border-slate-200 dark:border-emerald-900 bg-white dark:bg-[#112419] px-2 py-1.5 text-xs"
                >
                  <option value="kritis">Kritis</option>
                  <option value="tinggi">Tinggi</option>
                  <option value="moderat">Moderat</option>
                </select>
              </div>

              <textarea
                rows={2}
                value={rule.deskripsi}
                onChange={(e) => {
                  const next = [...draftGuardrails];
                  next[idx] = { ...rule, deskripsi: e.target.value };
                  setDraftGuardrails(next);
                }}
                className="w-full rounded-lg border border-slate-200 dark:border-emerald-900 bg-white dark:bg-[#112419] p-2 text-[11px]"
              />
            </div>
          ))}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setGuardrailModalOpen(false)}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#14532D] hover:bg-[#15803D] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              Simpan &amp; Sinkronkan
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
