"use client";

import { useMemo, useRef, useState } from "react";
import type { LichessPerfSummary, LichessRatingPoint } from "./lichessTypes";

const WIDTH = 800;
const HEIGHT = 320;
const PADDING = { top: 16, right: 16, bottom: 28, left: 48 };
const PLOT_WIDTH = WIDTH - PADDING.left - PADDING.right;
const PLOT_HEIGHT = HEIGHT - PADDING.top - PADDING.bottom;
const DAY_MS = 1000 * 60 * 60 * 24;

const PERF_COLOURS: Record<string, string> = {
  bullet: "#fbbf24",
  blitz: "#38bdf8",
};
const FALLBACK_COLOUR = "#94a3b8";
export const perfColour = (key: string) => PERF_COLOURS[key] ?? FALLBACK_COLOUR;

type RangeKey = "1y" | "3y" | "all";
const RANGES: { id: RangeKey; label: string; days: number | null }[] = [
  { id: "1y", label: "1Y", days: 365 },
  { id: "3y", label: "3Y", days: 365 * 3 },
  { id: "all", label: "All", days: null },
];

const shortDate = new Intl.DateTimeFormat("en-US", { month: "short", timeZone: "UTC" });
const fullDate = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

/** Rating at a given time is the most recent recorded point at or before it. */
const ratingAt = (points: LichessRatingPoint[], date: number) => {
  let rating: number | null = null;
  for (const point of points) {
    if (point.date > date) break;
    rating = point.rating;
  }
  return rating;
};

/**
 * Trims to the range, carrying the rating at the range start so the line reaches the left edge,
 * and holding the latest rating through to the end since it's still current.
 */
const clipToRange = (points: LichessRatingPoint[], start: number, end: number) => {
  const clipped = points.filter((point) => point.date >= start && point.date <= end);
  const carried = ratingAt(points, start);
  if (carried !== null && clipped[0]?.date !== start) clipped.unshift({ date: start, rating: carried });
  const last = clipped.at(-1);
  if (last && last.date < end) clipped.push({ date: end, rating: last.rating });
  return clipped;
};

const niceStep = (span: number) => [50, 100, 200, 250, 500].find((step) => span / step <= 6) ?? 1000;

const xTicks = (start: number, end: number) => {
  const ticks: { date: number; label: string }[] = [];
  const startDate = new Date(start);
  if (end - start <= 400 * DAY_MS) {
    for (
      let month = new Date(Date.UTC(startDate.getUTCFullYear(), startDate.getUTCMonth() + 1, 1));
      month.getTime() <= end;
      month = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 2, 1))
    ) {
      ticks.push({ date: month.getTime(), label: shortDate.format(month) });
    }
  } else {
    for (let year = startDate.getUTCFullYear() + 1; Date.UTC(year, 0, 1) <= end; year++) {
      ticks.push({ date: Date.UTC(year, 0, 1), label: String(year) });
    }
  }
  return ticks;
};

const controlClasses = (active: boolean) =>
  `rounded-full border px-3 py-1 text-sm transition-colors ${
    active
      ? "border-sky-400 text-sky-400"
      : "border-slate-500 text-slate-400 hover:border-slate-300 hover:text-slate-200"
  }`;

