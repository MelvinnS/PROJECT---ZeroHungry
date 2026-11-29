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
  // Start with actual target value so SSR & first paint never display "0"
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
      // Guarantee final value even if rAF is throttled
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
      } group w-full rounded-[24px] bg-bg-card p-6 text-left shadow-[0_1px_2px_rgba(0,0,0,0.04)] hover:-translate-y-1 hover:shadow-[0_10px_24px_rgba(17,17,17,0.06)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E6B43] cursor-pointer`}
    >
      <GlassRippleLayer ripples={ripples} onRemoveRipple={removeRipple} />
      <div className="glass-interactive-content relative z-10 flex flex-col">
        <div className="flex items-start justify-between gap-3">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-bg-inner shadow-[0_1px_2px_rgba(0,0,0,0.04)]">
            <Icon
              className="h-6 w-6 text-[#2E8B57] dark:text-[#9BF5A8]"
              aria-hidden={true}
            />
          </div>

          <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2.5 py-1 text-xs font-semibold text-[#1E6B43] dark:text-[#9BF5A8] whitespace-nowrap">
            <TrendingUp className="h-3.5 w-3.5" aria-hidden="true" />
            {stat.trend}
          </span>
        </div>

        <p className="mt-5 text-[14px] font-medium text-muted">{stat.title}</p>

        <p className="mt-1 text-[32px] font-semibold leading-tight tracking-[-0.02em] text-ink tabular-nums">
          {formatNumberID(displayValue)}
        </p>

        <p className="mt-2 line-clamp-2 min-h-[2.5rem] text-xs sm:text-[13px] leading-relaxed text-muted">
          {stat.description}
        </p>
      </div>
    </button>
  );
}
