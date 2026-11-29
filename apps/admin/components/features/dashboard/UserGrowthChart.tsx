"use client";

import React, { useMemo, useState } from "react";
import {
  USER_GROWTH_SERIES,
  formatNumberID,
  type ChartPeriod,
} from "@/lib/dashboard-data";
import { useGlassRipple } from "@/hooks/useGlassRipple";
import { GlassRippleLayer } from "@/components/ui/GlassRippleLayer";

const PERIODS: ChartPeriod[] = ["Mingguan", "Bulanan", "Tahunan"];

interface SegmentedTabProps {
  period: ChartPeriod;
  isActive: boolean;
  onSelect: (period: ChartPeriod) => void;
}

function SegmentedTab({ period, isActive, onSelect }: SegmentedTabProps) {
  const { ripples, isBlurring, onPointerDown, onKeyDown } = useGlassRipple({
    tone: isActive ? "dark" : "light",
  });

  return (
    <button
      type="button"
      role="tab"
      aria-selected={isActive}
      onClick={() => onSelect(period)}
      onPointerDown={onPointerDown}
      onKeyDown={onKeyDown}
      className={`glass-interactive ${
        isBlurring ? "glass-interactive--blurring" : ""
      } flex-1 md:flex-initial min-h-[38px] px-4 py-1.5 rounded-full text-xs sm:text-[13px] font-semibold cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1E6B43] ${
        isActive
          ? "bg-[#1E6B43] text-white shadow-[0_1px_2px_rgba(0,0,0,0.08)]"
          : "text-[#6B6B6B] hover:text-[#111111] hover:bg-black/[0.04]"
      }`}
    >
      <GlassRippleLayer ripples={ripples} />
      <span className="glass-interactive-content relative z-10">{period}</span>
    </button>
  );
}

export function UserGrowthChart() {
  const [period, setPeriod] = useState<ChartPeriod>("Bulanan");
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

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
          .map((c, idx) => `${idx === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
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

  return (
    <section
      aria-labelledby="chart-panel-title"
      className="rounded-[28px] bg-[#F5F5F5] p-5 sm:p-6 shadow-[0_1px_2px_rgba(0,0,0,0.04)]"
    >
      {/* Header + Segmented Control */}
      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h2
            id="chart-panel-title"
            className="text-[20px] font-semibold leading-tight text-[#111111]"
          >
            Pertumbuhan Pengguna
          </h2>
          <p className="mt-1 text-xs sm:text-sm text-[#6B6B6B]">
            Akumulasi pertumbuhan akun relawan &amp; mitra terdaftar
          </p>
        </div>

        <div
          role="tablist"
          aria-label="Pilih rentang waktu grafik pertumbuhan pengguna"
          className="inline-flex w-full md:w-auto items-center rounded-full bg-white p-1 border border-[#EAEAEA]"
        >
          {PERIODS.map((item) => (
            <SegmentedTab
              key={item}
              period={item}
              isActive={period === item}
              onSelect={(p) => {
                setPeriod(p);
                setHoveredIndex(null);
              }}
            />
          ))}
        </div>
      </div>

      {/* Inner White Card */}
      <div className="mt-5 rounded-[22px] bg-white p-4 sm:p-6 border border-[#EAEAEA]/70">
        {/* Legend */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between text-xs">
          <span className="font-semibold text-[#111111]">
            {series.targetLabel}
          </span>
          <div className="flex flex-wrap items-center gap-4 text-[#6B6B6B]">
            <span className="inline-flex items-center gap-1.5 font-medium">
              <span
                className="h-2.5 w-2.5 rounded-full bg-[#1E6B43]"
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
              className="pointer-events-none absolute z-20 -translate-x-1/2 -translate-y-full rounded-xl bg-[#111111] px-3 py-2 text-[11px] text-white shadow-lg whitespace-nowrap"
              style={{
                left: `${(activePoint.x / width) * 100}%`,
                top: `${Math.max((activePoint.y / height) * 100 - 4, 8)}%`,
              }}
            >
              <div className="font-semibold text-[#9BF5A8]">
                {activePoint.point.label}
              </div>
              <div>
                Riil: <strong>{formatNumberID(activePoint.point.actual)}</strong>
              </div>
              <div className="text-white/80">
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
                <stop offset="0%" stopColor="#2E8B57" stopOpacity="0.22" />
                <stop offset="100%" stopColor="#2E8B57" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {/* 3 thin horizontal grid lines */}
            {[0.25, 0.55, 0.85].map((ratio) => {
              const y = topPad + plotHeight * ratio;
              return (
                <line
                  key={ratio}
                  x1="0"
                  y1={y}
                  x2={width}
                  y2={y}
                  stroke="#EAEAEA"
                  strokeWidth="1"
                />
              );
            })}

            {/* Area fill under actual curve */}
            <path d={areaPath} fill={`url(#growthAreaGrad-${period})`} />

            {/* Dashed mint projection line */}
            <path
              d={projectedPath}
              fill="none"
              stroke="#9BF5A8"
              strokeWidth="2.5"
              strokeDasharray="6 6"
              strokeLinecap="round"
            />

            {/* Solid green actual line with draw animation */}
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

            {/* Projected subtle dots */}
            {projectedCoords.map((c) => (
              <circle
                key={`proj-${c.point.label}`}
                cx={c.x}
                cy={c.y}
                r="3"
                fill="#9BF5A8"
              />
            ))}

            {/* Actual interactive markers */}
            {actualCoords.map((c, idx) => {
              const isHovered = hoveredIndex === idx;
              return (
                <g
                  key={c.point.label}
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredIndex(idx)}
                  onMouseLeave={() => setHoveredIndex(null)}
                >
                  {/* Larger invisible hit target */}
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
                    fill="#FFFFFF"
                    stroke="#1E6B43"
                    strokeWidth={isHovered ? 3.5 : 3}
                    className="transition-all duration-150"
                  />
                </g>
              );
            })}
          </svg>

          {/* X-axis values and month labels aligned 1:1 with SVG points */}
          <div className="mt-2 grid grid-cols-6 text-center">
            {series.points.map((pt) => (
              <div key={pt.label} className="flex flex-col items-center">
                <span
                  className={`text-[11px] sm:text-xs font-semibold tabular-nums ${
                    pt.highlight ? "text-[#1E6B43]" : "text-[#111111]"
                  }`}
                >
                  {pt.shortValue}
                </span>
                <span
                  className={`mt-0.5 text-[11px] sm:text-xs font-medium ${
                    pt.highlight ? "font-bold text-[#1E6B43]" : "text-[#6B6B6B]"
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
