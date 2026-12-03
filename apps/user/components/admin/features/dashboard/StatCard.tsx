"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Activity,
  Info,
  Store,
  TrendingUp,
  Users,
  UtensilsCrossed,
} from "lucide-react";
import { formatNumberID, type StatCardData } from "@/lib/admin/dashboard-data";
import { useGlassRipple } from "@/hooks/useGlassRipple";
import { GlassRippleLayer } from "@/components/admin/ui/GlassRippleLayer";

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
  periodLabel?: string;
  onClick?: (stat: StatCardData) => void;
}

export function StatCard({ stat, periodLabel = "vs 30 hari lalu", onClick }: StatCardProps) {
  const Icon = STAT_ICONS[stat.icon];
  const [displayValue, setDisplayValue] = useState(stat.value);
  const previousValueRef = useRef<number | null>(null);
  const cardRef = useRef<HTMLButtonElement>(null);

  const { ripples, isBlurring, removeRipple, onPointerDown, onKeyDown } =
    useGlassRipple({
      tone: "light",
    });

  useEffect(() => {
    const targetValue = stat.value;
    const fromValue =
      previousValueRef.current === null
        ? Math.round(targetValue * 0.15)
        : previousValueRef.current;
    previousValueRef.current = targetValue;

    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion || typeof window === "undefined") {
      const id = window.setTimeout(() => setDisplayValue(targetValue), 0);
      return () => window.clearTimeout(id);
    }

    let frameId = 0;
    let safetyTimer = 0;
    let observer: IntersectionObserver | null = null;
    let hasStarted = false;

    const startAnimation = () => {
      if (hasStarted) return;
      hasStarted = true;

      const duration = 800;
      const startTime = performance.now();

      const tick = (now: number) => {
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3);
        const current = Math.round(
          fromValue + (targetValue - fromValue) * eased
        );
        setDisplayValue(current);

        if (progress < 1) {
          frameId = requestAnimationFrame(tick);
        } else {
          setDisplayValue(targetValue);
        }
      };

      frameId = requestAnimationFrame(tick);
      safetyTimer = window.setTimeout(() => {
        setDisplayValue(targetValue);
      }, duration + 80);
    };

    if (typeof IntersectionObserver !== "undefined" && cardRef.current) {
      observer = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            startAnimation();
            observer?.disconnect();
          }
        },
        { threshold: 0.1 }
      );
      observer.observe(cardRef.current);
    } else {
      startAnimation();
    }

    return () => {
      observer?.disconnect();
      if (frameId) cancelAnimationFrame(frameId);
      if (safetyTimer) window.clearTimeout(safetyTimer);
    };
  }, [stat.value]);

  return (
    <button
      ref={cardRef}
      type="button"
      onClick={() => onClick?.(stat)}
      onPointerDown={onPointerDown}
      onKeyDown={onKeyDown}
      aria-label={`${stat.title}: ${formatNumberID(stat.value)}, tren ${stat.trend}. ${stat.description}`}
      className={`glass-interactive ${
        isBlurring ? "glass-interactive--blurring" : ""
      } group w-full min-h-[76px] rounded-[14px] bg-[var(--bg-card)] border border-[var(--border)] p-[var(--pad-card)] text-left shadow-[0_1px_2px_rgba(16,24,40,0.04)] hover:-translate-y-[2px] hover:shadow-[0_8px_20px_rgba(16,24,40,0.06)] transition-[transform,box-shadow] duration-200 cursor-pointer`}
    >
      <GlassRippleLayer ripples={ripples} onRemoveRipple={removeRipple} />
      <div className="glass-interactive-content relative z-10 flex items-center justify-between gap-2.5">
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-1.5">
            <p className="inline-flex items-center gap-1 truncate text-[11.5px] font-medium leading-[1.2] text-muted">
              <span className="truncate">{stat.title}</span>
              <span
                title={`${stat.description} • Periode pembanding: ${periodLabel} • Sumber: Data contoh (Mode demo)`}
                className="shrink-0 text-muted/80"
              >
                <Info className="h-3 w-3" aria-hidden="true" />
              </span>
            </p>
            <span
              title={`Perubahan ${stat.trend.replace(".", ",")} ${periodLabel}`}
              className="admin-pop inline-flex h-[20px] shrink-0 items-center gap-0.5 rounded-full bg-[var(--mint-100)] px-2 text-[10.5px] font-semibold text-[#1E6B43] whitespace-nowrap tabular-nums"
            >
              <TrendingUp className="h-2.5 w-2.5" aria-hidden="true" />
              {stat.trend.replace(".", ",")}
            </span>
          </div>

          <div className="mt-1 flex items-center gap-2">
            <div className="flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-[8px] bg-[var(--mint-50)]">
              <Icon
                className="h-3.5 w-3.5 text-[#1E6B43] dark:text-[#9BF5A8]"
                aria-hidden={true}
              />
            </div>
            <div className="min-w-0 flex-1 flex items-baseline justify-between gap-2">
              <p
                data-stat-value="true"
                className="text-[length:var(--fs-stat)] font-bold leading-[1.1] tracking-[-0.01em] text-ink tabular-nums"
              >
                {formatNumberID(displayValue)}
              </p>
              <p className="truncate text-[10.5px] leading-[1.2] text-muted">
                {periodLabel}
              </p>
            </div>
          </div>
        </div>
      </div>
    </button>
  );
}
