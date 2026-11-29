import React from "react";
import { TrendingUp, TrendingDown } from "lucide-react";

export interface StatCardProps {
  title: string;
  value: string;
  subtitle?: string;
  trend?: string;
  trendType?: "up" | "down" | "warning" | "neutral";
  unit?: string;
  icon: React.ReactNode;
  highlightWarning?: boolean;
}

export const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  subtitle,
  trend,
  trendType = "up",
  unit,
  icon,
  highlightWarning = false,
}) => {
  const trendStyles =
    trendType === "warning"
      ? "bg-[#FEF6E7] text-[#B87A00] dark:bg-amber-950/60 dark:text-amber-300"
      : trendType === "down"
      ? "bg-[#FDF0F0] text-[#DC2626] dark:bg-rose-950/60 dark:text-rose-300"
      : "bg-[#DCFCE7] text-[#15803D] dark:bg-emerald-950/70 dark:text-emerald-300";

  return (
    <div
      className={`rounded-2xl border p-5 shadow-sm transition-all duration-150 flex flex-col justify-between gap-4 ${
        highlightWarning
          ? "bg-amber-50/40 border-amber-200/80 dark:bg-[#16271C] dark:border-amber-800/50"
          : "bg-white border-[#E2E8F0] dark:bg-[#112419] dark:border-emerald-900/50"
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="w-12 h-12 rounded-xl bg-[#F0FDF4] dark:bg-emerald-950/70 border border-[#DCFCE7] dark:border-emerald-800/50 flex items-center justify-center text-[#14532D] dark:text-emerald-300 shrink-0">
          {icon}
        </div>
        {trend && (
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${trendStyles}`}
          >
            {trendType === "up" && <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" />}
            {trendType === "down" && <TrendingDown className="w-3.5 h-3.5" aria-hidden="true" />}
            {trend}
          </span>
        )}
      </div>

      <div>
        <p className="text-xs font-medium text-[#64748B] dark:text-emerald-200/70 mb-1">
          {title}
        </p>
        <div className="flex items-baseline gap-1.5 flex-wrap">
          <span
            className={`text-2xl sm:text-[28px] font-bold tracking-tight tabular-nums ${
              highlightWarning
                ? "text-[#B87A00] dark:text-amber-300"
                : "text-[#111827] dark:text-white"
            }`}
          >
            {value}
          </span>
          {unit && (
            <span className="text-xs font-medium text-[#64748B] dark:text-emerald-200/70">
              {unit}
            </span>
          )}
        </div>
        {subtitle && (
          <p className="text-xs text-[#64748B] dark:text-emerald-200/60 mt-1.5 leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );
};
