"use client";

import React, { useEffect, useRef, useState } from "react";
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
      } group w-full rounded-[14px] bg-[var(--bg-card)] border border-[var(--border)] p-4 text-left shadow-[0_1px_2px_rgba(16,24,40,0.04)] hover:-translate-y-[3px] hover:shadow-[0_8px_20px_rgba(16,24,40,0.06)] transition-[transform,box-shadow] duration-200 cursor-pointer`}
    >
      <GlassRippleLayer ripples={ripples} onRemoveRipple={removeRipple} />
      <div className="glass-interactive-content relative z-10 flex flex-col">
        <div className="flex items-center justify-between gap-2">
          <div className="flex h-[34px] w-[34px] items-center justify-center rounded-[10px] bg-[var(--mint-50)]">
            <Icon
              className="h-4 w-4 text-[#1E6B43] dark:text-[#9BF5A8]"
              aria-hidden={true}
            />
          </div>

          <span className="admin-pop inline-flex h-[20px] items-center gap-1 rounded-full bg-[var(--mint-100)] px-2 text-[11px] font-semibold text-[#1E6B43] whitespace-nowrap">
            <TrendingUp className="h-3 w-3" aria-hidden="true" />
            {stat.trend}
          </span>
        </div>

        <p className="mt-2.5 text-[12px] font-medium leading-[1.2] text-muted">
          {stat.title}
        </p>

        <p
          data-stat-value="true"
          className="mt-0.5 text-[26px] font-bold leading-[1.1] tracking-[-0.01em] text-ink tabular-nums"
        >
          {formatNumberID(displayValue)}
        </p>

        <p className="mt-1 truncate text-[11px] leading-[1.3] text-muted">
          {stat.description}
        </p>
      </div>
    </button>
  );
}
