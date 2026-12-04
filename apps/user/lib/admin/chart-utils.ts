import type { GrowthPoint } from "@/lib/admin/dashboard-data";

export interface ChartDomain {
  start: number; // fractional index [0 .. count-1]
  end: number;   // fractional index [0 .. count-1]
}

export function clampDomain(
  domain: ChartDomain,
  count: number,
  minSpan = 1.5
): ChartDomain {
  const maxIdx = Math.max(1, count - 1);
  let span = Math.max(minSpan, Math.min(maxIdx, domain.end - domain.start));
  let start = domain.start;
  let end = start + span;

  if (start < 0) {
    start = 0;
    end = span;
  }
  if (end > maxIdx) {
    end = maxIdx;
    start = Math.max(0, end - span);
  }
  span = end - start;
  if (span < minSpan && maxIdx >= minSpan) {
    end = Math.min(maxIdx, start + minSpan);
  }
  return { start, end };
}

export function zoomDomainAround(
  domain: ChartDomain,
  factor: number,
  anchorRatio: number,
  count: number,
  minSpan = 1.5
): ChartDomain {
  const span = domain.end - domain.start;
  const anchorVal = domain.start + span * Math.max(0, Math.min(1, anchorRatio));
  const nextSpan = Math.max(minSpan, Math.min(count - 1, span * factor));
  const nextStart = anchorVal - nextSpan * anchorRatio;
  return clampDomain(
    { start: nextStart, end: nextStart + nextSpan },
    count,
    minSpan
  );
}

export function computeTooltipPlacement(
  px: number,
  py: number,
  containerWidth: number,
  tooltipWidth = 172
): { left: number; top: number; flipLeft: boolean } {
  const flipLeft = px + tooltipWidth + 16 > containerWidth;
  const left = flipLeft ? Math.max(8, px - tooltipWidth - 12) : px + 12;
  const top = Math.max(8, py - 24);
  return { left, top, flipLeft };
}

export function interpolateSeriesPoints(
  fromPoints: GrowthPoint[],
  toPoints: GrowthPoint[],
  t: number
): GrowthPoint[] {
  const clamped = Math.max(0, Math.min(1, t));
  return toPoints.map((toPt, i) => {
    const fromPt = fromPoints[i] ?? toPt;
    return {
      ...toPt,
      actual: Math.round(fromPt.actual + (toPt.actual - fromPt.actual) * clamped),
      projected: Math.round(
        fromPt.projected + (toPt.projected - fromPt.projected) * clamped
      ),
    };
  });
}

export function getYAxisTicks(maxScale: number): number[] {
  if (maxScale <= 2000) return [0, 500, 1000, 1500];
  if (maxScale <= 15000) return [0, 5000, 10000, 15000];
  return [0, 5000, 10000, 15000, 20000];
}

export function formatShortTick(value: number): string {
  if (value === 0) return "0";
  if (value >= 1000) return `${value / 1000}k`;
  return String(value);
}
