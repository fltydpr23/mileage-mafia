"use client";

import React, { useId, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "motion/react";
import { RollingNumber, SpotlightSurface } from "@/components/KineticPrimitives";
import SleekDropdown, { type SleekDropdownOption } from "@/components/SleekDropdown";
import { motionTokens, springs } from "@/lib/motion-tokens";
import type { EnrichedRunner, LeaderboardGlobalStats } from "@/app/leaderboard/page";
import {
  CHALLENGERS_PLAYOFF_WIN_BONUS,
  CHALLENGERS_SPLIT_WINNER_BONUS,
  RELEGATION_FINE,
  SPLIT_PODIUM_BONUSES,
  WEEKLY_BONUS_POINTS,
  YEAR_END_PODIUM_SHARES,
  ZERO_WEEK_FINE,
} from "@/lib/registration";
import type {
  LeagueTier,
  RunnerSplitRow,
  SeasonSimulationResult,
} from "@/lib/league2027";

export type SplitHorizon = 1 | 2 | 3 | "FULL_YEAR";

interface LeagueTelemetryDashboardProps {
  activeDivision: LeagueTier;
  onDivisionChange: (tier: LeagueTier) => void;
  horizon?: SplitHorizon;
  onHorizonChange?: (h: SplitHorizon) => void;
  runners: EnrichedRunner[];
  simulation: SeasonSimulationResult;
  globalStats: LeaderboardGlobalStats;
  onOpenPotModal: () => void;
}

const PREMIER_HEX = "#d4af37";
const CHALLENGER_HEX = "#2dd4bf";

function fmtKm(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return "0";
  return Math.round(n).toLocaleString("en-IN");
}

function fmtDec1(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return "0.0";
  return n.toFixed(1);
}

function WeeklySparkline({
  weeklyKms,
  startWeek,
  endWeek,
  thresholdKm,
  accentHex,
}: {
  weeklyKms: readonly number[];
  startWeek: number;
  endWeek: number;
  thresholdKm: number;
  accentHex: string;
}) {
  const gradId = useId();
  const reduceMotion = useReducedMotion();
  const w = 68;
  const h = 22;
  const pad = 2;

  const vals: number[] = [];
  const lo = Math.max(1, startWeek);
  const hi = Math.max(lo, Math.min(52, endWeek));
  for (let wk = lo; wk <= hi; wk++) {
    vals.push(Math.max(0, weeklyKms[wk - 1] ?? 0));
  }

  if (vals.length < 2 || vals.every((v) => v === 0)) {
    return <span className="text-xs text-[#9aa1ad]">—</span>;
  }

  const maxV = Math.max(thresholdKm, ...vals, 1);
  const innerW = w - pad * 2;
  const innerH = h - pad * 2;

  const coords = vals.map((v, i) => {
    const x = pad + (i / (vals.length - 1)) * innerW;
    const y = pad + innerH - (Math.min(v, maxV) / maxV) * innerH;
    return { x, y };
  });

  const lineD = coords
    .map((pt, i) => `${i === 0 ? "M" : "L"} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(" ");
  const areaD = `${lineD} L ${(pad + innerW).toFixed(1)} ${(pad + innerH).toFixed(1)} L ${pad} ${(
    pad + innerH
  ).toFixed(1)} Z`;

  const lastX = pad + innerW;
  const lastVal = vals[vals.length - 1];
  const lastY = pad + innerH - (Math.min(lastVal, maxV) / maxV) * innerH;
  const hitLast = lastVal >= thresholdKm && thresholdKm > 0;
  const targetY =
    thresholdKm > 0
      ? pad + innerH - (Math.min(thresholdKm, maxV) / maxV) * innerH
      : null;

  return (
    <svg
      width={w}
      height={h}
      viewBox={`0 0 ${w} ${h}`}
      fill="none"
      aria-hidden="true"
      className="inline-block overflow-visible"
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={accentHex} stopOpacity="0.28" />
          <stop offset="100%" stopColor={accentHex} stopOpacity="0" />
        </linearGradient>
      </defs>
      {targetY !== null && (
        <line
          x1={pad}
          x2={w - pad}
          y1={targetY}
          y2={targetY}
          stroke="rgba(255,255,255,0.13)"
          strokeWidth="1"
          strokeDasharray="2 2"
        />
      )}
      <path d={areaD} fill={`url(#${gradId})`} />
      <motion.path
        d={lineD}
        stroke={accentHex}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        initial={false}
        animate={{ pathLength: 1, opacity: 1 }}
        transition={{
          duration: reduceMotion ? 0 : motionTokens.duration.normal,
          ease: motionTokens.easing.smooth,
        }}
      />
      {hitLast && (
        <circle cx={lastX} cy={lastY} r="4.5" fill="#10b981" fillOpacity="0.24" />
      )}
      <circle
        cx={lastX}
        cy={lastY}
        r="2"
        fill={hitLast ? "#10b981" : accentHex}
      />
    </svg>
  );
}

export default function LeagueTelemetryDashboard({
  activeDivision,
  onDivisionChange,
  horizon: controlledHorizon,
  onHorizonChange,
  runners,
  simulation,
  globalStats,
  onOpenPotModal,
}: LeagueTelemetryDashboardProps) {
  const router = useRouter();
  const reduceMotion = useReducedMotion();

  const defaultSplitId = simulation.activeSplit.split.id;
  const [internalHorizon, setInternalHorizon] = useState<SplitHorizon>(defaultSplitId);
  const [hoveredRow, setHoveredRow] = useState<string | null>(null);
  const horizon = controlledHorizon ?? internalHorizon;
  const setHorizon = (h: SplitHorizon) => {
    setInternalHorizon(h);
    onHorizonChange?.(h);
  };

  const isPremier = activeDivision === "LEAGUE_1";
  const accentHex = isPremier ? PREMIER_HEX : CHALLENGER_HEX;
  const accentRgb = isPremier ? "212, 175, 55" : "45, 212, 191";

  const runnerMap = useMemo(() => {
    const m = new Map<string, EnrichedRunner>();
    for (const r of runners) {
      m.set(r.name.trim().toLowerCase(), r);
    }
    return m;
  }, [runners]);

  const selectedSplitEval = useMemo(() => {
    if (horizon === "FULL_YEAR") return simulation.activeSplit;
    return simulation.splits[horizon - 1] ?? simulation.activeSplit;
  }, [horizon, simulation]);

  const isLiveSplit =
    horizon !== "FULL_YEAR" &&
    selectedSplitEval.split.id === simulation.activeSplit.split.id;
  const isCompletedSplit =
    horizon !== "FULL_YEAR" &&
    globalStats.currentWeek > selectedSplitEval.split.playoffWeek;

  const divisionRows: RunnerSplitRow[] = useMemo(() => {
    const base =
      activeDivision === "LEAGUE_1"
        ? selectedSplitEval.league1
        : selectedSplitEval.subLeague;

    if (horizon !== "FULL_YEAR") {
      return base;
    }

    const split3OrActive =
      globalStats.currentWeek >= 35 ? simulation.splits[2] : simulation.activeSplit;
    const targetList =
      activeDivision === "LEAGUE_1"
        ? split3OrActive.league1
        : split3OrActive.subLeague;

    return [...targetList]
      .map((row) => {
        const full = runnerMap.get(row.name.trim().toLowerCase());
        return {
          ...row,
          yearlyKmToDate: full?.yearlyKm ?? row.yearlyKmToDate,
          annualCompletionPct: full?.completion ?? row.annualCompletionPct,
        };
      })
      .sort((a, b) => {
        if (b.annualCompletionPct !== a.annualCompletionPct) {
          return b.annualCompletionPct - a.annualCompletionPct;
        }
        return b.yearlyKmToDate - a.yearlyKmToDate;
      })
      .map((row, idx) => ({
        ...row,
        position: idx + 1,
      }));
  }, [
    activeDivision,
    horizon,
    selectedSplitEval,
    simulation,
    globalStats.currentWeek,
    runnerMap,
  ]);

  // Accurate Year-End Dynamic Pool (50% / 30% / 20% of remaining penaltyFund)
  const yearEndPodiumByName = useMemo(() => {
    const split3OrActive =
      globalStats.currentWeek >= 35 ? simulation.splits[2] : simulation.activeSplit;
    const rankedByPct = [...split3OrActive.league1]
      .map((r) => {
        const full = runnerMap.get(r.name.trim().toLowerCase());
        return {
          nameKey: r.name.trim().toLowerCase(),
          pct: full?.completion ?? r.annualCompletionPct,
          km: full?.yearlyKm ?? r.yearlyKmToDate,
        };
      })
      .sort((a, b) => (b.pct !== a.pct ? b.pct - a.pct : b.km - a.km));

    const map = new Map<string, { cashInr: number; sharePct: number }>();
    rankedByPct.slice(0, 3).forEach((item, idx) => {
      const share = YEAR_END_PODIUM_SHARES[idx] ?? 0;
      map.set(item.nameKey, {
        cashInr: Math.round(globalStats.penaltyFund * share),
        sharePct: Math.round(share * 100),
      });
    });
    return map;
  }, [simulation, globalStats.currentWeek, globalStats.penaltyFund, runnerMap]);

  const l1Count = selectedSplitEval.league1.length;
  const subCount = selectedSplitEval.subLeague.length;
  const playoff = selectedSplitEval.playoff;
  const leaderRow = divisionRows[0] ?? null;
  const runnerUpRow = divisionRows[1] ?? null;
  const autoRelegated =
    selectedSplitEval.league1.find((r) => r.zone === "AUTO_RELEGATE") ?? null;
  const autoPromoted =
    selectedSplitEval.subLeague.find((r) => r.zone === "AUTO_PROMOTE") ?? null;

  const splitSpanWeeks =
    selectedSplitEval.split.playoffWeek - selectedSplitEval.split.regularStartWeek + 1;
  const elapsedInSplit = Math.max(
    0,
    Math.min(
      splitSpanWeeks,
      globalStats.currentWeek - selectedSplitEval.split.regularStartWeek + 1
    )
  );
  const splitProgressPct =
    horizon === "FULL_YEAR"
      ? Math.min(100, (globalStats.currentWeek / 52) * 100)
      : Math.min(100, (elapsedInSplit / Math.max(1, splitSpanWeeks)) * 100);

  const formEndWeek =
    horizon === "FULL_YEAR"
      ? globalStats.currentWeek
      : Math.min(globalStats.currentWeek, selectedSplitEval.split.playoffWeek);

  const sparkStartWeek =
    horizon === "FULL_YEAR"
      ? Math.max(1, globalStats.currentWeek - 11)
      : selectedSplitEval.split.regularStartWeek;

  return (
    <div className="space-y-5">
      {/* ── 1. DIVISION & SPLIT SWITCHER ── */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        {/* Large League Switcher (Concentric radii: outer rounded-2xl p-1, inner rounded-xl) */}
        <div
          className="mm-obsidian-rail inline-flex w-full items-center rounded-2xl border border-white/[0.08] p-1 sm:w-auto"
          role="tablist"
          aria-label="Division"
        >
          <button
            type="button"
            role="tab"
            aria-selected={isPremier}
            onClick={() => onDivisionChange("LEAGUE_1")}
            className={`relative flex min-h-[42px] flex-1 cursor-pointer items-center justify-center gap-2.5 rounded-xl px-4 py-2 text-xs font-semibold transition-[color,transform] duration-150 active:scale-[0.98] sm:flex-initial sm:px-5 sm:text-[13px] ${
              isPremier ? "text-white" : "text-[#8a8f98] hover:text-[#d0d6e0]"
            }`}
          >
            {isPremier && (
              <motion.span
                layoutId="mm-division-pill"
                transition={reduceMotion ? { duration: 0 } : springs.pill}
                className="mm-machined-pill pointer-events-none absolute inset-0 overflow-hidden rounded-xl"
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-x-3 bottom-0 h-[1.5px] opacity-85"
                  style={{
                    background: `linear-gradient(90deg, transparent, ${PREMIER_HEX}, transparent)`,
                    boxShadow: `0 0 10px ${PREMIER_HEX}`,
                  }}
                />
              </motion.span>
            )}
            <span
              className="relative z-10 h-2 w-2 rounded-full transition-opacity duration-200"
              style={{
                backgroundColor: PREMIER_HEX,
                opacity: isPremier ? 1 : 0.45,
                boxShadow: isPremier ? `0 0 8px ${PREMIER_HEX}99` : "none",
              }}
            />
            <span className="relative z-10">Premier League</span>
            <span className="relative z-10 rounded-md bg-white/[0.07] px-1.5 py-0.5 font-mono text-[11px] tabular-nums text-[#d0d6e0]">
              {l1Count}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={!isPremier}
            onClick={() => onDivisionChange("SUB_LEAGUE")}
            className={`relative flex min-h-[42px] flex-1 cursor-pointer items-center justify-center gap-2.5 rounded-xl px-4 py-2 text-xs font-semibold transition-[color,transform] duration-150 active:scale-[0.98] sm:flex-initial sm:px-5 sm:text-[13px] ${
              !isPremier ? "text-white" : "text-[#8a8f98] hover:text-[#d0d6e0]"
            }`}
          >
            {!isPremier && (
              <motion.span
                layoutId="mm-division-pill"
                transition={reduceMotion ? { duration: 0 } : springs.pill}
                className="mm-machined-pill pointer-events-none absolute inset-0 overflow-hidden rounded-xl"
              >
                <span
                  aria-hidden="true"
                  className="absolute inset-x-3 bottom-0 h-[1.5px] opacity-85"
                  style={{
                    background: `linear-gradient(90deg, transparent, ${CHALLENGER_HEX}, transparent)`,
                    boxShadow: `0 0 10px ${CHALLENGER_HEX}`,
                  }}
                />
              </motion.span>
            )}
            <span
              className="relative z-10 h-2 w-2 rounded-full transition-opacity duration-200"
              style={{
                backgroundColor: CHALLENGER_HEX,
                opacity: !isPremier ? 1 : 0.45,
                boxShadow: !isPremier ? `0 0 8px ${CHALLENGER_HEX}99` : "none",
              }}
            />
            <span className="relative z-10">Challengers League</span>
            <span className="relative z-10 rounded-md bg-white/[0.07] px-1.5 py-0.5 font-mono text-[11px] tabular-nums text-[#d0d6e0]">
              {subCount}
            </span>
          </button>
        </div>

        {/* Split Horizon Dropdown */}
        <SleekDropdown<SplitHorizon>
          value={horizon}
          onChange={setHorizon}
          prefixLabel="Split"
          ariaLabel="Select season split"
          align="right"
          minMenuWidthPx={235}
          options={[
            ...simulation.splits.map((s): SleekDropdownOption<SplitHorizon> => {
              const current = s.split.id === simulation.activeSplit.split.id;
              return {
                value: s.split.id,
                label: `Split 0${s.split.id}`,
                sublabel: s.split.months,
                dotColor: current ? accentHex : undefined,
                badge: current ? "Live" : undefined,
              };
            }),
            {
              value: "FULL_YEAR",
              label: "Full Year",
              sublabel: "Target %",
            },
          ]}
        />
      </div>

      {/* ── 2. STEPPED PODIUM / PROMOTION GATE ── */}
      {isPremier && divisionRows.length > 0 && (() => {
        const top3 = divisionRows.slice(0, 3);
        const leaderScore =
          horizon === "FULL_YEAR"
            ? (runnerMap.get(top3[0].name.trim().toLowerCase())?.completion ??
                top3[0].annualCompletionPct)
            : top3[0].splitPoints;

        const plinthConfigs = [
          {
            idx: 0,
            orderCls: "order-2",
            heightCls: "min-h-[164px] sm:min-h-[252px]",
            plinthCls: "mm-plinth-gold z-20",
            rimGradient:
              "linear-gradient(90deg, transparent 0%, #f5d87a 32%, #d4af37 50%, #f5d87a 68%, transparent 100%)",
            labelColor: "#f0d57b",
            badgeCls:
              "border-[#d4af37]/35 bg-[#d4af37]/12 text-[#f5df8c] shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]",
            numeralColor: "rgba(212, 175, 55, 0.10)",
            scoreSizeCls: "text-[26px] sm:text-[50px]",
            title: "1st Place",
            shortTitle: "1st",
            accentBar: "#d4af37",
            riseDelay: 0.12,
          },
          {
            idx: 1,
            orderCls: "order-1",
            heightCls: "min-h-[136px] sm:min-h-[212px]",
            plinthCls: "mm-plinth-silver z-10",
            rimGradient:
              "linear-gradient(90deg, transparent 0%, #e2e8f0 35%, #94a3b8 55%, transparent 100%)",
            labelColor: "#cbd5e1",
            badgeCls:
              "border-slate-300/25 bg-slate-200/[0.08] text-slate-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]",
            numeralColor: "rgba(203, 213, 225, 0.08)",
            scoreSizeCls: "text-[22px] sm:text-[38px]",
            title: "2nd Place",
            shortTitle: "2nd",
            accentBar: "#cbd5e1",
            riseDelay: 0.06,
          },
          {
            idx: 2,
            orderCls: "order-3",
            heightCls: "min-h-[120px] sm:min-h-[186px]",
            plinthCls: "mm-plinth-bronze z-10",
            rimGradient:
              "linear-gradient(90deg, transparent 0%, #e9b27e 35%, #b87333 58%, transparent 100%)",
            labelColor: "#e2b184",
            badgeCls:
              "border-[#cd7f32]/30 bg-[#cd7f32]/12 text-[#ebc198] shadow-[inset_0_1px_0_rgba(255,255,255,0.10)]",
            numeralColor: "rgba(205, 127, 50, 0.09)",
            scoreSizeCls: "text-[20px] sm:text-[35px]",
            title: "3rd Place",
            shortTitle: "3rd",
            accentBar: "#cd7f32",
            riseDelay: 0,
          },
        ];

        const podiumSet = new Set(top3.map((r) => r.name));
        const isPodiumHovered = hoveredRow !== null && podiumSet.has(hoveredRow);

        return (
          <section
            aria-label="Premier League Podium"
            data-division="premier"
            className="mm-podium-stage pt-2 sm:pt-4"
            onMouseLeave={() => setHoveredRow(null)}
          >
            <div
              data-division="premier"
              className="mm-podium-horizon grid grid-cols-3 items-end gap-2 pb-0 sm:gap-3.5"
            >
              {plinthConfigs.map((cfg) => {
                const row = top3[cfg.idx];
                if (!row) return null;

                const full = runnerMap.get(row.name.trim().toLowerCase());
                const ytd = full?.yearlyKm ?? row.yearlyKmToDate;
                const pct = full?.completion ?? row.annualCompletionPct;
                const splitPrize = SPLIT_PODIUM_BONUSES[cfg.idx] ?? 0;
                const yePrize = yearEndPodiumByName.get(row.name.trim().toLowerCase());
                const isFirst = cfg.idx === 0;
                const isActive = hoveredRow === row.name;
                const isDimmed = isPodiumHovered && !isActive;

                const rowScore = horizon === "FULL_YEAR" ? pct : row.splitPoints;
                const gap = Math.max(0, leaderScore - rowScore);
                const bonusPts = row.bonusWeeksHit * WEEKLY_BONUS_POINTS;
                const totalPts = Math.max(1, row.regularSplitKm + bonusPts);
                const kmSharePct = Math.min(100, Math.round((row.regularSplitKm / totalPts) * 100));

                return (
                  <motion.div
                    key={`plinth-${horizon}-${row.name}`}
                    initial={reduceMotion ? false : { opacity: 0, y: 20 }}
                    animate={{ opacity: isDimmed ? 0.58 : 1, y: isActive ? -5 : 0 }}
                    transition={
                      reduceMotion
                        ? { duration: 0 }
                        : {
                            opacity: { duration: 0.28, delay: cfg.riseDelay },
                            y: { type: "spring", stiffness: 280, damping: 26, delay: cfg.riseDelay * 0.6 },
                          }
                    }
                    className={`${cfg.orderCls} relative`}
                    onMouseEnter={() => setHoveredRow(row.name)}
                  >
                    <Link
                      href={`/runners/${encodeURIComponent(row.name)}`}
                      aria-label={`${cfg.title}: ${row.name}, ${
                        horizon === "FULL_YEAR"
                          ? `${pct.toFixed(1)}% of yearly target`
                          : `${Math.round(row.splitPoints)} points`
                      }${!isFirst && gap > 0 ? `, ${Math.round(gap)} behind leader` : ""}`}
                      className={`mm-plinth ${cfg.plinthCls} ${cfg.heightCls} group flex flex-col justify-between p-2.5 sm:p-5`}
                    >
                      {/* Brushed metallic top rim */}
                      <span
                        aria-hidden="true"
                        className="mm-plinth-rim"
                        style={{ background: cfg.rimGradient }}
                      />

                      {/* Overhead spotlight cone for #1 */}
                      {isFirst && (
                        <>
                          <span
                            aria-hidden="true"
                            className="pointer-events-none absolute inset-x-0 top-0 h-32"
                            style={{
                              background:
                                "radial-gradient(85% 100% at 50% 0%, rgba(212,175,55,0.20) 0%, rgba(212,175,55,0.05) 55%, transparent 80%)",
                            }}
                          />
                          <span
                            aria-hidden="true"
                            className="mm-leader-shimmer pointer-events-none absolute inset-0"
                          />
                        </>
                      )}

                      {/* Top metadata row: rank label + prize badge */}
                      <div className="relative z-10 flex items-center justify-between gap-1 sm:gap-2">
                        <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
                          <span
                            className="truncate font-mono text-[9.5px] font-semibold uppercase tracking-[0.1em] tabular-nums sm:text-[11px] sm:tracking-[0.14em]"
                            style={{ color: cfg.labelColor }}
                          >
                            <span className="sm:hidden">{cfg.shortTitle}</span>
                            <span className="hidden sm:inline">{cfg.title}</span>
                          </span>
                          {!isFirst && gap > 0 && (
                            <span className="hidden rounded-full border border-white/[0.1] bg-black/45 px-2 py-0.5 font-mono text-[10px] tabular-nums text-[#b0b7c3] sm:inline-flex">
                              {horizon === "FULL_YEAR"
                                ? `−${gap.toFixed(1)}%`
                                : `−${Math.round(gap)} pts`}
                            </span>
                          )}
                        </div>

                        <span
                          className={`shrink-0 rounded-full border px-1.5 py-0.5 text-[9px] font-medium tabular-nums sm:px-2.5 sm:text-[10.5px] ${cfg.badgeCls}`}
                        >
                          {horizon === "FULL_YEAR"
                            ? `${yePrize?.sharePct ?? 0}%`
                            : `+₹${splitPrize >= 1000 ? `${(splitPrize / 1000).toFixed(0)}k` : splitPrize}`}
                        </span>
                      </div>

                      {/* Middle hero focal point: name + giant tabular display score */}
                      <div className="relative z-10 mt-2 sm:mt-auto sm:pb-4">
                        <div className="flex items-baseline gap-2">
                          <span className="truncate text-[13px] font-semibold tracking-tight text-white transition-colors group-hover:text-[#f5df8c] sm:text-2xl">
                            {row.name}
                          </span>
                          {isFirst && (
                            <span className="hidden rounded border border-[#d4af37]/30 bg-[#d4af37]/10 px-1.5 py-0.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[#f0d57b] sm:inline-block">
                              Leader
                            </span>
                          )}
                        </div>

                        <div className="mt-1 flex items-baseline gap-1 tabular-nums sm:gap-1.5">
                          {horizon === "FULL_YEAR" ? (
                            <span
                              className={`${cfg.scoreSizeCls} font-semibold leading-none tracking-[-0.04em] text-white`}
                            >
                              <RollingNumber value={pct} decimals={1} suffix="%" />
                            </span>
                          ) : (
                            <>
                              <span
                                className={`${cfg.scoreSizeCls} font-semibold leading-none tracking-[-0.04em] text-white`}
                              >
                                <RollingNumber value={Math.round(row.splitPoints)} />
                              </span>
                              <span className="font-mono text-[9px] uppercase tracking-[0.08em] text-[#9aa1ad] sm:text-xs sm:tracking-[0.1em]">
                                pts
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Bottom footer: split composition micro-bar + quiet mono labels */}
                      <div className="relative z-10 mt-2 border-t border-white/[0.06] pt-2 sm:mt-3 sm:pt-2.5">
                        {horizon !== "FULL_YEAR" && (
                          <div
                            aria-hidden="true"
                            className="mb-1.5 flex h-[2.5px] w-full overflow-hidden rounded-full bg-white/[0.08] sm:mb-2 sm:h-[3px]"
                          >
                            <span
                              className="h-full transition-[width] duration-500"
                              style={{
                                width: `${kmSharePct}%`,
                                backgroundColor: cfg.accentBar,
                                opacity: isFirst ? 0.9 : 0.65,
                              }}
                            />
                            <span
                              className="h-full bg-emerald-400/80 transition-[width] duration-500"
                              style={{ width: `${Math.max(0, 100 - kmSharePct)}%` }}
                            />
                          </div>
                        )}

                        <div className="flex items-center justify-between gap-1 font-mono text-[9px] tabular-nums text-[#9aa1ad] sm:gap-2 sm:text-[10.5px]">
                          <span className="truncate">
                            {horizon === "FULL_YEAR"
                              ? `${fmtKm(ytd)} km`
                              : `${row.regularSplitKm} + ${bonusPts}`}
                          </span>
                          <span className={pct >= 100 ? "shrink-0 text-emerald-300" : "shrink-0 text-[#b0b7c3]"}>
                            {pct.toFixed(0)}%
                          </span>
                        </div>
                      </div>
                    </Link>
                  </motion.div>
                );
              })}
            </div>
          </section>
        );
      })()}

      {!isPremier && horizon !== "FULL_YEAR" && divisionRows.length >= 2 && (() => {
        const top2 = divisionRows.slice(0, 2);
        const leaderScore = top2[0].splitPoints;
        const gateSet = new Set(top2.map((r) => r.name));
        const isGateHovered = hoveredRow !== null && gateSet.has(hoveredRow);

        return (
          <section
            aria-label="Challengers League Promotion Race"
            data-division="challengers"
            className="mm-podium-stage pt-2 sm:pt-3"
            onMouseLeave={() => setHoveredRow(null)}
          >
            <div
              data-division="challengers"
              className="mm-podium-horizon grid grid-cols-2 items-end gap-2 sm:gap-3.5"
            >
              {top2.map((row, idx) => {
                const full = runnerMap.get(row.name.trim().toLowerCase());
                const pct = full?.completion ?? row.annualCompletionPct;
                const isAuto = idx === 0;
                const gap = Math.max(0, leaderScore - row.splitPoints);
                const bonusPts = row.bonusWeeksHit * WEEKLY_BONUS_POINTS;
                const isActive = hoveredRow === row.name;
                const isDimmed = isGateHovered && !isActive;

                return (
                  <motion.div
                    key={`chal-plinth-${horizon}-${row.name}`}
                    initial={reduceMotion ? false : { opacity: 0, y: 18 }}
                    animate={{ opacity: isDimmed ? 0.6 : 1, y: isActive ? -4 : 0 }}
                    transition={
                      reduceMotion
                        ? { duration: 0 }
                        : {
                            opacity: { duration: 0.28, delay: isAuto ? 0.08 : 0 },
                            y: { type: "spring", stiffness: 280, damping: 26 },
                          }
                    }
                    onMouseEnter={() => setHoveredRow(row.name)}
                  >
                    <Link
                      href={`/runners/${encodeURIComponent(row.name)}`}
                      className={`mm-plinth group flex flex-col justify-between p-3 sm:p-5 ${
                        isAuto
                          ? "mm-plinth-teal min-h-[154px] sm:min-h-[208px]"
                          : "mm-plinth-amber min-h-[132px] sm:min-h-[178px]"
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="mm-plinth-rim"
                        style={{
                          background: isAuto
                            ? "linear-gradient(90deg, transparent 0%, #5eead4 35%, #2dd4bf 55%, transparent 100%)"
                            : "linear-gradient(90deg, transparent 0%, #fde68a 35%, #fbbf24 55%, transparent 100%)",
                        }}
                      />
                      <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2">
                          <span
                            className="font-mono text-[11px] font-semibold uppercase tracking-[0.12em] tabular-nums"
                            style={{ color: isAuto ? CHALLENGER_HEX : "#fbbf24" }}
                          >
                            {isAuto ? "Auto-Promote ↑" : `Wk ${selectedSplitEval.split.playoffWeek} Playoff`}
                          </span>
                          {!isAuto && gap > 0 && (
                            <span className="rounded-full border border-white/[0.09] bg-black/40 px-2 py-0.5 font-mono text-[10px] tabular-nums text-[#9aa0aa]">
                              −{Math.round(gap)} pts
                            </span>
                          )}
                        </div>

                        {isAuto ? (
                          <span className="rounded-full border border-[#2dd4bf]/30 bg-[#2dd4bf]/12 px-2.5 py-0.5 text-[10.5px] font-medium tabular-nums text-[#5eead4]">
                            +₹{CHALLENGERS_SPLIT_WINNER_BONUS} split
                          </span>
                        ) : isCompletedSplit ? (
                          selectedSplitEval.playoff?.challengerPromoted ? (
                            <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[10.5px] font-medium tabular-nums text-emerald-300">
                              +₹{CHALLENGERS_PLAYOFF_WIN_BONUS} Playoff won ↑
                            </span>
                          ) : (
                            <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[10.5px] font-medium text-[#8a8f98]">
                              Playoff lost
                            </span>
                          )
                        ) : (
                          <span className="rounded-full border border-amber-500/25 bg-amber-500/10 px-2.5 py-0.5 text-[10.5px] font-medium tabular-nums text-amber-200">
                            +₹{CHALLENGERS_PLAYOFF_WIN_BONUS} if won
                          </span>
                        )}
                      </div>

                      <div className="relative z-10 mt-4 flex items-end justify-between gap-4 sm:mt-auto">
                        <div className="min-w-0">
                          <div className="truncate text-xl font-semibold tracking-tight text-white transition-transform duration-200 group-hover:translate-x-0.5 sm:text-2xl">
                            {row.name}
                          </div>
                          <div className="mt-1 font-mono text-[10.5px] tabular-nums text-[#8a8f98]">
                            {row.regularSplitKm} km + {bonusPts} bonus · {pct.toFixed(0)}% yr
                          </div>
                        </div>

                        <div className="shrink-0 text-right tabular-nums">
                          <div
                            className={`${
                              isAuto ? "text-[38px] sm:text-[44px]" : "text-[32px] sm:text-[36px]"
                            } font-semibold leading-none tracking-[-0.04em] text-white`}
                          >
                            <RollingNumber value={Math.round(row.splitPoints)} />
                          </div>
                          <div className="mt-1 font-mono text-[10px] uppercase tracking-[0.12em] text-[#8a8f98]">
                            pts
                          </div>
                        </div>
                      </div>
                    </Link>
                  </motion.div>
                );
              })}
            </div>
          </section>
        );
      })()}

      {/* ── 3. THE HERO STANDINGS TABLE (Plane 2 — Recessed Ledger) ── */}
      <SpotlightSurface
        as="section"
        accentRgb={accentRgb}
        radiusPx={340}
        className="mm-ledger-slab overflow-hidden rounded-2xl border border-white/[0.075]"
      >
        {/* Table Masthead */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] bg-white/[0.012] px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="h-2 w-2 rounded-full transition-[background-color,box-shadow] duration-500"
              style={{
                backgroundColor: accentHex,
                boxShadow: `0 0 10px ${accentHex}88`,
              }}
            />
            <h2 className="text-sm font-semibold tracking-tight text-white">
              {isPremier ? "Premier League" : "Challengers League"}{" "}
              <span className="font-normal text-[#8a8f98]">
                ·{" "}
                {horizon === "FULL_YEAR"
                  ? "Full Year Target %"
                  : `${selectedSplitEval.split.months}`}
              </span>
            </h2>
          </div>

          <span className="text-xs text-[#8a8f98]">
            {horizon === "FULL_YEAR"
              ? "100% target unlocks Base Pot"
              : `1 km = 1 pt · +${WEEKLY_BONUS_POINTS} weekly target bonus`}
          </span>
        </div>

        {/* Mobile Cards (< md) */}
        <div className="relative z-10 divide-y divide-white/[0.06] md:hidden">
          {divisionRows.length === 0 ? (
            <div className="px-4 py-12 text-center text-xs text-[#8a8f98]">
              No runners seeded in this division yet.
            </div>
          ) : (
            divisionRows.map((row, idx) => {
              const full = runnerMap.get(row.name.trim().toLowerCase());
              const yearlyKm = full?.yearlyKm ?? row.yearlyKmToDate;
              const annualTarget = full?.annualTarget ?? row.annualTargetKm;
              const completion = full?.completion ?? row.annualCompletionPct;
              const weeklyKms = full?.weeklyKms ?? [];
              const nameKey = row.name.trim().toLowerCase();

              const splitPodiumPrize =
                isPremier && horizon !== "FULL_YEAR" && idx < 3
                  ? SPLIT_PODIUM_BONUSES[idx]
                  : null;
              const chalAutoPrize =
                !isPremier && horizon !== "FULL_YEAR" && idx === 0
                  ? CHALLENGERS_SPLIT_WINNER_BONUS
                  : null;
              const chalPlayoffPrize =
                !isPremier && horizon !== "FULL_YEAR" && idx === 1
                  ? isCompletedSplit
                    ? selectedSplitEval.playoff?.challengerPromoted
                      ? CHALLENGERS_PLAYOFF_WIN_BONUS
                      : null
                    : CHALLENGERS_PLAYOFF_WIN_BONUS
                  : null;
              const yePrize =
                isPremier && horizon === "FULL_YEAR"
                  ? yearEndPodiumByName.get(nameKey)
                  : undefined;

              const startWk = Math.max(1, formEndWeek - 4);
              const last5: Array<{ weekNum: number; km: number }> = [];
              for (let w = startWk; w <= formEndWeek; w++) {
                last5.push({
                  weekNum: w,
                  km: full?.hasWeeklyLogs ? weeklyKms[w - 1] ?? 0 : 0,
                });
              }

              const isAutoDrop = horizon !== "FULL_YEAR" && row.zone === "AUTO_RELEGATE";
              const isPlayoffDef = horizon !== "FULL_YEAR" && row.zone === "PLAYOFF_DEFENDER";
              const isAutoPromo = horizon !== "FULL_YEAR" && row.zone === "AUTO_PROMOTE";
              const isPlayoffChal =
                horizon !== "FULL_YEAR" && row.zone === "PLAYOFF_CHALLENGER";

              const hasL1CutlineAbove =
                horizon !== "FULL_YEAR" &&
                isPremier &&
                idx === 4 &&
                divisionRows.length >= 5;
              const hasSubCutlineAbove =
                horizon !== "FULL_YEAR" &&
                !isPremier &&
                idx === 2 &&
                divisionRows.length > 2;

              const statusTag = isAutoDrop
                ? { label: "Relegation", cls: "text-rose-400" }
                : isAutoPromo
                ? { label: "Auto ↑", cls: "text-[#5eead4]" }
                : isPlayoffDef || isPlayoffChal
                ? { label: "Playoff", cls: "text-amber-300" }
                : row.badgeEnteringSplit === "RELEGATED"
                ? { label: "↓ Rel", cls: "text-rose-400" }
                : row.badgeEnteringSplit === "PROMOTED"
                ? { label: "↑ Pro", cls: "text-emerald-400" }
                : null;

              return (
                <div
                  key={`mob-${row.name}`}
                  onClick={() => router.push(`/runners/${encodeURIComponent(row.name)}`)}
                  className={`cursor-pointer p-4 transition-colors active:bg-white/[0.04] ${
                    hasL1CutlineAbove
                      ? "border-t border-t-rose-500/40"
                      : hasSubCutlineAbove
                      ? "border-t border-t-[#2dd4bf]/35"
                      : ""
                  }`}
                >
                  {/* Row 1: Rank + Name + Score */}
                  <div className="flex items-baseline justify-between gap-3">
                    <div className="flex min-w-0 items-baseline gap-2.5">
                      <span
                        className="w-5 shrink-0 font-mono text-xs font-semibold tabular-nums"
                        style={{
                          color:
                            idx === 0
                              ? accentHex
                              : isAutoDrop
                              ? "#fb7185"
                              : "#8a8f98",
                        }}
                      >
                        {String(row.position).padStart(2, "0")}
                      </span>
                      <span className="truncate text-[15px] font-semibold tracking-tight text-white">
                        {row.name}
                      </span>
                      {statusTag && (
                        <span className={`shrink-0 text-[11px] font-medium ${statusTag.cls}`}>
                          {statusTag.label}
                        </span>
                      )}
                    </div>

                    <div className="shrink-0 text-right tabular-nums">
                      {horizon === "FULL_YEAR" ? (
                        <span className="text-base font-semibold text-white">
                          <RollingNumber value={completion} decimals={1} suffix="%" />
                        </span>
                      ) : (
                        <>
                          <span className="text-base font-semibold text-white">
                            <RollingNumber value={Math.round(row.splitPoints)} />
                          </span>
                          <span className="ml-1 text-[11px] text-[#8a8f98]">pts</span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Row 2: Key Sub-stats + Sparkline */}
                  <div className="mt-2 flex items-center justify-between gap-3 text-xs tabular-nums text-[#8a8f98]">
                    <span>
                      Latest (W{formEndWeek}):{" "}
                      <strong
                        className={
                          isLiveSplit && row.currentWeekBonusEarned
                            ? "font-medium text-emerald-400"
                            : "font-medium text-[#d0d6e0]"
                        }
                      >
                        {fmtDec1(row.currentWeekKm)}
                      </strong>{" "}
                      · YTD:{" "}
                      <strong className="font-medium text-[#d0d6e0]">
                        {fmtKm(yearlyKm)}
                      </strong>
                      /{annualTarget > 0 ? fmtKm(annualTarget) : "—"} ({completion.toFixed(0)}%)
                    </span>

                    {full?.hasWeeklyLogs && (
                      <WeeklySparkline
                        weeklyKms={weeklyKms}
                        startWeek={sparkStartWeek}
                        endWeek={formEndWeek}
                        thresholdKm={row.bonusThresholdKm}
                        accentHex={accentHex}
                      />
                    )}
                  </div>

                  {/* Row 3: 5-Week Form Dots + Prize/Wallet */}
                  <div className="mt-2.5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1">
                      {full?.hasWeeklyLogs ? (
                        last5.map((wk) => {
                          const hitBonus = wk.km > 0 && wk.km >= row.bonusThresholdKm;
                          const active = wk.km > 0;
                          const cls = hitBonus
                            ? "bg-emerald-500/90 text-neutral-950"
                            : active
                            ? "bg-white/[0.12] text-[#d0d6e0]"
                            : "bg-rose-500/25 text-rose-300 border border-rose-500/35";
                          return (
                            <span
                              key={wk.weekNum}
                              className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[9.5px] font-semibold tabular-nums ${cls}`}
                            >
                              {active ? Math.round(wk.km) : "0"}
                            </span>
                          );
                        })
                      ) : (
                        <span className="text-[11px] text-[#9aa1ad]">Sheet YTD</span>
                      )}
                    </div>

                    <div className="text-xs font-medium tabular-nums">
                      {splitPodiumPrize ? (
                        <span className="text-[#e5c76b]">
                          +₹{splitPodiumPrize.toLocaleString("en-IN")} split
                        </span>
                      ) : chalAutoPrize ? (
                        <span className="text-[#5eead4]">
                          +₹{chalAutoPrize.toLocaleString("en-IN")} split
                        </span>
                      ) : chalPlayoffPrize ? (
                        <span className={isCompletedSplit ? "text-emerald-400" : "text-amber-300"}>
                          {isCompletedSplit
                            ? `+₹${chalPlayoffPrize} Playoff`
                            : `+₹${chalPlayoffPrize} if Playoff`}
                        </span>
                      ) : yePrize ? (
                        <span className="text-[#e5c76b]">
                          {yePrize.sharePct}% pool (₹{yePrize.cashInr.toLocaleString("en-IN")})
                        </span>
                      ) : full && full.netWalletInr > 0 ? (
                        <span className="text-emerald-400">
                          +₹{full.netWalletInr.toLocaleString("en-IN")}
                        </span>
                      ) : full && full.netWalletInr < 0 ? (
                        <span className="text-rose-400">
                          −₹{Math.abs(full.netWalletInr).toLocaleString("en-IN")}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Desktop Standings Table (>= md) */}
        <div
          className="relative z-10 hidden overflow-x-auto md:block"
          onMouseLeave={() => setHoveredRow(null)}
        >
          <table className="w-full min-w-[900px] border-collapse text-left">
            <thead>
              <tr className="border-b border-white/[0.07] bg-white/[0.018] text-[11px] font-medium text-[#8a8f98]">
                <th className="w-12 py-3 pl-6 pr-2">Pos</th>
                <th className="py-3 px-3">Runner</th>
                <th
                  className="py-3 px-3 text-right"
                  title={`Latest logged week (Week ${formEndWeek})`}
                >
                  Latest wk (W{formEndWeek})
                </th>
                <th className="py-3 px-3 text-right" title="Floored Split KM">
                  Split km
                </th>
                <th className="py-3 px-3 text-right" title="Weekly Target Bonuses (+10 each)">
                  Bonuses
                </th>
                <th className="py-3 px-3 text-right" title="Year-to-Date / Yearly Target">
                  YTD / Target
                </th>
                <th className="py-3 px-3 text-right">Year %</th>
                <th className="py-3 px-3 text-right font-semibold text-white">
                  {horizon === "FULL_YEAR" ? "Rank %" : "Points"}
                </th>
                <th className="py-3 px-3 text-center">Trend</th>
                <th className="py-3 px-3 text-center">Last 5 wks</th>
                <th className="py-3 pl-3 pr-6 text-right">Stakes</th>
              </tr>
            </thead>

            <tbody>
              {divisionRows.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-14 text-center text-xs text-[#8a8f98]">
                    No runners seeded in this division yet.
                  </td>
                </tr>
              ) : (
                divisionRows.map((row, idx) => {
                  const full = runnerMap.get(row.name.trim().toLowerCase());
                  const yearlyKm = full?.yearlyKm ?? row.yearlyKmToDate;
                  const annualTarget = full?.annualTarget ?? row.annualTargetKm;
                  const completion = full?.completion ?? row.annualCompletionPct;
                  const totalFine = full?.mafiaFine ?? 0;
                  const weeklyKms = full?.weeklyKms ?? [];
                  const nameKey = row.name.trim().toLowerCase();

                  const splitPodiumPrize =
                    isPremier && horizon !== "FULL_YEAR" && idx < 3
                      ? SPLIT_PODIUM_BONUSES[idx]
                      : null;
                  const chalAutoPrize =
                    !isPremier && horizon !== "FULL_YEAR" && idx === 0
                      ? CHALLENGERS_SPLIT_WINNER_BONUS
                      : null;
                  const chalPlayoffPrize =
                    !isPremier && horizon !== "FULL_YEAR" && idx === 1
                      ? isCompletedSplit
                        ? selectedSplitEval.playoff?.challengerPromoted
                          ? CHALLENGERS_PLAYOFF_WIN_BONUS
                          : null
                        : CHALLENGERS_PLAYOFF_WIN_BONUS
                      : null;
                  const yePrize =
                    isPremier && horizon === "FULL_YEAR"
                      ? yearEndPodiumByName.get(nameKey)
                      : undefined;

                  const startWk = Math.max(1, formEndWeek - 4);
                  const last5: Array<{ weekNum: number; km: number }> = [];
                  for (let w = startWk; w <= formEndWeek; w++) {
                    last5.push({
                      weekNum: w,
                      km: full?.hasWeeklyLogs ? weeklyKms[w - 1] ?? 0 : 0,
                    });
                  }

                  const isAutoDrop = horizon !== "FULL_YEAR" && row.zone === "AUTO_RELEGATE";
                  const isPlayoffDef =
                    horizon !== "FULL_YEAR" && row.zone === "PLAYOFF_DEFENDER";
                  const isAutoPromo = horizon !== "FULL_YEAR" && row.zone === "AUTO_PROMOTE";
                  const isPlayoffChal =
                    horizon !== "FULL_YEAR" && row.zone === "PLAYOFF_CHALLENGER";

                  const hasL1CutlineAbove =
                    horizon !== "FULL_YEAR" &&
                    isPremier &&
                    idx === 4 &&
                    divisionRows.length >= 5;
                  const hasSubCutlineAbove =
                    horizon !== "FULL_YEAR" &&
                    !isPremier &&
                    idx === 2 &&
                    divisionRows.length > 2;

                  const borderClass = hasL1CutlineAbove
                    ? "border-t border-t-rose-500/40"
                    : hasSubCutlineAbove
                    ? "border-t border-t-[#2dd4bf]/35"
                    : idx > 0
                    ? "border-t border-t-white/[0.055]"
                    : "";

                  const statusTag = isAutoDrop
                    ? {
                        label: "Relegation",
                        cls: "border-rose-500/30 bg-rose-500/10 text-rose-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]",
                      }
                    : isAutoPromo
                    ? {
                        label: "Auto ↑",
                        cls: "border-[#2dd4bf]/30 bg-[#2dd4bf]/10 text-[#5eead4] shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]",
                      }
                    : isPlayoffDef || isPlayoffChal
                    ? {
                        label: "Playoff",
                        cls: "border-amber-500/30 bg-amber-500/10 text-amber-300 shadow-[inset_0_1px_0_rgba(255,255,255,0.1)]",
                      }
                    : row.badgeEnteringSplit === "RELEGATED"
                    ? {
                        label: "↓ Rel",
                        cls: "border-rose-500/25 bg-rose-500/10 text-rose-300",
                      }
                    : row.badgeEnteringSplit === "PROMOTED"
                    ? {
                        label: "↑ Pro",
                        cls: "border-emerald-500/25 bg-emerald-500/10 text-emerald-300",
                      }
                    : null;

                  const isRowHovered = hoveredRow === row.name;
                  const isDimmed = hoveredRow !== null && !isRowHovered;

                  return (
                    <motion.tr
                      key={row.name}
                      layout={reduceMotion ? false : "position"}
                      transition={{
                        duration: motionTokens.duration.fast,
                        ease: motionTokens.easing.sharp,
                      }}
                      onMouseEnter={() => setHoveredRow(row.name)}
                      onClick={() => router.push(`/runners/${encodeURIComponent(row.name)}`)}
                      style={
                        isRowHovered
                          ? {
                              backgroundImage: `linear-gradient(90deg, rgba(${accentRgb}, 0.08) 0%, rgba(255,255,255,0.025) 38%, transparent 100%)`,
                            }
                          : undefined
                      }
                      className={`group cursor-pointer transition-[background-color,opacity] duration-150 ${
                        isDimmed ? "opacity-75" : "opacity-100"
                      } ${borderClass}`}
                    >
                      {/* Pos */}
                      <td className="relative py-3.5 pl-6 pr-2 font-mono text-xs font-semibold tabular-nums">
                        <span
                          aria-hidden="true"
                          className={`pointer-events-none absolute inset-y-1.5 left-0 w-[2px] rounded-r-full transition-[opacity,transform] duration-150 ${
                            isRowHovered ? "scale-y-100 opacity-100" : "scale-y-50 opacity-0"
                          }`}
                          style={{
                            backgroundColor: isAutoDrop ? "#fb7185" : accentHex,
                            boxShadow: `0 0 10px ${isAutoDrop ? "#fb7185" : accentHex}`,
                          }}
                        />
                        <span
                          style={{
                            color:
                              idx === 0 || isRowHovered
                                ? accentHex
                                : isAutoDrop
                                ? "#fb7185"
                                : "#8a8f98",
                          }}
                        >
                          {String(row.position).padStart(2, "0")}
                        </span>
                      </td>

                      {/* Runner */}
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <div className="flex items-center gap-2.5">
                          <span className="text-sm font-semibold tracking-tight text-white transition-transform duration-150 group-hover:translate-x-[2px]">
                            {row.name}
                          </span>
                          {statusTag && (
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-medium ${statusTag.cls}`}
                            >
                              {statusTag.label}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* This Wk */}
                      <td className="py-3.5 px-3 text-right text-sm tabular-nums">
                        <span
                          className={
                            isLiveSplit && row.currentWeekBonusEarned
                              ? "font-medium text-emerald-400"
                              : "text-[#d0d6e0]"
                          }
                        >
                          <RollingNumber value={row.currentWeekKm} decimals={1} />
                        </span>
                      </td>

                      {/* Split Floored KM */}
                      <td className="py-3.5 px-3 text-right text-sm tabular-nums text-[#8a8f98]">
                        <RollingNumber value={row.regularSplitKm} />
                      </td>

                      {/* Weekly Bonuses */}
                      <td className="py-3.5 px-3 text-right text-sm tabular-nums text-[#8a8f98]">
                        {row.bonusWeeksHit > 0 ? (
                          <RollingNumber value={row.bonusWeeksHit * 10} prefix="+" />
                        ) : (
                          "0"
                        )}
                      </td>

                      {/* YTD / Target */}
                      <td className="py-3.5 px-3 text-right text-sm tabular-nums">
                        <div>
                          <span className="font-medium text-white">
                            <RollingNumber value={Math.round(yearlyKm)} localeInr />
                          </span>
                          <span className="text-xs text-[#9aa1ad]">
                            /{annualTarget > 0 ? fmtKm(annualTarget) : "—"}
                          </span>
                        </div>
                        {annualTarget > 0 && (
                          <div
                            aria-hidden="true"
                            className="ml-auto mt-1 h-[1.5px] w-12 overflow-hidden rounded-full bg-white/[0.06]"
                          >
                            <div
                              className="h-full rounded-full transition-[width] duration-500 ease-out"
                              style={{
                                width: `${Math.min(100, Math.max(0, completion))}%`,
                                backgroundColor: completion >= 100 ? "#10b981" : accentHex,
                              }}
                            />
                          </div>
                        )}
                      </td>

                      {/* Year % */}
                      <td className="py-3.5 px-3 text-right text-sm tabular-nums text-[#d0d6e0]">
                        <RollingNumber value={completion} decimals={1} suffix="%" />
                      </td>

                      {/* Primary Score (Split Pts or Full Year %) */}
                      <td className="py-3.5 px-3 text-right text-[15px] font-semibold tabular-nums text-white">
                        {horizon === "FULL_YEAR" ? (
                          <RollingNumber value={completion} decimals={1} suffix="%" />
                        ) : (
                          <RollingNumber value={Math.round(row.splitPoints)} />
                        )}
                      </td>

                      {/* Sparkline */}
                      <td className="py-3.5 px-3 text-center">
                        {full?.hasWeeklyLogs ? (
                          <WeeklySparkline
                            weeklyKms={weeklyKms}
                            startWeek={sparkStartWeek}
                            endWeek={formEndWeek}
                            thresholdKm={row.bonusThresholdKm}
                            accentHex={accentHex}
                          />
                        ) : (
                          <span className="text-xs text-[#9aa1ad]">—</span>
                        )}
                      </td>

                      {/* Last 5 Weeks Form Dots */}
                      <td className="py-3.5 px-3 text-center whitespace-nowrap">
                        {!full?.hasWeeklyLogs ? (
                          <span className="text-xs text-[#9aa1ad]">—</span>
                        ) : (
                          <div className="inline-flex items-center justify-center gap-1">
                            {last5.map((wk) => {
                              const hitBonus = wk.km > 0 && wk.km >= row.bonusThresholdKm;
                              const active = wk.km > 0;
                              const circleCls = hitBonus
                                ? "bg-emerald-500/90 text-neutral-950 shadow-[0_0_8px_rgba(16,185,129,0.28),inset_0_1px_0_rgba(255,255,255,0.35)]"
                                : active
                                ? "bg-white/[0.11] text-[#d0d6e0] shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]"
                                : "bg-rose-500/20 text-rose-300 border border-rose-500/35";

                              return (
                                <span
                                  key={wk.weekNum}
                                  title={`W${wk.weekNum}: ${wk.km.toFixed(1)} km${
                                    hitBonus
                                      ? ` (+${WEEKLY_BONUS_POINTS} bonus)`
                                      : active
                                      ? ""
                                      : " (0 km week)"
                                  }`}
                                  className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[9.5px] font-semibold tabular-nums transition-transform duration-150 hover:scale-110 ${circleCls}`}
                                >
                                  {active ? Math.round(wk.km) : "0"}
                                </span>
                              );
                            })}
                          </div>
                        )}
                      </td>

                      {/* Stakes */}
                      <td className="py-3.5 pl-3 pr-6 text-right text-xs font-medium tabular-nums whitespace-nowrap">
                        {splitPodiumPrize ? (
                          <span
                            className="text-[#e5c76b]"
                            title={`Premier Split podium +₹${splitPodiumPrize.toLocaleString("en-IN")}`}
                          >
                            +₹{splitPodiumPrize.toLocaleString("en-IN")}
                          </span>
                        ) : chalAutoPrize ? (
                          <span
                            className="text-[#5eead4]"
                            title={`Challengers League #1 guaranteed +₹${chalAutoPrize} split bonus`}
                          >
                            +₹{chalAutoPrize}
                          </span>
                        ) : chalPlayoffPrize ? (
                          <span
                            className={isCompletedSplit ? "text-emerald-400" : "text-amber-300"}
                            title={
                              isCompletedSplit
                                ? `Won Playoff shootout (+₹${chalPlayoffPrize})`
                                : `Wins +₹${chalPlayoffPrize} only if #2 wins the Playoff shootout`
                            }
                          >
                            {isCompletedSplit
                              ? `+₹${chalPlayoffPrize}`
                              : `+₹${chalPlayoffPrize} if Playoff`}
                          </span>
                        ) : yePrize ? (
                          <span
                            className="text-[#e5c76b]"
                            title={`${yePrize.sharePct}% of remaining fine pool`}
                          >
                            {yePrize.sharePct}% (₹{yePrize.cashInr.toLocaleString("en-IN")})
                          </span>
                        ) : full && full.netWalletInr > 0 ? (
                          <span
                            className="text-emerald-400"
                            title={`Earned ₹${full.bountyEarnedInr} · Fines ₹${totalFine}`}
                          >
                            +₹{full.netWalletInr.toLocaleString("en-IN")}
                          </span>
                        ) : full && full.netWalletInr < 0 ? (
                          <span
                            className="text-rose-400"
                            title={`Earned ₹${full.bountyEarnedInr} · Fines ₹${totalFine}`}
                          >
                            −₹{Math.abs(full.netWalletInr).toLocaleString("en-IN")}
                          </span>
                        ) : (
                          <span className="text-[#9aa1ad]">—</span>
                        )}
                      </td>
                    </motion.tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Table Legend Footer */}
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] bg-black/20 px-5 py-3 text-[11px] text-[#8a8f98] sm:px-6">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.5)]" />{" "}
              Target hit (+
              {WEEKLY_BONUS_POINTS} pts)
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-white/25" /> Active week
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full border border-rose-400/50 bg-rose-500/25" />{" "}
              0 km (2× B2B = ₹{ZERO_WEEK_FINE})
            </span>
          </div>

          <span className="text-[#9aa1ad]">
            {isPremier
              ? "Top 3 Split Podium (₹1k/₹750/₹500) · #5 Playoff · #6 Relegation"
              : "#1 Auto-Promotes · #2 Playoff Shootout"}
          </span>
        </div>
      </SpotlightSurface>

      {/* ── 4. SEASON PULSE — NON-DUPLICATE TELEMETRY STRIP ── */}
      {(() => {
        // Club completion vs combined target
        const clubPct =
          globalStats.totalTargetKm > 0
            ? Math.min(100, (globalStats.totalKm / globalStats.totalTargetKm) * 100)
            : 0;

        // Window of weeks for Hottest Week & Bonus King
        const pulseStartWk =
          horizon === "FULL_YEAR" ? 1 : selectedSplitEval.split.regularStartWeek;
        const pulseEndWk =
          horizon === "FULL_YEAR"
            ? globalStats.currentWeek
            : Math.min(globalStats.currentWeek, selectedSplitEval.split.playoffWeek);

        // Hottest Week (single biggest logged week in current window across this division)
        let hottest: { name: string; km: number; weekNum: number } | null = null;
        for (const row of divisionRows) {
          const full = runnerMap.get(row.name.trim().toLowerCase());
          if (!full || !full.hasWeeklyLogs) continue;
          for (let wk = pulseStartWk; wk <= pulseEndWk; wk++) {
            const km = full.weeklyKms[wk - 1] ?? 0;
            if (km > 0 && (!hottest || km > hottest.km)) {
              hottest = { name: row.name, km, weekNum: wk };
            }
          }
        }

        // Bonus King (most weekly target bonuses hit in this split across this division)
        let bonusKing: { name: string; hits: number; pts: number } | null = null;
        for (const row of divisionRows) {
          const hits = row.bonusWeeksHit;
          if (hits > 0 && (!bonusKing || hits > bonusKing.hits)) {
            bonusKing = { name: row.name, hits, pts: hits * WEEKLY_BONUS_POINTS };
          }
        }

        // Fine Watch (runners currently sitting on a 0 km latest week in this division)
        const zeroLatestRunners: string[] = [];
        for (const row of divisionRows) {
          const full = runnerMap.get(row.name.trim().toLowerCase());
          if (!full?.hasWeeklyLogs) continue;
          const wkKm = full.weeklyKms[formEndWeek - 1] ?? 0;
          if (wkKm <= 0) zeroLatestRunners.push(row.name);
        }
        const totalFines =
          globalStats.zeroKmFinesTotal + globalStats.relegationFinesTotal;

        // Segmented timeline ticks (discrete weeks in split, or 13 quarter-buckets in Full Year)
        const tickCount =
          horizon === "FULL_YEAR" ? 13 : Math.max(1, splitSpanWeeks);
        const filledTicks =
          horizon === "FULL_YEAR"
            ? Math.min(tickCount, Math.ceil(globalStats.currentWeek / 4))
            : elapsedInSplit;

        return (
          <SpotlightSurface
            as="section"
            accentRgb={accentRgb}
            radiusPx={280}
            className="mm-ledger-slab overflow-hidden rounded-2xl border border-white/[0.075]"
          >
            <div className="relative z-10 grid grid-cols-2 divide-x divide-y divide-white/[0.06] sm:grid-cols-4 sm:divide-y-0">
              {/* 1. Club Distance / Target */}
              <button
                type="button"
                onClick={onOpenPotModal}
                className="group cursor-pointer p-4 text-left transition-colors hover:bg-white/[0.03] sm:px-5"
              >
                <div className="flex items-center justify-between gap-2 text-[11px] font-medium uppercase tracking-[0.12em] text-[#8a8f98] transition-colors group-hover:text-[#d0d6e0]">
                  <span>Club Volume</span>
                  <span className="font-mono text-[10.5px] tabular-nums text-[#a8aeb8]">
                    {clubPct.toFixed(0)}%
                  </span>
                </div>
                <div className="mt-1.5 flex items-baseline gap-1.5 tabular-nums">
                  <span className="text-lg font-semibold tracking-tight text-white">
                    <RollingNumber value={Math.round(globalStats.totalKm)} localeInr />
                  </span>
                  <span className="text-[11px] text-[#9aa1ad]">
                    / {fmtKm(globalStats.totalTargetKm)} km
                  </span>
                </div>
                <div className="mt-2 h-[3px] w-full overflow-hidden rounded-full bg-white/[0.06]">
                  <div
                    className="h-full rounded-full transition-[width,background-color] duration-500"
                    style={{
                      width: `${clubPct}%`,
                      backgroundColor: accentHex,
                    }}
                  />
                </div>
              </button>

              {/* 2. Hottest Week */}
              {hottest ? (
                <Link
                  href={`/runners/${encodeURIComponent(hottest.name)}`}
                  className="group block p-4 transition-colors hover:bg-white/[0.03] sm:px-5"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-medium uppercase tracking-[0.12em] text-[#8a8f98] transition-colors group-hover:text-[#d0d6e0]">
                    <span>Hottest Week</span>
                    <span className="rounded bg-white/[0.06] px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-[#cbd5e1]">
                      W{hottest.weekNum}
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-baseline justify-between gap-2">
                    <span className="truncate text-lg font-semibold tracking-tight text-white transition-colors group-hover:text-emerald-300">
                      {hottest.name}
                    </span>
                    <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-emerald-400">
                      {fmtDec1(hottest.km)} km
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] text-[#9aa1ad]">
                    Top single week in {isPremier ? "Premier" : "Challengers"}
                  </div>
                </Link>
              ) : (
                <div className="p-4 sm:px-5">
                  <div className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#8a8f98]">
                    Hottest Week
                  </div>
                  <div className="mt-1.5 text-lg font-semibold text-white/40">—</div>
                  <div className="mt-1 text-[11px] text-[#9aa1ad]">
                    No logged runs in window
                  </div>
                </div>
              )}

              {/* 3. Bonus King */}
              {bonusKing ? (
                <Link
                  href={`/runners/${encodeURIComponent(bonusKing.name)}`}
                  className="group block p-4 transition-colors hover:bg-white/[0.03] sm:px-5"
                >
                  <div className="flex items-center justify-between gap-2 text-[11px] font-medium uppercase tracking-[0.12em] text-[#8a8f98] transition-colors group-hover:text-[#d0d6e0]">
                    <span>Bonus King</span>
                    <span
                      className="rounded px-1.5 py-0.5 font-mono text-[10px] tabular-nums"
                      style={{
                        backgroundColor: `rgba(${accentRgb}, 0.12)`,
                        color: accentHex,
                      }}
                    >
                      +{bonusKing.pts}
                    </span>
                  </div>
                  <div className="mt-1.5 flex items-baseline justify-between gap-2">
                    <span className="truncate text-lg font-semibold tracking-tight text-white transition-colors group-hover:text-[#f0d57b]">
                      {bonusKing.name}
                    </span>
                    <span className="shrink-0 font-mono text-xs tabular-nums text-[#a8aeb8]">
                      {bonusKing.hits}×10
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] text-[#9aa1ad]">
                    Most weekly targets hit
                  </div>
                </Link>
              ) : (
                <div className="p-4 sm:px-5">
                  <div className="text-[11px] font-medium uppercase tracking-[0.12em] text-[#8a8f98]">
                    Bonus King
                  </div>
                  <div className="mt-1.5 text-lg font-semibold text-white/40">—</div>
                  <div className="mt-1 text-[11px] text-[#9aa1ad]">
                    Awaiting target bonus
                  </div>
                </div>
              )}

              {/* 4. Fine Watch */}
              <button
                type="button"
                onClick={onOpenPotModal}
                className="group cursor-pointer p-4 text-left transition-colors hover:bg-white/[0.03] sm:px-5"
              >
                <div className="flex items-center justify-between gap-2 text-[11px] font-medium uppercase tracking-[0.12em] text-[#8a8f98] transition-colors group-hover:text-[#d0d6e0]">
                  <span className="inline-flex items-center gap-1.5">
                    {zeroLatestRunners.length > 0 && (
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 rounded-full bg-rose-400 shadow-[0_0_8px_rgba(251,113,133,0.75)]"
                      />
                    )}
                    Fine Watch
                  </span>
                  <span className="font-mono text-[10.5px] tabular-nums text-rose-300/90">
                    W{formEndWeek}
                  </span>
                </div>
                <div className="mt-1.5 flex items-baseline justify-between gap-2 tabular-nums">
                  <span className="text-lg font-semibold tracking-tight text-white">
                    ₹{totalFines.toLocaleString("en-IN")}
                  </span>
                  <span
                    className={`shrink-0 font-mono text-[11px] ${
                      zeroLatestRunners.length > 0 ? "text-rose-300" : "text-emerald-400"
                    }`}
                  >
                    {zeroLatestRunners.length > 0
                      ? `${zeroLatestRunners.length} idle`
                      : "All active"}
                  </span>
                </div>
                <div className="mt-1 truncate text-[11px] text-[#9aa1ad]">
                  {zeroLatestRunners.length > 0
                    ? `0 km: ${zeroLatestRunners.slice(0, 2).join(", ")}${
                        zeroLatestRunners.length > 2
                          ? ` +${zeroLatestRunners.length - 2}`
                          : ""
                      }`
                    : "Total fines collected ↗"}
                </div>
              </button>
            </div>

            {/* Segmented Week Progress Timeline */}
            <div className="relative z-10 border-t border-white/[0.06] bg-black/25 px-4 py-3 sm:px-6">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#8a8f98]">
                <span className="font-mono text-[11px] tabular-nums">
                  {horizon === "FULL_YEAR"
                    ? `Season Progress · Week ${globalStats.currentWeek} of 52`
                    : `${selectedSplitEval.split.label} · ${elapsedInSplit} of ${splitSpanWeeks} wks`}
                </span>
                <span className="text-[11px]">
                  {isCompletedSplit ? "Settled on " : "Deadline · "}
                  <span className="font-medium text-amber-200 underline decoration-amber-400/50 underline-offset-2">
                    {horizon === "FULL_YEAR"
                      ? "December 31, 2027"
                      : selectedSplitEval.split.auditDateLabel}
                  </span>
                </span>
              </div>

              <div
                className="mt-2.5 flex items-center gap-[3px]"
                aria-label={`${elapsedInSplit} of ${splitSpanWeeks} weeks elapsed`}
              >
                {Array.from({ length: tickCount }).map((_, i) => {
                  const isFilled = i < filledTicks;
                  const isCurrent = i === filledTicks - 1 && !isCompletedSplit;
                  const isPlayoffTick = horizon !== "FULL_YEAR" && i === tickCount - 1;
                  return (
                    <span
                      key={i}
                      className={`h-[5px] flex-1 rounded-[2px] transition-all duration-300 ${
                        isCurrent ? "mm-telemetry-pulse" : ""
                      }`}
                      style={{
                        backgroundColor: isFilled
                          ? isPlayoffTick
                            ? "#fbbf24"
                            : accentHex
                          : isPlayoffTick
                          ? "rgba(251, 191, 36, 0.22)"
                          : "rgba(255, 255, 255, 0.065)",
                        opacity: isFilled ? (isCurrent ? 1 : 0.72) : 1,
                        boxShadow: isCurrent ? `0 0 10px ${accentHex}aa` : "none",
                      }}
                    />
                  );
                })}
              </div>
            </div>
          </SpotlightSurface>
        );
      })()}

      <style>{`
        @keyframes mmLeaderShimmer {
          0%, 82%, 100% { transform: translate3d(-120%, 0, 0); opacity: 0; }
          86% { opacity: 1; }
          98% { transform: translate3d(120%, 0, 0); opacity: 0; }
        }
        .mm-leader-shimmer {
          background: linear-gradient(105deg, transparent 35%, rgba(212,175,55,0.09) 50%, transparent 65%);
          will-change: transform, opacity;
          animation: mmLeaderShimmer 9s ease-in-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .mm-leader-shimmer { animation: none !important; }
        }
      `}</style>
    </div>
  );
}
