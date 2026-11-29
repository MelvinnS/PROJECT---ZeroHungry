"use client";

import React, { useMemo, useRef, useState } from "react";
import {
  USER_GROWTH_SERIES,
  formatNumberID,
  type ChartPeriod,
} from "@/lib/dashboard-data";
import { useGlassRipple } from "@/hooks/useGlassRipple";
import { GlassRippleLayer } from "@/components/ui/GlassRippleLayer";

const PERIODS: ChartPeriod[] = ["Mingguan", "Bulanan", "Tahunan"];

export function UserGrowthChart() {
  const [period, setPeriod] = useState<ChartPeriod>("Bulanan");
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const { ripples, isBlurring, removeRipple, onPointerDown, onKeyDown } =
    useGlassRipple({ tone: "light" });

  const activeTabIndex = PERIODS.indexOf(period);
  const series = USER_GROWTH_SERIES[period];
  const width = 600;
  const height = 210;
  const topPad = 24;
  const bottomPad = 14;
  const plotHeight = height - topPad - bottomPad;

  const { actualCoords, projectedCoords, actualPath, projectedPath, areaPath } =
    useMemo(() => {
      const count = series.points.length;
      const calcX = (i: number) => ((i + 0.5) / count) * width;
      const calcY = (val: number) =>
        topPad + plotHeight - (val / series.maxScale) * plotHeight;

      const aCoords = series.points.map((pt, i) => ({
        x: calcX(i),
        y: calcY(pt.actual),
        point: pt,
      }));

      const pCoords = series.points.map((pt, i) => ({
        x: calcX(i),
        y: calcY(pt.projected),
        point: pt,
      }));

      const buildLine = (coords: { x: number; y: number }[]) =>
        coords
          .map(
            (c, idx) =>
              `${idx === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`
          )
          .join(" ");

      const aLine = buildLine(aCoords);
      const pLine = buildLine(pCoords);
      const firstX = aCoords[0].x.toFixed(1);
      const lastX = aCoords[aCoords.length - 1].x.toFixed(1);
      const baseY = (topPad + plotHeight).toFixed(1);
      const area = `${aLine} L ${lastX} ${baseY} L ${firstX} ${baseY} Z`;

      return {
        actualCoords: aCoords,
        projectedCoords: pCoords,
        actualPath: aLine,
        projectedPath: pLine,
        areaPath: area,
      };
    }, [series, plotHeight]);

  const activePoint =
    hoveredIndex !== null ? actualCoords[hoveredIndex] : null;

  const handleTabKeyDown = (
    e: React.KeyboardEvent<HTMLButtonElement>,
    idx: number
  ) => {
    onKeyDown(e);
    if (e.key === "ArrowRight") {
      e.preventDefault();
      const next = (idx + 1) % PERIODS.length;
      setPeriod(PERIODS[next]);
      setHoveredIndex(null);
      tabRefs.current[next]?.focus();
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      const prev = (idx - 1 + PERIODS.length) % PERIODS.length;
      setPeriod(PERIODS[prev]);
      setHoveredIndex(null);
      tabRefs.current[prev]?.focus();
    }
  };

  return (
    <section
      aria-labelledby="chart-panel-title"
      className="theme-transition rounded-[28px] bg-bg-card p-5 sm:p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
    >
      {/* Header + Segmented Control with sliding pill */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h2
            id="chart-panel-title"
            className="text-[20px] font-semibold leading-tight text-ink"
          >
            Pertumbuhan Pengguna
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-muted">
            Akumulasi pertumbuhan akun relawan &amp; mitra terdaftar
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Pilih rentang waktu grafik pertumbuhan pengguna"
          className="relative grid w-full md:w-[270px] grid-cols-3 rounded-full bg-bg-inner p-1 border border-border-subtle"
        >
          {/* Sliding active green pill */}
          <span
            aria-hidden="true"
            style={{
              transform: `translateX(${activeTabIndex * 100}%)`,
            }}
            className="pointer-events-none absolute top-1 bottom-1 left-1 w-[calc((100%-8px)/3)] rounded-full bg-[#1E6B43] shadow-[0_1px_2px_rgba(0,0,0,0.1)] transition-transform duration-250 ease-[cubic-bezier(0.22,1,0.36,1)]"
          />

          {PERIODS.map((item, idx) => {
            const isActive = period === item;
            return (
              <button
                key={item}
                ref={(el) => {
                  tabRefs.current[idx] = el;
                }}
                type="button"
                role="tab"
                aria-selected={isActive}
                tabIndex={isActive ? 0 : -1}
                onClick={() => {
                  setPeriod(item);
                  setHoveredIndex(null);
                }}
                onPointerDown={onPointerDown}
                onKeyDown={(e) => handleTabKeyDown(e, idx)}
                className={`glass-interactive ${
                  isBlurring ? "glass-interactive--blurring" : ""
                } relative z-10 min-h-[38px] rounded-full px-3 py-1.5 text-xs sm:text-[13px] font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E6B43] transition-colors ${
                  isActive ? "text-white" : "text-muted hover:text-ink"
                }`}
              >
                <GlassRippleLayer
                  ripples={ripples}
                  onRemoveRipple={removeRipple}
                />
                <span className="glass-interactive-content relative z-10">
                  {item}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Inner Card */}
      <div className="theme-transition mt-5 rounded-[22px] bg-bg-inner p-4 sm:p-6 border border-border-subtle">
        {/* Legend */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between text-xs">
          <span className="font-semibold text-ink">{series.targetLabel}</span>
          <div className="flex flex-wrap items-center gap-4 text-muted">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span
                className="h-2.5 w-2.5 rounded-full bg-[#1E6B43] dark:bg-[#2E8B57]"
                aria-hidden="true"
              />
              {series.actualLegend}
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span
                className="h-2.5 w-2.5 rounded-full bg-[#9BF5A8]"
                aria-hidden="true"
              />
              {series.projectedLegend}
            </span>
          </div>
        </div>

        {/* SVG Chart */}
        <div className="relative mt-5">
          {activePoint ? (
            <div
              role="status"
              className="glass-surface-lg pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full rounded-xl px-3 py-2 text-[11px] text-ink whitespace-nowrap"
              style={{
                left: `${(activePoint.x / width) * 100}%`,
                top: `${Math.max((activePoint.y / height) * 100 - 4, 8)}%`,
              }}
            >
              <div className="font-bold text-[#1E6B43] dark:text-[#9BF5A8]">
                {activePoint.point.label}
              </div>
              <div>
                Riil:{" "}
                <strong>{formatNumberID(activePoint.point.actual)}</strong>
              </div>
              <div className="text-muted">
                Proyeksi: {formatNumberID(activePoint.point.projected)}
              </div>
            </div>
          ) : null}

          <svg
            key={period}
            viewBox={`0 0 ${width} ${height}`}
            role="img"
            aria-label={`Grafik pertumbuhan pengguna periode ${period}: ${series.points
              .map((p) => `${p.label} ${p.shortValue}`)
              .join(", ")}`}
            className="h-[190px] sm:h-[220px] w-full overflow-visible"
          >
            <defs>
              <linearGradient
                id={`growthAreaGrad-${period}`}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="0%" stopColor="#2E8B57" stopOpacity="0.24" />
                <stop offset="100%" stopColor="#2E8B57" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {[0.25, 0.55, 0.85].map((ratio) => {
              const y = topPad + plotHeight * ratio;
              return (
                <line
                  key={ratio}
                  x1="0"
                  y1={y}
                  x2={width}
                  y2={y}
                  stroke="var(--border-subtle)"
                  strokeWidth="1"
                />
              );
            })}

            <path d={areaPath} fill={`url(#growthAreaGrad-${period})`} />

            <path
              d={projectedPath}
              fill="none"
              stroke="#9BF5A8"
              strokeWidth="2.5"
              strokeDasharray="6 6"
              strokeLinecap="round"
            />

            <path
              d={actualPath}
              fill="none"
              stroke="#1E6B43"
              strokeWidth="3"
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeDasharray="1000"
              strokeDashoffset="1000"
              className="animate-chart-line"
            />

            {projectedCoords.map((c) => (
              <circle
                key={`proj-${c.point.label}`}
                cx={c.x}
                cy={c.y}
                r="3"
                fill="#9BF5A8"
              />
            ))}

            {actualCoords.map((c, idx) => {
              const isHovered = hoveredIndex === idx;
              return (
                <g
                  key={c.point.label}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredIndex(idx)}
                  onMouseLeave={() => setHoveredIndex(null)}
                  onClick={() =>
                    setHoveredIndex((prev) => (prev === idx ? null : idx))
                  }
                >
                  <circle
                    cx={c.x}
                    cy={c.y}
                    r="18"
                    fill="transparent"
                    tabIndex={0}
                    role="button"
                    aria-label={`${c.point.label}: ${formatNumberID(
                      c.point.actual
                    )} akun`}
                    onFocus={() => setHoveredIndex(idx)}
                    onBlur={() => setHoveredIndex(null)}
                  />
                  <circle
                    cx={c.x}
                    cy={c.y}
                    r={isHovered ? 7 : 5.5}
                    fill="var(--bg-inner)"
                    stroke="#1E6B43"
                    strokeWidth={isHovered ? 3.5 : 3}
                    className="transition-all duration-150"
                  />
                </g>
              );
            })}
          </svg>

          <div className="mt-2 grid grid-cols-6 text-center">
            {series.points.map((pt) => (
              <div key={pt.label} className="flex flex-col items-center">
                <span
                  className={`text-[11px] sm:text-xs font-semibold tabular-nums ${
                    pt.highlight
                      ? "text-[#1E6B43] dark:text-[#9BF5A8]"
                      : "text-ink"
                  }`}
                >
                  {pt.shortValue}
                </span>
                <span
                  className={`mt-0.5 text-[11px] sm:text-xs font-medium ${
                    pt.highlight
                      ? "font-bold text-[#1E6B43] dark:text-[#9BF5A8]"
                      : "text-muted"
                  }`}
                >
                  {pt.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
