import type { GlobalPeriod } from "@/lib/admin/admin-store";
import type { StatCardData } from "@/lib/admin/dashboard-data";

export interface PeriodSummaryConfig {
  label: string;
  compareLabel: string;
  multiplier: number;
  savedKg: number;
  savedRupiahText: string;
  trends: Record<string, string>;
}

export const PERIOD_CONFIGS: Record<GlobalPeriod, PeriodSummaryConfig> = {
  "7d": {
    label: "7 Hari Terakhir",
    compareLabel: "vs 7 hari lalu",
    multiplier: 0.28,
    savedKg: 11420,
    savedRupiahText: "Rp 285 Jt",
    trends: {
      "total-users": "+4,1%",
      "active-today": "+6,8%",
      "total-recipes": "+5,4%",
      "verified-partners": "+2,1%",
    },
  },
  "30d": {
    label: "30 Hari Terakhir",
    compareLabel: "vs 30 hari lalu",
    multiplier: 1,
    savedKg: 48230,
    savedRupiahText: "Rp 1,2 M",
    trends: {
      "total-users": "+14,2%",
      "active-today": "+8,4%",
      "total-recipes": "+18,1%",
      "verified-partners": "+5,2%",
    },
  },
  quarter: {
    label: "Kuartal Ini",
    compareLabel: "vs kuartal lalu",
    multiplier: 2.65,
    savedKg: 142890,
    savedRupiahText: "Rp 3,5 M",
    trends: {
      "total-users": "+31,5%",
      "active-today": "+19,2%",
      "total-recipes": "+42,0%",
      "verified-partners": "+16,8%",
    },
  },
  custom: {
    label: "Periode Kustom",
    compareLabel: "vs periode sebelumnya",
    multiplier: 1.45,
    savedKg: 68400,
    savedRupiahText: "Rp 1,7 M",
    trends: {
      "total-users": "+18,6%",
      "active-today": "+11,3%",
      "total-recipes": "+24,5%",
      "verified-partners": "+8,9%",
    },
  },
};

export function computeStatsForPeriod(
  baseStats: StatCardData[],
  period: GlobalPeriod
): { stats: StatCardData[]; config: PeriodSummaryConfig } {
  const cfg = PERIOD_CONFIGS[period] ?? PERIOD_CONFIGS["30d"];
  const stats = baseStats.map((s) => {
    const scaled =
      s.id === "total-users" || s.id === "verified-partners"
        ? Math.max(1, Math.round(s.value * (0.85 + cfg.multiplier * 0.15)))
        : Math.max(1, Math.round(s.value * cfg.multiplier));
    return {
      ...s,
      value: scaled,
      trend: cfg.trends[s.id] ?? s.trend,
    };
  });
  return { stats, config: cfg };
}
