"use client";

import React, { useEffect, useState } from "react";
import {
  Activity,
  Store,
  TrendingUp,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import { formatNumberID, type StatCardData } from "@/lib/dashboard-data";
import { useGlassRipple } from "@/hooks/useGlassRipple";
import { GlassRippleLayer } from "@/components/ui/GlassRippleLayer";

const STAT_ICONS: Record<
  StatCardData["icon"],
  React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>
> = {
  users: Users,
  activity: Activity,
  utensils: UtensilsCrossed,
  store: Store,
};

interface StatCardProps {
  stat: StatCardData;
  onClick?: (stat: StatCardData) => void;
}

export function StatCard({ stat, onClick }: StatCardProps) {
  const Icon = STAT_ICONS[stat.icon];
  const [displayValue, setDisplayValue] = useState(0);
  const { ripples, isBlurring, onPointerDown, onKeyDown } = useGlassRipple({
    tone: "light",
  });

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    const duration = prefersReducedMotion ? 0 : 800;
    const startTime = performance.now();
    let frameId = 0;

    const tick = (now: number) => {
      if (duration === 0) {
        setDisplayValue(stat.value);
        return;
      }
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // ease-out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(Math.round(stat.value * eased));

      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [stat.value]);

  return (
    <button
      type="button"
      onClick={() => onClick?.(stat)}
      onPointerDown={onPointerDown}
      onKeyDown={onKeyDown}
      aria-label={`${stat.title}: ${formatNumberID(stat.value)}, tren ${stat.trend}. ${stat.description}`}
      className={`glass-interactive ${
        isBlurring ? "glass-interactive--blurring" : ""
      } group w-full rounded-[24px] bg-[#F5F5F5] p-6 text-left shadow-[0_1px_2px_rgba(0,0,0,0.04)] hover:-translate-y-1 hover:shadow-[0_10px_24px_rgba(17,17,17,0.06)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E6B43] cursor-pointer`}
    >
      <GlassRippleLayer ripples={ripples} />
      <div className="glass-interactive-content relative z-10 flex flex-col">
        <div className="flex items-start justify-between gap-3">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
            <Icon className="h-6 w-6 text-[#2E8B57]" aria-hidden={true} />
          </div>

          <span className="inline-flex items-center gap-1 rounded-full bg-[#E6F4EA] px-2.5 py-1 text-xs font-semibold text-[#1E6B43] whitespace-nowrap">
            <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
            {stat.trend}
          </span>
        </div>

        <p className="mt-5 text-[14px] font-medium text-[#6B6B6B]">
          {stat.title}
        </p>

        <p className="mt-1 text-[32px] font-semibold leading-tight tracking-[-0.02em] text-[#111111] tabular-nums">
          {formatNumberID(displayValue)}
        </p>

        <p className="mt-2 line-clamp-2 min-h-[2.5rem] text-xs sm:text-[13px] leading-relaxed text-[#6B6B6B]">
          {stat.description}
        </p>
      </div>
    </button>
  );
}
