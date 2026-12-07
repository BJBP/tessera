/**
 * Chart geometry (pure): bars, line points and pie slices for a box measured in CSS pixels. No DOM and no React,
 * so the drawing rules can be tested. The component draws an <svg> of the real measured size (no scaled viewBox),
 * which keeps the text at 11 px.
 */

export interface Point {
  label: string;
  value: number;
}

export const CHART_KINDS = ['bar', 'line', 'pie'] as const;
export type ChartKind = (typeof CHART_KINDS)[number];

/** Slice and series colours, in order. */
export const CHART_PALETTE = ['#38bdf8', '#f59e0b', '#34d399', '#f472b6', '#a78bfa', '#fb7185'] as const;

/** A pie card at least this wide puts its legend at the side; a narrower one puts it below. */
export const SIDE_LEGEND_MIN_WIDTH = 300;
/** Height of one legend row, in pixels. */
export const LEGEND_ROW_HEIGHT = 16;

/** Room above the plot for the value written over the tallest bar or point (11 px text). */
const TOP_PAD = 20;
const LABEL_SPACE = 24;

/** True when the pie legend goes at the side of the pie. */
export function legendOnSide(width: number): boolean {
  return width >= SIDE_LEGEND_MIN_WIDTH;
}

function maxValue(points: Point[]): number {
  return Math.max(0, ...points.map((p) => p.value));
}

export interface BarRect {
  x: number;
  y: number;
  width: number;
  height: number;
  label: string;
  value: number;
}

/** One bar per point, evenly spaced; the tallest value reaches the top of the plot. */
export function barRects(points: Point[], width: number, height: number): BarRect[] {
  if (points.length === 0) return [];
  const plotHeight = Math.max(0, height - TOP_PAD - LABEL_SPACE);
  const max = maxValue(points);
  const slot = width / points.length;
  const barWidth = slot * 0.6;
  return points.map((p, i) => {
    const h = max > 0 && p.value > 0 ? (p.value / max) * plotHeight : 0;
    return {
      x: i * slot + (slot - barWidth) / 2,
      y: TOP_PAD + plotHeight - h,
      width: barWidth,
      height: h,
      label: p.label,
      value: p.value,
    };
  });
}

export interface LinePoint {
  x: number;
  y: number;
  label: string;
  value: number;
}

/** Points of a line chart, centred in their slot; the highest value sits at the top of the plot. */
export function linePoints(points: Point[], width: number, height: number): LinePoint[] {
  if (points.length === 0) return [];
  const plotHeight = Math.max(0, height - TOP_PAD - LABEL_SPACE);
  const max = maxValue(points);
  const slot = width / points.length;
  return points.map((p, i) => {
    const ratio = max > 0 ? Math.max(0, p.value) / max : 0;
    return {
      x: i * slot + slot / 2,
      y: TOP_PAD + plotHeight - ratio * plotHeight,
      label: p.label,
      value: p.value,
    };
  });
}

export interface PieSlice {
  label: string;
  value: number;
  /** Share of the total, 0 to 1. */
  share: number;
  /** Start and end angles in radians, clockwise from the top. */
  start: number;
  end: number;
  color: string;
}

/** Slices that cover the full circle, clockwise from 12 o'clock. Zero or negative values get no slice. */
export function pieSlices(points: Point[]): PieSlice[] {
  const positive = points.map((p) => Math.max(0, p.value));
  const total = positive.reduce((sum, v) => sum + v, 0);
  if (total <= 0) return [];
  let angle = -Math.PI / 2;
  return points.map((p, i) => {
    const share = positive[i]! / total;
    const start = angle;
    angle += share * Math.PI * 2;
    return {
      label: p.label,
      value: p.value,
      share,
      start,
      end: angle,
      color: CHART_PALETTE[i % CHART_PALETTE.length]!,
    };
  });
}

/** SVG path of one slice. A slice that covers the whole circle is drawn as a full circle. */
export function slicePath(cx: number, cy: number, r: number, start: number, end: number): string {
  const f = (n: number) => Math.round(n * 100) / 100;
  if (end - start >= Math.PI * 2 - 1e-9) {
    return `M ${f(cx - r)} ${f(cy)} a ${f(r)} ${f(r)} 0 1 0 ${f(2 * r)} 0 a ${f(r)} ${f(r)} 0 1 0 ${f(-2 * r)} 0`;
  }
  const x1 = cx + r * Math.cos(start);
  const y1 = cy + r * Math.sin(start);
  const x2 = cx + r * Math.cos(end);
  const y2 = cy + r * Math.sin(end);
  const large = end - start > Math.PI ? 1 : 0;
  return `M ${f(cx)} ${f(cy)} L ${f(x1)} ${f(y1)} A ${f(r)} ${f(r)} 0 ${large} 1 ${f(x2)} ${f(y2)} Z`;
}

export interface PieLayout {
  cx: number;
  cy: number;
  r: number;
  /** True when the legend is at the side; false when it is below the pie. */
  side: boolean;
  /** Where the legend starts: x when at the side, y when below. */
  legendX: number;
  legendY: number;
}

/** Places the pie and its legend: legend at the side on wide boxes, below the pie on narrow ones. */
export function pieLayout(width: number, height: number, rows: number): PieLayout {
  if (legendOnSide(width)) {
    const pieWidth = width * 0.55;
    const r = Math.max(0, Math.min(pieWidth, height) / 2 - 4);
    return { cx: pieWidth / 2, cy: height / 2, r, side: true, legendX: pieWidth + 8, legendY: TOP_PAD };
  }
  const legendHeight = rows * LEGEND_ROW_HEIGHT + 8;
  const pieArea = Math.max(0, height - legendHeight);
  const r = Math.max(0, Math.min(width, pieArea) / 2 - 4);
  return { cx: width / 2, cy: pieArea / 2, r, side: false, legendX: 8, legendY: pieArea + 4 };
}
