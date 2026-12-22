"use client";

import React, { useCallback, useMemo, useState } from "react";
import type { Runner2026Record } from "@/lib/snapshot2026";

const TRACE_COLORS = [
  { hex: "#f5d77a", glow: "rgba(245, 215, 122, 0.45)", label: "24K Gold" },
  { hex: "#e2e8f0", glow: "rgba(226, 232, 240, 0.35)", label: "Platinum" },
  { hex: "#fdba74", glow: "rgba(253, 186, 116, 0.35)", label: "Bronze" },
  { hex: "#22d3ee", glow: "rgba(34, 211, 238, 0.35)", label: "Ice Cyan" },
  { hex: "#34d399", glow: "rgba(52, 211, 153, 0.35)", label: "Emerald" },
  { hex: "#c084fc", glow: "rgba(192, 132, 252, 0.35)", label: "Amethyst" },
] as const;

function buildSmoothPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const midX = ((p0.x + p1.x) / 2).toFixed(1);
    d += ` C ${midX} ${p0.y.toFixed(1)}, ${midX} ${p1.y.toFixed(1)}, ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`;
  }
  return d;
}

export default function LeadPackTelemetryChart({
  runners,
  effectiveWeek,
  focusedRunnerId,
  onFocusRunner,
}: {
  runners: Runner2026Record[];
  effectiveWeek: number;
  focusedRunnerId: string | null;
  onFocusRunner: (id: string | null) => void;
}) {
  const topSix = useMemo(() => runners.slice(0, 6), [runners]);
  const [scrubWeek, setScrubWeek] = useState<number>(effectiveWeek);

  const maxKm = useMemo(() => {
    let peak = 100;
    for (const r of topSix) {
      for (const v of r.cumulativeKms) {
        if (v > peak) peak = v;
      }
    }
    return Math.ceil(peak / 200) * 200;
  }, [topSix]);

  const W = 760;
  const H = 300;
  const PAD_L = 48;
  const PAD_R = 20;
  const PAD_T = 20;
  const PAD_B = 34;
  const plotW = W - PAD_L - PAD_R;
  const plotH = H - PAD_T - PAD_B;

  const xForWeek = useCallback(
    (week1Indexed: number) => {
      if (effectiveWeek <= 1) return PAD_L + plotW;
      return PAD_L + ((week1Indexed - 1) / (effectiveWeek - 1)) * plotW;
    },
    [effectiveWeek, plotW]
  );

  const yForKm = useCallback(
    (km: number) => {
      const clamped = Math.max(0, Math.min(maxKm, km));
      return PAD_T + plotH - (clamped / Math.max(1, maxKm)) * plotH;
    },
    [maxKm, plotH]
  );

  const series = useMemo(() => {
    return topSix.map((runner, idx) => {
      const palette = TRACE_COLORS[idx % TRACE_COLORS.length];
      const pts = runner.cumulativeKms.slice(0, effectiveWeek).map((km, wIdx) => ({
        x: xForWeek(wIdx + 1),
        y: yForKm(km),
        km,
        week: wIdx + 1,
      }));
      const path = buildSmoothPath(pts);
      const areaPath =
        pts.length > 1
          ? `${path} L ${pts[pts.length - 1].x.toFixed(1)} ${(PAD_T + plotH).toFixed(1)} L ${pts[0].x.toFixed(1)} ${(PAD_T + plotH).toFixed(1)} Z`
          : "";
      return {
        runner,
        palette,
        pts,
        path,
        areaPath,
      };
    });
  }, [topSix, effectiveWeek, xForWeek, yForKm, plotH]);

  const handleSvgPointer = useCallback(
    (e: React.PointerEvent<SVGSVGElement>) => {
      const rect = e.currentTarget.getBoundingClientRect();
      const relX = ((e.clientX - rect.left) / rect.width) * W;
      const ratio = Math.max(0, Math.min(1, (relX - PAD_L) / plotW));
      const wk = Math.max(
        1,
        Math.min(effectiveWeek, Math.round(1 + ratio * (effectiveWeek - 1)))
      );
      setScrubWeek(wk);
    },
    [effectiveWeek, plotW]
  );

  const activeX = xForWeek(scrubWeek);

  const yTicks = useMemo(() => {
    const steps = 4;
    const out: number[] = [];
    for (let i = 0; i <= steps; i++) {
      out.push(Math.round((maxKm / steps) * i));
    }
    return out;
  }, [maxKm]);

  const weekTicks = useMemo(() => {
    const candidates = [1, 13, 26, 39, effectiveWeek];
    return Array.from(new Set(candidates.filter((w) => w >= 1 && w <= effectiveWeek))).sort(
      (a, b) => a - b
    );
  }, [effectiveWeek]);

  // Order runners at the currently scrubbed week so the telemetry strip reflects live lead swaps!
  const standingsAtScrubWeek = useMemo(() => {
    return [...series].sort((a, b) => {
      const ka = a.pts[scrubWeek - 1]?.km ?? 0;
      const kb = b.pts[scrubWeek - 1]?.km ?? 0;
      return kb - ka;
    });
  }, [series, scrubWeek]);

  return (
    <div className="mm-obsidian-glass relative overflow-hidden rounded-[24px] border border-white/[0.08] p-5 sm:p-7">
      {/* Top specular highlight */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-cyan-300/40 to-transparent"
      />

      {/* Header + Live Scrubbed Week Readout */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_8px_rgba(103,232,249,0.9)]"
            />
            <span className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-cyan-200">
              Cumulative Distance Telemetry · Premier Top 6
            </span>
          </div>
          <h3 className="mt-1 text-xl font-black uppercase tracking-tight text-white sm:text-2xl">
            52-Week Title Race Ribbon
          </h3>
        </div>

        {/* Recessed Chronograph Week Pill */}
        <div className="reg-chrono-well flex items-center gap-3 px-3.5 py-2">
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-neutral-400">
            Inspecting
          </span>
          <span className="font-mono text-sm font-black uppercase tracking-[0.12em] text-cyan-300 tabular-nums">
            Week {String(scrubWeek).padStart(2, "0")}
          </span>
          {scrubWeek !== effectiveWeek && (
            <button
              type="button"
              onClick={() => setScrubWeek(effectiveWeek)}
              className="cursor-pointer rounded-full border border-white/15 bg-white/[0.06] px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-wider text-neutral-200 transition-[background-color,transform] duration-150 hover:bg-white/15 active:scale-[0.96]"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Interactive Driver Selector Chips (also ranks them dynamically at `scrubWeek`) */}
      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {standingsAtScrubWeek.map((item, posIdx) => {
          const kmNow = item.pts[scrubWeek - 1]?.km ?? 0;
          const isFocused = focusedRunnerId === item.runner.id;
          const isDimmed = focusedRunnerId !== null && !isFocused;

          return (
            <button
              key={item.runner.id}
              type="button"
              onClick={() =>
                onFocusRunner(isFocused ? null : item.runner.id)
              }
              aria-pressed={isFocused}
              style={{
                borderColor: isFocused
                  ? item.palette.hex
                  : "rgba(255, 255, 255, 0.08)",
                opacity: isDimmed ? 0.45 : 1,
              }}
              className="flex cursor-pointer flex-col justify-between rounded-[14px] border bg-black/45 px-3 py-2.5 text-left shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition-[opacity,border-color,background-color,transform] duration-150 hover:border-white/25 hover:bg-white/[0.05] active:scale-[0.96]"
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className="inline-flex items-center gap-1.5 truncate text-xs font-bold uppercase tracking-wide text-white">
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 shrink-0 rounded-full"
                    style={{
                      backgroundColor: item.palette.hex,
                      boxShadow: `0 0 8px ${item.palette.glow}`,
                    }}
                  />
                  <span className="truncate">{item.runner.name}</span>
                </span>
                <span className="font-mono text-[10px] font-bold text-neutral-500 tabular-nums">
                  P{posIdx + 1}
                </span>
              </div>
              <div className="mt-1.5 flex items-baseline justify-between gap-1">
                <span className="font-mono text-sm font-black text-white tabular-nums">
                  {Math.round(kmNow).toLocaleString("en-IN")}
                  <span className="ml-0.5 text-[10px] font-normal text-neutral-400">
                    km
                  </span>
                </span>
                <span className="font-mono text-[10px] font-semibold text-neutral-400 tabular-nums">
                  {item.runner.completion.toFixed(0)}%
                </span>
              </div>
            </button>
          );
        })}
      </div>

      {/* Sculpted SVG Telemetry Viewport */}
      <div className="mt-4 overflow-hidden rounded-[16px] border border-white/[0.07] bg-[#06080c]/90 p-2 sm:p-3 shadow-[inset_0_3px_12px_rgba(0,0,0,0.75)]">
        <svg
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label="52-week cumulative mileage curves for top 6 runners"
          onPointerMove={handleSvgPointer}
          onPointerDown={handleSvgPointer}
          className="h-[220px] w-full cursor-crosshair touch-none select-none sm:h-[280px]"
        >
          <defs>
            {series.map((s) => (
              <linearGradient
                key={`grad-${s.runner.id}`}
                id={`area-${s.runner.id}`}
                x1="0"
                y1="0"
                x2="0"
                y2="1"
              >
                <stop offset="0%" stopColor={s.palette.hex} stopOpacity="0.24" />
                <stop offset="75%" stopColor={s.palette.hex} stopOpacity="0.03" />
                <stop offset="100%" stopColor={s.palette.hex} stopOpacity="0" />
              </linearGradient>
            ))}
            <filter id="trace-glow" x="-15%" y="-15%" width="130%" height="130%">
              <feGaussianBlur stdDeviation="3.2" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Horizontal Elevation Gridlines */}
          {yTicks.map((val) => {
            const y = yForKm(val);
            return (
              <g key={`y-${val}`}>
                <line
                  x1={PAD_L}
                  x2={W - PAD_R}
                  y1={y}
                  y2={y}
                  stroke="rgba(255,255,255,0.06)"
                  strokeDasharray={val === 0 ? undefined : "3 5"}
                />
                <text
                  x={PAD_L - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  fill="rgba(148,163,184,0.72)"
                  fontSize="10"
                  fontFamily="var(--font-reg-mono), monospace"
                >
                  {val}
                </text>
              </g>
            );
          })}

          {/* Quarter / Split Vertical Markers */}
          {weekTicks.map((wk) => {
            const x = xForWeek(wk);
            return (
              <g key={`wk-${wk}`}>
                <line
                  x1={x}
                  x2={x}
                  y1={PAD_T}
                  y2={PAD_T + plotH}
                  stroke="rgba(255,255,255,0.04)"
                />
                <text
                  x={x}
                  y={H - 10}
                  textAnchor="middle"
                  fill="rgba(148,163,184,0.78)"
                  fontSize="10"
                  fontFamily="var(--font-reg-mono), monospace"
                >
                  W{String(wk).padStart(2, "0")}
                </text>
              </g>
            );
          })}

          {/* Subtle Area Fill for Focused Runner (or #1 Leader by default) */}
          {series.map((s, idx) => {
            const showArea =
              focusedRunnerId !== null
                ? focusedRunnerId === s.runner.id
                : idx === 0;
            if (!showArea || !s.areaPath) return null;
            return (
              <path
                key={`fill-${s.runner.id}`}
                d={s.areaPath}
                fill={`url(#area-${s.runner.id})`}
              />
            );
          })}

          {/* Cumulative Telemetry Curves */}
          {series.map((s, idx) => {
            const isFocused = focusedRunnerId === s.runner.id;
            const isMuted = focusedRunnerId !== null && !isFocused;
            const strokeW = isFocused ? 3.2 : idx === 0 ? 2.6 : 1.85;

            return (
              <path
                key={`line-${s.runner.id}`}
                d={s.path}
                fill="none"
                stroke={s.palette.hex}
                strokeWidth={strokeW}
                strokeLinecap="round"
                opacity={isMuted ? 0.18 : 0.94}
                filter={isFocused || (focusedRunnerId === null && idx === 0) ? "url(#trace-glow)" : undefined}
              />
            );
          })}

          {/* Active Week Broadcast Laser Crosshair */}
          <line
            x1={activeX}
            x2={activeX}
            y1={PAD_T}
            y2={PAD_T + plotH}
            stroke="rgba(165, 243, 252, 0.55)"
            strokeWidth="1.2"
            strokeDasharray="3 3"
          />

          {/* Glowing Telemetry Nodes at Scrubbed Week */}
          {series.map((s) => {
            const pt = s.pts[scrubWeek - 1];
            if (!pt) return null;
            const isMuted =
              focusedRunnerId !== null && focusedRunnerId !== s.runner.id;
            return (
              <g key={`pt-${s.runner.id}`} opacity={isMuted ? 0.22 : 1}>
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={5.5}
                  fill={s.palette.hex}
                  opacity={0.25}
                />
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r={3.2}
                  fill="#06080c"
                  stroke={s.palette.hex}
                  strokeWidth="2"
                />
              </g>
            );
          })}
        </svg>
      </div>

      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] uppercase tracking-[0.15em] text-neutral-500">
        <span>Drag or hover across weeks to replay the 2026 title chase</span>
        <span>Tap any driver chip above to isolate curve</span>
      </div>
    </div>
  );
}
