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
  const height = 185;
  const topPad = 18;
  const bottomPad = 10;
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
      className="theme-transition rounded-[18px] bg-[var(--bg-card)] border border-[var(--border)] p-4 sm:p-[18px] shadow-[0_1px_2px_rgba(16,24,40,0.04)]"
    >
      {/* Header + Segmented Control (no border!) */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h2
            id="chart-panel-title"
            className="text-[15px] font-semibold leading-tight text-ink"
          >
            Pertumbuhan Pengguna
          </h2>
          <p className="mt-0.5 text-[12px] text-muted">
            Akumulasi pertumbuhan akun relawan &amp; mitra terdaftar
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Pilih rentang waktu grafik pertumbuhan pengguna"
          className="relative grid h-[34px] w-full md:w-[238px] grid-cols-3 rounded-full bg-[var(--bg-soft)] p-[3px]"
        >
          <span
            aria-hidden="true"
            style={{
              transform: `translateX(${activeTabIndex * 100}%)`,
            }}
            className="pointer-events-none absolute top-[3px] bottom-[3px] left-[3px] w-[calc((100%-6px)/3)] rounded-full bg-[#1E6B43] shadow-[0_1px_2px_rgba(0,0,0,0.08)] transition-transform duration-250 ease-[cubic-bezier(0.22,1,0.36,1)]"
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
                } relative z-10 h-full rounded-full px-2.5 text-[12px] font-semibold cursor-pointer transition-colors ${
                  isActive
                    ? "text-white"
                    : "text-[var(--text-2)] hover:text-ink"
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

      {/* Inner Plot Card (subtle border, no black) */}
      <div className="theme-transition mt-3.5 rounded-[14px] bg-bg-inner p-3.5 border border-[var(--border)]">
        <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between text-[11px]">
          <span className="font-semibold text-ink">{series.targetLabel}</span>
          <div className="flex flex-wrap items-center gap-3 text-muted">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span
                className="h-2 w-2 rounded-full bg-[#1E6B43]"
                aria-hidden="true"
              />
              {series.actualLegend}
            </span>
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span
                className="h-2 w-2 rounded-full bg-[#9BF5A8]"
                aria-hidden="true"
              />
              {series.projectedLegend}
            </span>
          </div>
        </div>

        {/* SVG Chart */}
        <div className="relative mt-2.5">
          {activePoint ? (
            <div
              role="status"
              className="glass-surface-lg pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full rounded-xl px-2.5 py-1.5 text-[11px] text-ink whitespace-nowrap"
              style={{
                left: `${(activePoint.x / width) * 100}%`,
                top: `${Math.max((activePoint.y / height) * 100 - 4, 8)}%`,
              }}
            >
              <div className="font-bold text-[#1E6B43]">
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
            className="h-[190px] sm:h-[205px] w-full overflow-visible"
          >
            <defs>
              <linearGradient
                id={`growthAreaGrad-${period}`}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="0%" stopColor="#2E8B57" stopOpacity="0.20" />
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
                  stroke="var(--border)"
                  strokeDasharray="3 3"
                  strokeWidth="1"
                />
              );
            })}

            <path
              d={areaPath}
              fill={`url(#growthAreaGrad-${period})`}
              className="admin-area-fade"
            />

            <path
              d={projectedPath}
              fill="none"
              stroke="#9BF5A8"
              strokeWidth="2"
              strokeDasharray="5 5"
              strokeLinecap="round"
            />

            <path
              d={actualPath}
              fill="none"
              stroke="#1E6B43"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="admin-chart-line"
            />

            {projectedCoords.map((c) => (
              <circle
                key={`proj-${c.point.label}`}
                cx={c.x}
                cy={c.y}
                r="2.5"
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
                    r="16"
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
                    r={isHovered ? 6 : 4.5}
                    fill="var(--bg-inner)"
                    stroke="#1E6B43"
                    strokeWidth={isHovered ? 3 : 2.5}
                    className="transition-all duration-150"
                  />
                </g>
              );
            })}
          </svg>

          <div className="mt-1 grid grid-cols-6 text-center">
            {series.points.map((pt) => (
              <div key={pt.label} className="flex flex-col items-center">
                <span
                  className={`text-[11px] font-semibold tabular-nums ${
                    pt.highlight ? "text-[#1E6B43]" : "text-ink"
                  }`}
                >
                  {pt.shortValue}
                </span>
                <span
                  className={`text-[11px] font-medium ${
                    pt.highlight ? "font-bold text-[#1E6B43]" : "text-muted"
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