export const LichessRatingChart = ({
  perfs,
  now,
}: Readonly<{ perfs: LichessPerfSummary[]; now: number }>) => {
  const chartable = useMemo(() => perfs.filter((perf) => perf.history.length >= 2), [perfs]);
  const [hidden, setHidden] = useState<Set<string>>(() => new Set());
  const [range, setRange] = useState<RangeKey>("all");
  const [hoverDate, setHoverDate] = useState<number | null>(null);
  const svgRef = useRef<SVGSVGElement>(null);

  const visible = useMemo(
    () => chartable.filter((perf) => !hidden.has(perf.key)),
    [chartable, hidden],
  );

  const chart = useMemo(() => {
    const rangeDays = RANGES.find((option) => option.id === range)?.days ?? null;
    const earliest = Math.min(...visible.map((perf) => perf.history[0]!.date));
    const start = rangeDays === null ? earliest : Math.max(earliest, now - rangeDays * DAY_MS);
    const end = now;

    const series = visible.map((perf) => ({ perf, points: clipToRange(perf.history, start, end) }));
    const ratings = series.flatMap(({ points }) => points.map((point) => point.rating));
    if (ratings.length === 0 || !Number.isFinite(start)) return null;

    const rawMin = Math.min(...ratings);
    const rawMax = Math.max(...ratings);
    const step = niceStep(Math.max(rawMax - rawMin, 1));
    const min = Math.floor(rawMin / step) * step;
    const max = Math.max(Math.ceil(rawMax / step) * step, min + step);

    const x = (date: number) => PADDING.left + ((date - start) / Math.max(end - start, 1)) * PLOT_WIDTH;
    const y = (rating: number) => PADDING.top + (1 - (rating - min) / (max - min)) * PLOT_HEIGHT;

    const yTicks: number[] = [];
    for (let tick = min; tick <= max; tick += step) yTicks.push(tick);

    return {
      start,
      end,
      x,
      y,
      yTicks,
      xTicks: xTicks(start, end),
      series: series.map(({ perf, points }) => ({
        perf,
        points,
        // Stepped so breaks from playing show a held rating rather than a gradual change.
        path: points
          .map((point, index) => {
            const px = x(point.date).toFixed(1);
            const py = y(point.rating).toFixed(1);
            return index === 0 ? `M${px},${py}` : `H${px}V${py}`;
          })
          .join(""),
      })),
    };
  }, [visible, range, now]);

  if (chartable.length === 0) return null;

  const onPointerMove = (event: React.PointerEvent<SVGSVGElement>) => {
    if (!chart || !svgRef.current) return;
    const bounds = svgRef.current.getBoundingClientRect();
    const svgX = ((event.clientX - bounds.left) / bounds.width) * WIDTH;
    const fraction = (svgX - PADDING.left) / PLOT_WIDTH;
    if (fraction < 0 || fraction > 1) {
      setHoverDate(null);
      return;
    }
    setHoverDate(chart.start + fraction * (chart.end - chart.start));
  };

  const hoverValues =
    chart && hoverDate !== null
      ? chart.series
          .map(({ perf, points }) => ({ perf, rating: ratingAt(points, hoverDate) }))
          .filter((entry): entry is { perf: LichessPerfSummary; rating: number } => entry.rating !== null)
      : [];
  const hoverX = chart && hoverDate !== null ? chart.x(hoverDate) : null;

  const toggle = (key: string) =>
    setHidden((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else if (chartable.length - next.size > 1) next.add(key);
      return next;
    });

  return (
    <section className="p-3">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-2xl text-slate-100">Rating History</h3>
        <div className="flex flex-wrap gap-2">
          {RANGES.map((option) => (
            <button
              key={option.id}
              onClick={() => setRange(option.id)}
              aria-pressed={range === option.id}
              className={controlClasses(range === option.id)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>
      <div className="mb-3 flex flex-wrap gap-2">
        {chartable.map((perf) => {
          const active = !hidden.has(perf.key);
          return (
            <button
              key={perf.key}
              onClick={() => toggle(perf.key)}
              aria-pressed={active}
              className={`flex items-center gap-2 rounded-full border px-3 py-1 text-sm transition-colors ${
                active ? "border-slate-300 text-slate-200" : "border-slate-600 text-slate-500"
              }`}
            >
              <span
                className="inline-block h-2.5 w-2.5 rounded-full"
                style={{ backgroundColor: active ? perfColour(perf.key) : "transparent", border: `2px solid ${perfColour(perf.key)}` }}
              />
              {perf.name}
            </button>
          );
        })}
      </div>

      <div className="relative rounded-xl border-2 border-slate-500 bg-slate-800/40 p-2">
        {chart && (
          <svg
            ref={svgRef}
            viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
            className="h-auto w-full touch-none select-none"
            role="img"
            aria-label="Lichess rating history"
            onPointerMove={onPointerMove}
            onPointerLeave={() => setHoverDate(null)}
          >
            {chart.yTicks.map((tick) => (
              <g key={tick}>
                <line
                  x1={PADDING.left}
                  x2={WIDTH - PADDING.right}
                  y1={chart.y(tick)}
                  y2={chart.y(tick)}
                  className="stroke-slate-700"
                  strokeDasharray="4 4"
                />
                <text
                  x={PADDING.left - 8}
                  y={chart.y(tick)}
                  textAnchor="end"
                  dominantBaseline="middle"
                  className="fill-slate-400 text-[11px]"
                >
                  {tick}
                </text>
              </g>
            ))}
            {chart.xTicks.map((tick) => (
              <text
                key={tick.date}
                x={chart.x(tick.date)}
                y={HEIGHT - 8}
                textAnchor="middle"
                className="fill-slate-400 text-[11px]"
              >
                {tick.label}
              </text>
            ))}
            {chart.series.map(({ perf, path }) => (
              <path
                key={perf.key}
                d={path}
                fill="none"
                stroke={perfColour(perf.key)}
                strokeWidth={2}
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            ))}
            {hoverX !== null && hoverValues.length > 0 && (
              <g pointerEvents="none">
                <line
                  x1={hoverX}
                  x2={hoverX}
                  y1={PADDING.top}
                  y2={HEIGHT - PADDING.bottom}
                  className="stroke-slate-400"
                />
                {hoverValues.map(({ perf, rating }) => (
                  <circle
                    key={perf.key}
                    cx={hoverX}
                    cy={chart.y(rating)}
                    r={4}
                    fill={perfColour(perf.key)}
                    className="stroke-slate-900"
                    strokeWidth={1.5}
                  />
                ))}
              </g>
            )}
          </svg>
        )}

        {chart && hoverX !== null && hoverDate !== null && hoverValues.length > 0 && (
          <div
            className="pointer-events-none absolute top-3 rounded-lg border border-slate-500 bg-slate-900/95 px-3 py-2 text-sm shadow-lg"
            style={
              hoverX / WIDTH > 0.6
                ? { right: `${(1 - hoverX / WIDTH) * 100 + 2}%` }
                : { left: `${(hoverX / WIDTH) * 100 + 2}%` }
            }
          >
            <div className="mb-1 text-slate-400">{fullDate.format(new Date(hoverDate))}</div>
            {hoverValues.map(({ perf, rating }) => (
              <div key={perf.key} className="flex items-center justify-between gap-4">
                <span className="flex items-center gap-2 text-slate-300">
                  <span
                    className="inline-block h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: perfColour(perf.key) }}
                  />
                  {perf.name}
                </span>
                <span className="font-semibold text-slate-100">{rating}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
