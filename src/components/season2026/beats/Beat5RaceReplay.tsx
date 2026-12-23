"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { motionTokens } from "@/lib/motion-tokens";
import type { Runner2026Record } from "@/lib/snapshot2026";
import { KineticWords } from "../KineticWords";
import { getRunnerAura } from "../runnerAura";

const MONTH_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

/**
 * Distinct, high-contrast line colors for the Top 6 so two runners from the same
 * house remain visually separable on the chart while tapping any line still shifts
 * the background shader to their true house color via `getRunnerAura(id)`.
 */
const LINE_PALETTE: readonly string[] = [
  "#60a5fa", // #1 Sky Blue
  "#facc15", // #2 Gold
  "#34d399", // #3 Emerald
  "#c084fc", // #4 Soft Violet-Silver
  "#22d3ee", // #5 Electric Cyan
  "#f87171", // #6 Coral Red
];

function formatKm(km: number): string {
  const rounded = Number(km.toFixed(1));
  return Number.isInteger(rounded)
    ? Math.round(rounded).toLocaleString("en-IN")
    : rounded.toLocaleString("en-IN", {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      });
}

export default function Beat5RaceReplay({
  runners,
  effectiveWeek,
  onRunnerFocus,
  onAdvance,
}: {
  runners: Runner2026Record[];
  effectiveWeek: number;
  onRunnerFocus: (runnerId: string | null) => void;
  onAdvance: () => void;
}) {
  const reduceMotion = useReducedMotion();
  const [week, setWeek] = useState<number>(reduceMotion ? effectiveWeek : 1);
  const [playing, setPlaying] = useState<boolean>(!reduceMotion);

  // Top 6 official 2026 Premier qualifiers
  const top6 = useMemo(() => runners.slice(0, 6), [runners]);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    if (!playing || reduceMotion) return;
    const timer = window.setInterval(() => {
      setWeek((prev) => {
        if (prev >= effectiveWeek) {
          setPlaying(false);
          return effectiveWeek;
        }
        return prev + 1;
      });
    }, 95);
    return () => window.clearInterval(timer);
  }, [playing, effectiveWeek, reduceMotion]);

  const monthTag =
    MONTH_SHORT[
      Math.min(11, Math.max(0, Math.floor(((week - 1) / 52) * 12)))
    ];

  // Max cumulative Y across the Top 6 so the vertical axis stays steady from W01 -> W52
  const yMax = useMemo(() => {
    let maxVal = 500;
    for (const r of top6) {
      const last = r.cumulativeKms[effectiveWeek - 1] ?? r.yearlyKm;
      if (last > maxVal) maxVal = last;
    }
    return Math.ceil(maxVal / 250) * 250;
  }, [top6, effectiveWeek]);

  const yTicks = useMemo(() => {
    const step = yMax <= 1500 ? 500 : 500;
    const ticks: number[] = [];
    for (let v = 0; v <= yMax; v += step) ticks.push(v);
    return ticks;
  }, [yMax]);

  // Leader at current week (fallback when user hasn't clicked a specific graph line yet)
  const leaderAtWeek = useMemo(() => {
    if (top6.length === 0) return null;
    let best = top6[0];
    let bestKm = best.cumulativeKms[week - 1] ?? 0;
    for (const r of top6) {
      const k = r.cumulativeKms[week - 1] ?? 0;
      if (k > bestKm) {
        best = r;
        bestKm = k;
      }
    }
    return best;
  }, [top6, week]);

  const activeRunner =
    top6.find((r) => r.id === selectedId) ?? leaderAtWeek ?? top6[0] ?? null;

  useEffect(() => {
    if (activeRunner) onRunnerFocus(activeRunner.id);
  }, [activeRunner, onRunnerFocus]);

  const handleTogglePlay = () => {
    if (playing) {
      setPlaying(false);
    } else {
      if (week >= effectiveWeek) setWeek(1);
      setPlaying(true);
    }
  };

  // SVG coordinate system
  const W = 500;
  const H = 220;
  const PAD_L = 38;
  const PAD_R = 14;
  const PAD_T = 12;
  const PAD_B = 22;
  const plotW = W - PAD_L - PAD_R;
  const plotH = H - PAD_T - PAD_B;

  const xForWeek = (w1Based: number) => {
    if (effectiveWeek <= 1) return PAD_L;
    return PAD_L + ((w1Based - 1) / (effectiveWeek - 1)) * plotW;
  };
  const yForKm = (km: number) => {
    const clamped = Math.max(0, Math.min(yMax, km));
    return PAD_T + plotH - (clamped / Math.max(1, yMax)) * plotH;
  };

  const series = useMemo(() => {
    return top6.map((runner, idx) => {
      const color =
        runner.id === "adhi"
          ? "#f87171"
          : runner.id === "loaf"
          ? "#facc15"
          : runner.id === "sd"
          ? "#34d399"
          : runner.id === "pcd"
          ? "#60a5fa"
          : LINE_PALETTE[idx % LINE_PALETTE.length];

      const pts: { x: number; y: number; km: number }[] = [
        { x: PAD_L, y: yForKm(0), km: 0 },
      ];
      for (let w = 1; w <= week; w++) {
        const km = runner.cumulativeKms[w - 1] ?? 0;
        pts.push({
          x: w === 1 && week === 1 ? PAD_L + 4 : xForWeek(w),
          y: yForKm(km),
          km,
        });
      }

      const d = pts
        .map((pt, i) => `${i === 0 ? "M" : "L"} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
        .join(" ");

      const head = pts[pts.length - 1];
      const areaD = `${d} L ${head.x.toFixed(1)} ${(PAD_T + plotH).toFixed(1)} L ${PAD_L} ${(PAD_T + plotH).toFixed(1)} Z`;

      return { runner, color, d, areaD, head };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [top6, week, effectiveWeek, yMax]);

  if (!activeRunner) return null;

  const activeSeries =
    series.find((s) => s.runner.id === activeRunner.id) ?? series[0];
  const activeAura = getRunnerAura(activeRunner.id);
  const activeKmAtWeek = activeRunner.cumulativeKms[week - 1] ?? 0;

  return (
    <div className="flex h-full w-full flex-col justify-between px-4 py-3 sm:px-8 sm:py-5">
      {/* Header Row */}
      <div className="flex shrink-0 items-center justify-between px-1 text-[11px] font-medium tracking-[0.16em] text-white/55 uppercase">
        <span>52-Week Replay</span>
        <div className="flex items-center gap-3">
          <span className="font-mono text-white/85 tabular-nums">
            {monthTag} · W{String(week).padStart(2, "0")}
          </span>
          <button
            type="button"
            onClick={handleTogglePlay}
            className="cursor-pointer font-mono text-[11px] font-semibold tracking-wider text-white transition-opacity duration-150 hover:opacity-80"
          >
            {playing
              ? "❚❚ PAUSE"
              : week >= effectiveWeek
              ? "↻ REPLAY"
              : "▶ PLAY"}
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="mx-auto my-auto flex w-full max-w-lg flex-col">
        <div>
          <KineticWords
            as="h2"
            delay={0.04}
            stagger={0.07}
            className="mm-wrapped-serif text-3xl leading-none text-white sm:text-5xl"
            segments={[
              { text: "How the top six" },
              { text: "climbed.", italic: true },
            ]}
          />
          <p className="mt-1 text-xs text-white/55">
            Tap any runner&apos;s curve or name to inspect their season
          </p>
        </div>

        {/* Multi-Line Cumulative Climb Graph Card */}
        <div className="mm-liquid-glass mt-3 rounded-[24px] p-3.5 sm:p-4">
          <div className="relative w-full">
            <svg
              viewBox={`0 0 ${W} ${H}`}
              className="h-[146px] w-full overflow-visible select-none [@media(min-height:740px)]:h-[176px] sm:h-[214px]"
              role="img"
              aria-label="52-week cumulative mileage graph for the top 6 runners"
            >
              <defs>
                {series.map((s) => (
                  <linearGradient
                    key={`grad-${s.runner.id}`}
                    id={`race-area-${s.runner.id}`}
                    x1="0"
                    y1="0"
                    x2="0"
                    y2="1"
                  >
                    <stop offset="0%" stopColor={s.color} stopOpacity="0.26" />
                    <stop offset="100%" stopColor={s.color} stopOpacity="0.0" />
                  </linearGradient>
                ))}
              </defs>

              {/* Horizontal KM Gridlines */}
              {yTicks.map((tick) => {
                const y = yForKm(tick);
                return (
                  <g key={`ytick-${tick}`}>
                    <line
                      x1={PAD_L}
                      y1={y}
                      x2={W - PAD_R}
                      y2={y}
                      stroke="rgba(255,255,255,0.08)"
                      strokeDasharray={tick === 0 ? undefined : "3 3"}
                      strokeWidth="1"
                    />
                    <text
                      x={PAD_L - 6}
                      y={y + 3.5}
                      textAnchor="end"
                      fill="rgba(255,255,255,0.42)"
                      fontSize="9.5"
                      fontFamily="ui-monospace, monospace"
                    >
                      {tick === 0 ? "0" : `${(tick / 1000).toFixed(tick % 1000 === 0 ? 0 : 1)}k`}
                    </text>
                  </g>
                );
              })}

              {/* X-Axis Quarter Month Labels */}
              {[
                { label: "Jan", w: 1 },
                { label: "Apr", w: Math.round(effectiveWeek * 0.27) },
                { label: "Jul", w: Math.round(effectiveWeek * 0.52) },
                { label: "Oct", w: Math.round(effectiveWeek * 0.77) },
                { label: "Dec", w: effectiveWeek },
              ].map((m) => (
                <text
                  key={m.label}
                  x={xForWeek(Math.max(1, m.w))}
                  y={H - 4}
                  textAnchor={
                    m.label === "Jan"
                      ? "start"
                      : m.label === "Dec"
                      ? "end"
                      : "middle"
                  }
                  fill="rgba(255,255,255,0.42)"
                  fontSize="9.5"
                  fontFamily="ui-monospace, monospace"
                >
                  {m.label}
                </text>
              ))}

              {/* Subtle Area Fill Under Selected Runner's Curve */}
              {activeSeries && (
                <path
                  d={activeSeries.areaD}
                  fill={`url(#race-area-${activeSeries.runner.id})`}
                  pointerEvents="none"
                />
              )}

              {/* Unselected Curves First, Active Curve On Top */}
              {[
                ...series.filter((s) => s.runner.id !== activeRunner.id),
                ...(activeSeries ? [activeSeries] : []),
              ].map((s) => {
                const isFocused = s.runner.id === activeRunner.id;
                const anyExplicitPick = selectedId !== null;
                const strokeOpacity = isFocused
                  ? 1
                  : anyExplicitPick
                  ? 0.28
                  : 0.58;

                return (
                  <g
                    key={`line-${s.runner.id}`}
                    data-interactive="true"
                    className="cursor-pointer"
                    onClick={() =>
                      setSelectedId((prev) =>
                        prev === s.runner.id ? null : s.runner.id
                      )
                    }
                  >
                    {/* Wide invisible touch/click hit target */}
                    <path
                      d={s.d}
                      fill="none"
                      stroke="transparent"
                      strokeWidth="18"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    {/* Visible rising curve */}
                    <path
                      d={s.d}
                      fill="none"
                      stroke={s.color}
                      strokeOpacity={strokeOpacity}
                      strokeWidth={isFocused ? 3 : 1.75}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      style={
                        isFocused
                          ? { filter: `drop-shadow(0 0 6px ${s.color})` }
                          : undefined
                      }
                    />
                    {/* Leading Week Dot */}
                    <circle
                      cx={s.head.x}
                      cy={s.head.y}
                      r={isFocused ? 4.5 : 2.6}
                      fill={s.color}
                      fillOpacity={strokeOpacity}
                      stroke={isFocused ? "#ffffff" : "none"}
                      strokeWidth={isFocused ? 1.5 : 0}
                    />
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Interactive 6-Runner Graph Legend */}
          <div className="mt-2 grid grid-cols-3 gap-1.5 sm:grid-cols-6">
            {series.map((s) => {
              const isFocused = s.runner.id === activeRunner.id;
              return (
                <button
                  key={`legend-${s.runner.id}`}
                  type="button"
                  aria-pressed={isFocused}
                  onClick={() => setSelectedId(s.runner.id)}
                  className={`flex cursor-pointer items-center gap-1.5 rounded-[10px] border px-2 py-1.5 text-left transition-[background-color,border-color,opacity,transform] duration-150 active:scale-[0.96] ${
                    isFocused
                      ? "border-white/30 bg-white/[0.12] opacity-100"
                      : "border-white/[0.06] bg-black/25 opacity-70 hover:opacity-100"
                  }`}
                >
                  <span
                    aria-hidden="true"
                    style={{ backgroundColor: s.color }}
                    className="h-2 w-2 shrink-0 rounded-full"
                  />
                  <span className="truncate text-[11px] font-semibold text-white">
                    {s.runner.name}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Clicked Runner Live Detail Readout */}
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={activeRunner.id}
              initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
              transition={{ duration: motionTokens.duration.fast }}
              style={{ borderColor: activeAura.borderTintCss }}
              className="mt-2.5 rounded-[14px] border bg-black/35 px-3 py-2.5"
            >
              <div className="flex items-baseline justify-between gap-2">
                <div className="flex items-baseline gap-2 min-w-0">
                  <span
                    style={{ color: activeSeries?.color ?? activeAura.accentHex }}
                    className="mm-wrapped-serif italic text-lg leading-none"
                  >
                    #{activeRunner.rank}
                  </span>
                  <span className="truncate text-sm font-bold text-white sm:text-base">
                    {activeRunner.name}
                  </span>
                  <span className="shrink-0 text-[11px] text-white/55 tabular-nums">
                    {activeRunner.completion.toFixed(1)}% of{" "}
                    {activeRunner.annualTarget.toLocaleString("en-IN")}k
                  </span>
                </div>

                <span
                  style={{ color: activeSeries?.color ?? activeAura.accentHex }}
                  className="shrink-0 text-sm font-bold tabular-nums"
                >
                  {formatKm(activeKmAtWeek)} km
                </span>
              </div>

              <div className="mt-1.5 flex items-center justify-between text-[11px] text-white/60 tabular-nums">
                <span>
                  Final: <strong className="text-white">{formatKm(activeRunner.yearlyKm)} km</strong>
                </span>
                <span>
                  Peak: <strong className="text-white">{activeRunner.bestWeekKm.toFixed(1)}k</strong> (W{activeRunner.bestWeekNum})
                </span>
                <span>
                  Active: <strong className="text-white">{activeRunner.activeWeeksCount}/{effectiveWeek}w</strong>
                </span>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Compact Week Scrubber */}
        <div className="mt-2.5 flex items-center gap-3 px-1">
          <span className="font-mono text-[10px] text-white/45 uppercase">
            Jan
          </span>
          <input
            type="range"
            min={1}
            max={effectiveWeek}
            value={week}
            aria-label="Scrub 2026 week"
            onChange={(e) => {
              setPlaying(false);
              setWeek(Number(e.target.value));
            }}
            className="h-5 flex-1 cursor-pointer accent-white"
          />
          <span className="font-mono text-[10px] text-white/45 uppercase">
            Dec
          </span>
        </div>
      </div>

      {/* Bottom Advance */}
      <div className="flex shrink-0 justify-center">
        <button
          type="button"
          onClick={onAdvance}
          className="mm-liquid-pill inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-full px-6 py-1.5 text-xs font-semibold tracking-wide text-white transition-transform duration-150 active:scale-[0.96]"
        >
          <span>2027 Target Guide</span>
          <span aria-hidden="true">→</span>
        </button>
      </div>
    </div>
  );
}
