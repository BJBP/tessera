/**
 * Chart block: bars, a line or a pie of the example series. The block measures its own box with a
 * ResizeObserver and draws an <svg> of that real size, so the text stays at 11 px. A pie puts its legend
 * at the side when the box is wide enough and below the pie otherwise.
 */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import type { BlockSettings } from "../../core/blockSettings";
import {
  barRects,
  linePoints,
  pieLayout,
  pieSlices,
  slicePath,
  LEGEND_ROW_HEIGHT,
  type ChartKind,
} from "./geometry";
import { loadSamples, type SamplePoint } from "./samples";

const TEXT_STYLE = { fontSize: 11, fill: "var(--text-muted-foreground)" } as const;

function kindOf(value: unknown): ChartKind {
  return value === "line" || value === "pie" ? value : "bar";
}

export default function ChartBlock({ settings }: { settings?: BlockSettings }) {
  const { t } = useTranslation();
  const series = typeof settings?.["series"] === "string" ? settings["series"] : "sales";
  const kind = kindOf(settings?.["kind"]);
  const [points, setPoints] = useState<SamplePoint[] | null>(null);
  const [failed, setFailed] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState({ width: 0, height: 0 });

  useEffect(() => {
    let alive = true;
    setPoints(null);
    setFailed(false);
    loadSamples(series)
      .then((data) => { if (alive) setPoints(data); })
      .catch(() => { if (alive) setFailed(true); });
    return () => { alive = false; };
  }, [series]);

  useLayoutEffect(() => {
    const el = boxRef.current;
    if (!el) return;
    const observer = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect) setBox({ width: Math.floor(rect.width), height: Math.floor(rect.height) });
    });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const { width, height } = box;
  const ready = points !== null && width > 0 && height > 0;
  // The server sends neutral keys ("m1" to "m7"); the chart names them in the language of the interface.
  const named = (points ?? []).map((p) => ({ ...p, label: t(`chart.months.${p.label}`, { defaultValue: p.label }) }));

  return (
    <div ref={boxRef} className="w-full h-full min-h-[180px]">
      {failed && <p className="p-3 text-sm text-muted-foreground">{t("chart.error")}</p>}
      {!failed && points === null && <p className="p-3 text-sm text-muted-foreground">{t("chart.loading")}</p>}
      {ready && (
        <svg width={width} height={height} role="img" aria-label={`${t(`chart.series.${series}`)} · ${t(`chart.kinds.${kind}`)}`}>
          {kind === "bar" && barRects(named, width, height).map((r) => (
            <g key={r.label}>
              <rect x={r.x} y={r.y} width={r.width} height={r.height} rx={3} fill="var(--color-primary)" />
              <text x={r.x + r.width / 2} y={r.y - 4} textAnchor="middle" style={TEXT_STYLE}>{r.value}</text>
              <text x={r.x + r.width / 2} y={height - 6} textAnchor="middle" style={TEXT_STYLE}>{r.label}</text>
            </g>
          ))}
          {kind === "line" && (
            <>
              <polyline fill="none" stroke="var(--color-primary)" strokeWidth={2}
                points={linePoints(named, width, height).map((p) => `${p.x},${p.y}`).join(" ")} />
              {linePoints(named, width, height).map((p) => (
                <g key={p.label}>
                  <circle cx={p.x} cy={p.y} r={3.5} fill="var(--color-primary)" />
                  <text x={p.x} y={p.y - 7} textAnchor="middle" style={TEXT_STYLE}>{p.value}</text>
                  <text x={p.x} y={height - 6} textAnchor="middle" style={TEXT_STYLE}>{p.label}</text>
                </g>
              ))}
            </>
          )}
          {kind === "pie" && (() => {
            const slices = pieSlices(named);
            const layout = pieLayout(width, height, slices.length);
            return (
              <>
                {slices.map((s) => (
                  <path key={s.label} d={slicePath(layout.cx, layout.cy, layout.r, s.start, s.end)} fill={s.color} />
                ))}
                {slices.map((s, i) => {
                  const rowTop = layout.legendY + i * LEGEND_ROW_HEIGHT;
                  return (
                    <g key={`legend-${s.label}`}>
                      <rect x={layout.legendX} y={rowTop + 2} width={9} height={9} fill={s.color} />
                      <text x={layout.legendX + 14} y={rowTop + 11} style={{ ...TEXT_STYLE, fill: "var(--color-foreground)" }}>
                        {`${s.label} ${Math.round(s.share * 100)} %`}
                      </text>
                    </g>
                  );
                })}
              </>
            );
          })()}
        </svg>
      )}
    </div>
  );
}
