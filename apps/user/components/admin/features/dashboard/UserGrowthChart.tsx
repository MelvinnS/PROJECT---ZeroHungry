"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Minus, Plus, RotateCcw } from "lucide-react";
import {
  USER_GROWTH_SERIES,
  formatNumberID,
  type ChartPeriod,
  type GrowthPoint,
} from "@/lib/admin/dashboard-data";
import {
  clampDomain,
  computeTooltipPlacement,
  formatShortTick,
  getYAxisTicks,
  interpolateSeriesPoints,
  zoomDomainAround,
  type ChartDomain,
} from "@/lib/admin/chart-utils";
import { useGlassRipple } from "@/hooks/useGlassRipple";
import { GlassRippleLayer } from "@/components/admin/ui/GlassRippleLayer";
import { GlassButton } from "@/components/admin/ui/GlassButton";
import { useAdminStore } from "@/lib/admin/admin-store";

const PERIODS: ChartPeriod[] = ["Mingguan", "Bulanan", "Tahunan"];

export function UserGrowthChart({
  onSelectPoint,
}: {
  onSelectPoint?: (point: GrowthPoint, period: ChartPeriod) => void;
}) {
  const { theme, globalPeriod } = useAdminStore();
  const [prevGlobalPeriod, setPrevGlobalPeriod] = useState(globalPeriod);
  const [period, setPeriod] = useState<ChartPeriod>("Bulanan");
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);
  const [showActual, setShowActual] = useState(true);
  const [showProjected, setShowProjected] = useState(true);

  const series = USER_GROWTH_SERIES[period];
  const [points, setPoints] = useState<GrowthPoint[]>(series.points);
  const [domain, setDomain] = useState<ChartDomain>({
    start: 0,
    end: series.points.length - 1,
  });
  const [customProjections, setCustomProjections] = useState<
    Record<number, number>
  >({});

  if (globalPeriod !== prevGlobalPeriod) {
    const mapped: ChartPeriod =
      globalPeriod === "7d"
        ? "Mingguan"
        : globalPeriod === "30d"
        ? "Bulanan"
        : "Tahunan";
    const nextPts = USER_GROWTH_SERIES[mapped].points;
    setPrevGlobalPeriod(globalPeriod);
    setPeriod(mapped);
    setPoints(nextPts);
    setDomain({ start: 0, end: nextPts.length - 1 });
    setCustomProjections({});
  }

  const [isPanning, setIsPanning] = useState(false);
  const [draggingProjIdx, setDraggingProjIdx] = useState<number | null>(null);
  const [containerWidth, setContainerWidth] = useState(640);
  const [ctrlZoomHint, setCtrlZoomHint] = useState(false);

  const chartBoxRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const panStartRef = useRef<{ x: number; domain: ChartDomain } | null>(null);
  const velocityRef = useRef(0);
  const lastMoveXRef = useRef(0);
  const morphRafRef = useRef<number>(0);

  const { ripples, isBlurring, removeRipple, onPointerDown, onKeyDown } =
    useGlassRipple({ tone: "light" });

  // ResizeObserver for responsive SVG coordinate width
  useEffect(() => {
    const el = chartBoxRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        if (entry.contentRect.width > 0) {
          setContainerWidth(Math.round(entry.contentRect.width));
        }
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Smooth 500ms morphing between datasets when period changes
  useEffect(() => {
    const target = USER_GROWTH_SERIES[period].points;
    const startPts = points;

    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduced) {
      const raf = window.requestAnimationFrame(() => setPoints(target));
      return () => window.cancelAnimationFrame(raf);
    }

    const startTime = performance.now();
    const duration = 500;
    const step = (now: number) => {
      const elapsed = now - startTime;
      const p = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setPoints(interpolateSeriesPoints(startPts, target, eased));
      if (p < 1) {
        morphRafRef.current = window.requestAnimationFrame(step);
      }
    };
    morphRafRef.current = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(morphRafRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [period]);

  const effectivePoints = useMemo(
    () =>
      points.map((pt, idx) =>
        customProjections[idx] !== undefined
          ? { ...pt, projected: customProjections[idx] }
          : pt
      ),
    [points, customProjections]
  );

  const padLeft = 36;
  const padRight = 16;
  const topPad = 18;
  const bottomPad = 24;
  const svgHeight = 220;
  const plotW = Math.max(240, containerWidth - padLeft - padRight);
  const plotH = svgHeight - topPad - bottomPad;

  const span = Math.max(0.5, domain.end - domain.start);
  const toX = (idx: number) => padLeft + ((idx - domain.start) / span) * plotW;
  const toY = (val: number) =>
    topPad + plotH - (Math.max(0, val) / series.maxScale) * plotH;

  const actualCoords = effectivePoints.map((pt, i) => ({
    x: toX(i),
    y: toY(pt.actual),
    pt,
    idx: i,
  }));
  const projCoords = effectivePoints.map((pt, i) => ({
    x: toX(i),
    y: toY(pt.projected),
    pt,
    idx: i,
  }));

  const buildLine = (coords: { x: number; y: number }[]) =>
    coords
      .map((c, idx) => `${idx === 0 ? "M" : "L"} ${c.x.toFixed(1)} ${c.y.toFixed(1)}`)
      .join(" ");

  const actualPath = buildLine(actualCoords);
  const projPath = buildLine(projCoords);
  const areaPath =
    actualCoords.length > 0
      ? `${actualPath} L ${actualCoords[actualCoords.length - 1].x.toFixed(
          1
        )} ${(topPad + plotH).toFixed(1)} L ${actualCoords[0].x.toFixed(1)} ${(
          topPad + plotH
        ).toFixed(1)} Z`
      : "";

  const yTicks = getYAxisTicks(series.maxScale);
  const targetLineY =
    series.maxScale >= 15000 ? toY(15000) : toY(series.maxScale * 0.9);

  // Pan & Drag Projection handlers
  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (draggingProjIdx !== null) return;
    setIsPanning(true);
    panStartRef.current = { x: e.clientX, domain };
    lastMoveXRef.current = e.clientX;
    velocityRef.current = 0;
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const svgRect = svgRef.current?.getBoundingClientRect();
    if (!svgRect) return;

    if (draggingProjIdx !== null) {
      const relY = e.clientY - svgRect.top;
      const ratio = 1 - (relY - topPad) / plotH;
      const newVal = Math.max(
        0,
        Math.min(series.maxScale, Math.round(ratio * series.maxScale))
      );
      setCustomProjections((prev) => ({ ...prev, [draggingProjIdx]: newVal }));
      setHoveredIndex(draggingProjIdx);
      return;
    }

    if (isPanning && panStartRef.current) {
      const dx = e.clientX - panStartRef.current.x;
      velocityRef.current = e.clientX - lastMoveXRef.current;
      lastMoveXRef.current = e.clientX;
      const deltaIdx = -(dx / plotW) * (panStartRef.current.domain.end - panStartRef.current.domain.start);
      setDomain(
        clampDomain(
          {
            start: panStartRef.current.domain.start + deltaIdx,
            end: panStartRef.current.domain.end + deltaIdx,
          },
          effectivePoints.length
        )
      );
      return;
    }

    // Nearest point for crosshair + hover tooltip
    const relX = e.clientX - svgRect.left;
    let nearestIdx = 0;
    let minDist = Infinity;
    actualCoords.forEach((c, i) => {
      const d = Math.abs(c.x - relX);
      if (d < minDist) {
        minDist = d;
        nearestIdx = i;
      }
    });
    setHoveredIndex(nearestIdx);
  };

  const handlePointerUp = () => {
    setDraggingProjIdx(null);
    if (!isPanning) return;
    setIsPanning(false);
    panStartRef.current = null;

    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduced && Math.abs(velocityRef.current) > 2) {
      let v = velocityRef.current;
      const glide = () => {
        v *= 0.9;
        if (Math.abs(v) < 0.4) return;
        setDomain((prev) =>
          clampDomain(
            {
              start: prev.start - (v / plotW) * (prev.end - prev.start),
              end: prev.end - (v / plotW) * (prev.end - prev.start),
            },
            effectivePoints.length
          )
        );
        window.requestAnimationFrame(glide);
      };
      window.requestAnimationFrame(glide);
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!e.ctrlKey && !e.metaKey) {
      setCtrlZoomHint(true);
      window.setTimeout(() => setCtrlZoomHint(false), 1400);
      return;
    }
    e.preventDefault();
    const rect = svgRef.current?.getBoundingClientRect();
    const ratio = rect ? (e.clientX - rect.left - padLeft) / plotW : 0.5;
    const factor = e.deltaY > 0 ? 1.18 : 0.84;
    setDomain((prev) =>
      zoomDomainAround(prev, factor, ratio, effectivePoints.length)
    );
  };

  const activePoint =
    hoveredIndex !== null ? actualCoords[hoveredIndex] : null;
  const activeProjVal =
    hoveredIndex !== null ? projCoords[hoveredIndex]?.pt.projected ?? 0 : 0;
  const tooltipPos = activePoint
    ? computeTooltipPlacement(activePoint.x, activePoint.y, containerWidth)
    : null;

  const lineColor = theme === "dark" ? "#3FB57A" : "#1E6B43";
  const latestProjected =
    effectivePoints[effectivePoints.length - 1]?.projected ?? 0;

  return (
    <section
      aria-labelledby="chart-panel-title"
      className="theme-transition rounded-[18px] bg-[var(--bg-card)] border border-[var(--border)] p-4 sm:p-[18px] shadow-[0_1px_2px_rgba(16,24,40,0.04)]"
    >
      {/* Header + Segmented Control */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h2
            id="chart-panel-title"
            className="text-[15px] font-semibold leading-tight text-ink"
          >
            Pertumbuhan Pengguna
          </h2>
          <p className="mt-0.5 text-[12px] text-muted">
            Geser, zoom, atau drag titik proyeksi untuk simulasi target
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
              transform: `translateX(${PERIODS.indexOf(period) * 100}%)`,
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
                  setCustomProjections({});
                  setDomain({
                    start: 0,
                    end: USER_GROWTH_SERIES[item].points.length - 1,
                  });
                  setHoveredIndex(null);
                }}
                onPointerDown={onPointerDown}
                onKeyDown={onKeyDown}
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

      {/* Inner Plot Card */}
      <div className="theme-transition mt-3.5 rounded-[14px] bg-bg-inner p-3.5 border border-[var(--border)]">
        {/* Legend + Zoom Controls */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setShowActual((v) => !v)}
              className={`inline-flex items-center gap-1.5 font-medium cursor-pointer transition-opacity ${
                showActual ? "opacity-100 text-ink" : "opacity-40 text-muted"
              }`}
            >
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: lineColor }}
                aria-hidden="true"
              />
              {series.actualLegend}
            </button>

            <button
              type="button"
              onClick={() => setShowProjected((v) => !v)}
              className={`inline-flex items-center gap-1.5 font-medium cursor-pointer transition-opacity ${
                showProjected ? "opacity-100 text-ink" : "opacity-40 text-muted"
              }`}
            >
              <span
                className="h-2 w-2 rounded-full bg-[#9BF5A8]"
                aria-hidden="true"
              />
              Tren Proyeksi ({formatNumberID(latestProjected)})
            </button>
          </div>

          <div className="flex items-center gap-1">
            {Object.keys(customProjections).length > 0 ? (
              <GlassButton
                variant="ghost"
                onClick={() => setCustomProjections({})}
                className="h-[26px] px-2 text-[11px] text-[#1E6B43]"
              >
                Reset Proyeksi
              </GlassButton>
            ) : null}
            <GlassButton
              variant="icon"
              onClick={() =>
                setDomain((d) =>
                  zoomDomainAround(d, 0.8, 0.5, effectivePoints.length)
                )
              }
              aria-label="Zoom in grafik"
              className="h-[26px] w-[26px]"
            >
              <Plus className="h-3 w-3" />
            </GlassButton>
            <GlassButton
              variant="icon"
              onClick={() =>
                setDomain((d) =>
                  zoomDomainAround(d, 1.25, 0.5, effectivePoints.length)
                )
              }
              aria-label="Zoom out grafik"
              className="h-[26px] w-[26px]"
            >
              <Minus className="h-3 w-3" />
            </GlassButton>
            <GlassButton
              variant="icon"
              onClick={() =>
                setDomain({ start: 0, end: effectivePoints.length - 1 })
              }
              aria-label="Reset zoom grafik"
              className="h-[26px] w-[26px]"
            >
              <RotateCcw className="h-3 w-3" />
            </GlassButton>
          </div>
        </div>

        {/* SVG Chart Container */}
        <div
          ref={chartBoxRef}
          onWheel={handleWheel}
          className="relative mt-2.5 select-none"
          style={{ touchAction: "pan-y" }}
        >
          {ctrlZoomHint ? (
            <div className="pointer-events-none absolute top-2 right-2 z-20 rounded-full bg-bg-inner border border-[var(--border)] px-2.5 py-1 text-[10px] font-semibold text-ink shadow-sm">
              Gunakan Ctrl + scroll untuk zoom
            </div>
          ) : null}

          {activePoint && tooltipPos ? (
            <div
              role="status"
              style={{ left: tooltipPos.left, top: tooltipPos.top }}
              className="pointer-events-none absolute z-20 w-[172px] rounded-[12px] bg-white/[0.98] dark:bg-[#1B2420]/[0.98] border border-[var(--border)] p-2.5 text-[11px] text-ink shadow-[0_8px_24px_rgba(16,24,20,0.14)]"
            >
              <div className="flex items-center justify-between font-bold text-[#1E6B43] dark:text-[#9BF5A8]">
                <span>{activePoint.pt.label}</span>
                <span>
                  {Math.round(
                    (activePoint.pt.actual / Math.max(1, series.maxScale)) * 100
                  )}
                  % target
                </span>
              </div>
              <div className="mt-1 flex justify-between">
                <span className="text-muted">Riil</span>
                <strong>{formatNumberID(activePoint.pt.actual)}</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-muted">Proyeksi</span>
                <strong>{formatNumberID(activeProjVal)}</strong>
              </div>
              <div className="flex justify-between border-t border-[var(--border)] mt-1 pt-1">
                <span className="text-muted">Selisih</span>
                <span className="font-semibold">
                  {activeProjVal - activePoint.pt.actual >= 0 ? "+" : ""}
                  {formatNumberID(activeProjVal - activePoint.pt.actual)}
                </span>
              </div>
            </div>
          ) : null}

          <svg
            ref={svgRef}
            width="100%"
            height={svgHeight}
            viewBox={`0 0 ${containerWidth} ${svgHeight}`}
            role="img"
            tabIndex={0}
            aria-label={`Grafik interaktif pertumbuhan pengguna periode ${period}`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={() => {
              handlePointerUp();
              setHoveredIndex(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight") {
                e.preventDefault();
                setHoveredIndex((prev) =>
                  prev === null ? 0 : Math.min(effectivePoints.length - 1, prev + 1)
                );
              } else if (e.key === "ArrowLeft") {
                e.preventDefault();
                setHoveredIndex((prev) =>
                  prev === null ? 0 : Math.max(0, prev - 1)
                );
              } else if (e.key === "+" || e.key === "=") {
                setDomain((d) =>
                  zoomDomainAround(d, 0.8, 0.5, effectivePoints.length)
                );
              } else if (e.key === "-") {
                setDomain((d) =>
                  zoomDomainAround(d, 1.25, 0.5, effectivePoints.length)
                );
              } else if (e.key === "Home") {
                setHoveredIndex(0);
              } else if (e.key === "End") {
                setHoveredIndex(effectivePoints.length - 1);
              } else if (e.key === "Escape") {
                setDomain({ start: 0, end: effectivePoints.length - 1 });
                setHoveredIndex(null);
              }
            }}
            className={`h-[180px] sm:h-[220px] w-full overflow-hidden ${
              isPanning ? "cursor-grabbing" : "cursor-grab"
            }`}
          >
            <defs>
              <linearGradient
                id={`growthAreaGrad-${period}`}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="0%" stopColor={lineColor} stopOpacity="0.22" />
                <stop offset="100%" stopColor={lineColor} stopOpacity="0.0" />
              </linearGradient>
              <clipPath id="chart-plot-clip">
                <rect x={padLeft} y={topPad - 8} width={plotW} height={plotH + 16} />
              </clipPath>
            </defs>

            {/* Y-axis ticks & grid */}
            {yTicks.map((tick) => {
              const y = toY(tick);
              return (
                <g key={tick}>
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={padLeft + plotW}
                    y2={y}
                    stroke="var(--border)"
                    strokeDasharray="3 3"
                    strokeWidth="1"
                  />
                  <text
                    x={padLeft - 6}
                    y={y + 3}
                    textAnchor="end"
                    fontSize="10"
                    fill="var(--muted)"
                  >
                    {formatShortTick(tick)}
                  </text>
                </g>
              );
            })}

            {/* Target Kuartal Dashed Line */}
            <line
              x1={padLeft}
              y1={targetLineY}
              x2={padLeft + plotW}
              y2={targetLineY}
              stroke="#1E6B43"
              strokeDasharray="4 4"
              strokeOpacity="0.45"
              strokeWidth="1"
            />

            {/* Vertical Hover Crosshair */}
            {activePoint ? (
              <line
                x1={activePoint.x}
                y1={topPad}
                x2={activePoint.x}
                y2={topPad + plotH}
                stroke={lineColor}
                strokeDasharray="3 3"
                strokeOpacity="0.55"
              />
            ) : null}

            <g clipPath="url(#chart-plot-clip)">
              {showActual ? (
                <>
                  <path
                    d={areaPath}
                    fill={`url(#growthAreaGrad-${period})`}
                    className="admin-area-fade"
                  />
                  <path
                    d={actualPath}
                    fill="none"
                    stroke={lineColor}
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    className="admin-chart-line"
                  />
                </>
              ) : null}

              {showProjected ? (
                <path
                  d={projPath}
                  fill="none"
                  stroke="#9BF5A8"
                  strokeWidth="2"
                  strokeDasharray="5 5"
                  strokeLinecap="round"
                />
              ) : null}

              {/* Draggable Projection Points */}
              {showProjected &&
                projCoords.map((c) => (
                  <circle
                    key={`proj-${c.idx}`}
                    cx={c.x}
                    cy={c.y}
                    r={draggingProjIdx === c.idx ? 6 : 4.5}
                    fill="#9BF5A8"
                    stroke="#1E6B43"
                    strokeWidth="1.5"
                    className="cursor-ns-resize"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      setDraggingProjIdx(c.idx);
                    }}
                  />
                ))}

              {/* Actual Points */}
              {showActual &&
                actualCoords.map((c) => (
                  <circle
                    key={`act-${c.idx}`}
                    cx={c.x}
                    cy={c.y}
                    r={hoveredIndex === c.idx ? 6.5 : 4.5}
                    fill="var(--bg-inner)"
                    stroke={lineColor}
                    strokeWidth={hoveredIndex === c.idx ? 3 : 2.5}
                    className="cursor-pointer transition-all duration-150"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectPoint?.(c.pt, period);
                    }}
                  />
                ))}
            </g>

            {/* X-axis Labels (auto-skip if zoomed tightly) */}
            {actualCoords.map((c) => {
              if (c.x < padLeft - 8 || c.x > padLeft + plotW + 8) return null;
              return (
                <text
                  key={`xlabel-${c.idx}`}
                  x={c.x}
                  y={svgHeight - 6}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight={c.pt.highlight ? "700" : "500"}
                  fill={c.pt.highlight ? lineColor : "var(--muted)"}
                >
                  {c.pt.label}
                </text>
              );
            })}
          </svg>

          {/* Mini Range Brush Selector */}
          <div className="mt-2 flex items-center gap-2 text-[10px] text-muted">
            <span className="whitespace-nowrap">Rentang:</span>
            <input
              type="range"
              min={0}
              max={Math.max(0, effectivePoints.length - 2)}
              step={0.1}
              value={domain.start}
              aria-label="Geser awal rentang grafik"
              onChange={(e) => {
                const nextStart = Number(e.target.value);
                const curSpan = domain.end - domain.start;
                setDomain(
                  clampDomain(
                    { start: nextStart, end: nextStart + curSpan },
                    effectivePoints.length
                  )
                );
              }}
              className="h-1.5 flex-1 accent-[#1E6B43] cursor-pointer"
            />
            <span className="tabular-nums whitespace-nowrap">
              {effectivePoints[Math.round(domain.start)]?.label} &ndash;{" "}
              {effectivePoints[Math.round(domain.end)]?.label}
            </span>
          </div>

          {/* Screen-reader accessible data table */}
          <table className="sr-only">
            <caption>Data Pertumbuhan Pengguna ({period})</caption>
            <thead>
              <tr>
                <th>Periode</th>
                <th>Riil</th>
                <th>Proyeksi</th>
              </tr>
            </thead>
            <tbody>
              {effectivePoints.map((pt) => (
                <tr key={pt.label}>
                  <td>{pt.label}</td>
                  <td>{formatNumberID(pt.actual)}</td>
                  <td>{formatNumberID(pt.projected)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
