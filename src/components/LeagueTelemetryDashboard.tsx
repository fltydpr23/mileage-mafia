"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion, useReducedMotion } from "framer-motion";
import type { EnrichedRunner, LeaderboardGlobalStats } from "@/app/leaderboard/page";
import {
  LEAGUE_1_BONUS_FLOOR_KM,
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
    return <span className="text-xs text-[#62666d]">—</span>;
  }

  const maxV = Math.max(thresholdKm, ...vals, 1);
  const innerW = w - pad * 2;
  const innerH = h - pad * 2;

  const pts = vals.map((v, i) => {
    const x = pad + (i / (vals.length - 1)) * innerW;
    const y = pad + innerH - (Math.min(v, maxV) / maxV) * innerH;
    return `${x.toFixed(1)},${y.toFixed(1)}`;
  });

  const lastX = pad + innerW;
  const lastVal = vals[vals.length - 1];
  const lastY = pad + innerH - (Math.min(lastVal, maxV) / maxV) * innerH;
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
      <polyline
        points={pts.join(" ")}
        stroke={accentHex}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle
        cx={lastX}
        cy={lastY}
        r="2"
        fill={lastVal >= thresholdKm && thresholdKm > 0 ? "#10b981" : accentHex}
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
  const horizon = controlledHorizon ?? internalHorizon;
  const setHorizon = (h: SplitHorizon) => {
    setInternalHorizon(h);
    onHorizonChange?.(h);
  };

  const isPremier = activeDivision === "LEAGUE_1";
  const accentHex = isPremier ? PREMIER_HEX : CHALLENGER_HEX;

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
          className="inline-flex w-full items-center rounded-2xl border border-white/[0.08] bg-[#0e1013]/90 p-1 backdrop-blur-md sm:w-auto"
          role="tablist"
          aria-label="Division"
        >
          <button
            type="button"
            role="tab"
            aria-selected={isPremier}
            onClick={() => onDivisionChange("LEAGUE_1")}
            className={`flex min-h-[42px] flex-1 cursor-pointer items-center justify-center gap-2.5 rounded-xl px-4 py-2 text-xs font-semibold transition-[background-color,color,transform] duration-150 active:scale-[0.98] sm:flex-initial sm:px-5 sm:text-[13px] ${
              isPremier
                ? "bg-white/[0.11] text-white"
                : "text-[#8a8f98] hover:text-[#d0d6e0]"
            }`}
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{
                backgroundColor: PREMIER_HEX,
                opacity: isPremier ? 1 : 0.45,
              }}
            />
            <span>Premier League</span>
            <span className="rounded-md bg-white/[0.06] px-1.5 py-0.5 font-mono text-[11px] tabular-nums text-[#d0d6e0]">
              {l1Count}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={!isPremier}
            onClick={() => onDivisionChange("SUB_LEAGUE")}
            className={`flex min-h-[42px] flex-1 cursor-pointer items-center justify-center gap-2.5 rounded-xl px-4 py-2 text-xs font-semibold transition-[background-color,color,transform] duration-150 active:scale-[0.98] sm:flex-initial sm:px-5 sm:text-[13px] ${
              !isPremier
                ? "bg-white/[0.11] text-white"
                : "text-[#8a8f98] hover:text-[#d0d6e0]"
            }`}
          >
            <span
              className="h-2 w-2 rounded-full"
              style={{
                backgroundColor: CHALLENGER_HEX,
                opacity: !isPremier ? 1 : 0.45,
              }}
            />
            <span>Challengers</span>
            <span className="rounded-md bg-white/[0.06] px-1.5 py-0.5 font-mono text-[11px] tabular-nums text-[#d0d6e0]">
              {subCount}
            </span>
          </button>
        </div>

        {/* Split Horizon Selector */}
        <div
          className="flex items-center gap-1 overflow-x-auto rounded-2xl border border-white/[0.08] bg-[#0e1013]/90 p-1 backdrop-blur-md"
          style={{ scrollbarWidth: "none" }}
          role="tablist"
          aria-label="Season split"
        >
          {simulation.splits.map((s) => {
            const selected = horizon === s.split.id;
            const current = s.split.id === simulation.activeSplit.split.id;
            return (
              <button
                key={s.split.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setHorizon(s.split.id)}
                className={`flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-3.5 py-1.5 text-xs font-medium transition-[background-color,color,transform] duration-150 active:scale-[0.97] ${
                  selected
                    ? "bg-white/[0.1] text-white"
                    : "text-[#8a8f98] hover:text-[#d0d6e0]"
                }`}
              >
                <span>Split {s.split.id}</span>
                <span className="hidden text-[11px] text-[#62666d] sm:inline">
                  {s.split.months}
                </span>
                {current && (
                  <span
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: accentHex }}
                    title="Active split"
                  />
                )}
              </button>
            );
          })}

          <button
            type="button"
            role="tab"
            aria-selected={horizon === "FULL_YEAR"}
            onClick={() => setHorizon("FULL_YEAR")}
            className={`min-h-[38px] shrink-0 cursor-pointer rounded-xl px-3.5 py-1.5 text-xs font-medium transition-[background-color,color,transform] duration-150 active:scale-[0.97] ${
              horizon === "FULL_YEAR"
                ? "bg-white/[0.1] text-white"
                : "text-[#8a8f98] hover:text-[#d0d6e0]"
            }`}
          >
            Full Year %
          </button>
        </div>
      </div>

      {/* ── 2. PODIUM / PROMOTION SPOTLIGHT ── */}
      {isPremier && divisionRows.length > 0 && (
        <section
          aria-label="Premier League Podium"
          className="grid grid-cols-1 gap-3 sm:grid-cols-3"
        >
          {divisionRows.slice(0, 3).map((row, idx) => {
            const full = runnerMap.get(row.name.trim().toLowerCase());
            const ytd = full?.yearlyKm ?? row.yearlyKmToDate;
            const pct = full?.completion ?? row.annualCompletionPct;
            const splitPrize = SPLIT_PODIUM_BONUSES[idx] ?? 0;
            const yePrize = yearEndPodiumByName.get(row.name.trim().toLowerCase());
            const isFirst = idx === 0;

            return (
              <Link
                key={row.name}
                href={`/runners/${encodeURIComponent(row.name)}`}
                className={`group relative overflow-hidden rounded-2xl border p-4 transition-[border-color,background-color,transform] duration-150 active:scale-[0.99] sm:p-5 ${
                  isFirst
                    ? "border-[#d4af37]/30 bg-[#121210]/90 hover:border-[#d4af37]/50"
                    : "border-white/[0.08] bg-[#0e1013]/85 hover:border-white/15"
                }`}
              >
                {isFirst && (
                  <span
                    aria-hidden="true"
                    className="mm-leader-shimmer pointer-events-none absolute inset-0"
                  />
                )}

                <div className="flex items-center justify-between gap-2 text-xs">
                  <span
                    className="font-mono font-semibold tabular-nums"
                    style={{ color: isFirst ? PREMIER_HEX : "#8a8f98" }}
                  >
                    0{idx + 1} · {idx === 0 ? "1st Place" : idx === 1 ? "2nd Place" : "3rd Place"}
                  </span>
                  <span className="rounded-full border border-[#d4af37]/25 bg-[#d4af37]/10 px-2.5 py-0.5 text-[11px] font-medium tabular-nums text-[#f0d57b]">
                    {horizon === "FULL_YEAR"
                      ? `${yePrize?.sharePct ?? 0}% pool (₹${(
                          yePrize?.cashInr ?? 0
                        ).toLocaleString("en-IN")})`
                      : `+₹${splitPrize.toLocaleString("en-IN")} split`}
                  </span>
                </div>

                <div className="mt-2.5 flex items-baseline justify-between gap-3">
                  <span className="truncate text-lg font-semibold tracking-tight text-white group-hover:text-[#f0d57b]">
                    {row.name}
                  </span>

                  <div className="shrink-0 text-right tabular-nums">
                    {horizon === "FULL_YEAR" ? (
                      <span className="text-xl font-semibold text-white">
                        {pct.toFixed(1)}%
                      </span>
                    ) : (
                      <>
                        <span className="text-xl font-semibold text-white">
                          {Math.round(row.splitPoints)}
                        </span>
                        <span className="ml-1 text-xs text-[#8a8f98]">pts</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="mt-1.5 flex items-center justify-between text-xs tabular-nums text-[#8a8f98]">
                  <span>
                    {horizon === "FULL_YEAR"
                      ? `${fmtKm(ytd)} km logged`
                      : `${row.regularSplitKm} km + ${row.bonusWeeksHit}×10 bonus`}
                  </span>
                  <span>{pct.toFixed(0)}% year</span>
                </div>
              </Link>
            );
          })}
        </section>
      )}

      {!isPremier && horizon !== "FULL_YEAR" && divisionRows.length >= 2 && (
        <section
          aria-label="Challengers Promotion Race"
          className="grid grid-cols-1 gap-3 sm:grid-cols-2"
        >
          {divisionRows.slice(0, 2).map((row, idx) => {
            const full = runnerMap.get(row.name.trim().toLowerCase());
            const pct = full?.completion ?? row.annualCompletionPct;
            const isAuto = idx === 0;
            return (
              <Link
                key={row.name}
                href={`/runners/${encodeURIComponent(row.name)}`}
                className={`group flex items-center justify-between gap-4 rounded-2xl border p-4 transition-[border-color,transform] duration-150 active:scale-[0.99] sm:px-5 ${
                  isAuto
                    ? "border-[#2dd4bf]/30 bg-[#0d1414]/90 hover:border-[#2dd4bf]/50"
                    : "border-white/[0.08] bg-[#0e1013]/85 hover:border-white/15"
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs">
                    <span
                      className="font-mono font-semibold tabular-nums"
                      style={{ color: isAuto ? CHALLENGER_HEX : "#fbbf24" }}
                    >
                      0{idx + 1}
                    </span>
                    <span
                      className={
                        isAuto
                          ? "font-medium text-[#5eead4]"
                          : "font-medium text-amber-300"
                      }
                    >
                      {isAuto
                        ? "Auto-Promotion Seat ↑"
                        : `Week ${selectedSplitEval.split.playoffWeek} Playoff Seat`}
                    </span>
                  </div>
                  <div className="mt-1 truncate text-base font-semibold tracking-tight text-white">
                    {row.name}
                  </div>
                  <div className="mt-0.5 text-xs tabular-nums text-[#8a8f98]">
                    {row.regularSplitKm} km + {row.bonusWeeksHit}×10 bonus · {pct.toFixed(0)}%
                    year
                  </div>
                </div>

                <div className="shrink-0 text-right tabular-nums">
                  <div className="text-2xl font-semibold tracking-tight text-white">
                    {Math.round(row.splitPoints)}
                  </div>
                  <div className="text-[11px] text-[#8a8f98]">Split pts</div>
                </div>
              </Link>
            );
          })}
        </section>
      )}

      {/* ── 3. THE HERO STANDINGS TABLE ── */}
      <section className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0d0e11]/92 shadow-[0_20px_50px_rgba(0,0,0,0.45)] backdrop-blur-md">
        {/* Table Masthead */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span
              aria-hidden="true"
              className="h-2 w-2 rounded-full"
              style={{ backgroundColor: accentHex }}
            />
            <h2 className="text-sm font-semibold tracking-tight text-white">
              {isPremier ? "Premier League" : "Challengers"}{" "}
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
              : isPremier
              ? `1 km = 1 pt · +${WEEKLY_BONUS_POINTS} bonus (${LEAGUE_1_BONUS_FLOOR_KM} km/wk floor)`
              : `1 km = 1 pt · +${WEEKLY_BONUS_POINTS} weekly target bonus`}
          </span>
        </div>

        {/* Mobile Cards (< md) */}
        <div className="divide-y divide-white/[0.06] md:hidden">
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
                          {completion.toFixed(1)}%
                        </span>
                      ) : (
                        <>
                          <span className="text-base font-semibold text-white">
                            {Math.round(row.splitPoints)}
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
                        <span className="text-[11px] text-[#62666d]">Sheet YTD</span>
                      )}
                    </div>

                    <div className="text-xs font-medium tabular-nums">
                      {splitPodiumPrize ? (
                        <span className="text-[#e5c76b]">
                          +₹{splitPodiumPrize.toLocaleString("en-IN")} split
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
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full min-w-[900px] border-collapse text-left">
            <thead>
              <tr className="border-b border-white/[0.07] bg-white/[0.015] text-[11px] font-medium text-[#8a8f98]">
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
                  {horizon === "FULL_YEAR" ? "Rank %" : "Split pts"}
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
                    ? "border-t border-t-white/[0.05]"
                    : "";

                  const statusTag = isAutoDrop
                    ? {
                        label: "Relegation",
                        cls: "border-rose-500/30 bg-rose-500/10 text-rose-300",
                      }
                    : isAutoPromo
                    ? {
                        label: "Auto ↑",
                        cls: "border-[#2dd4bf]/30 bg-[#2dd4bf]/10 text-[#5eead4]",
                      }
                    : isPlayoffDef || isPlayoffChal
                    ? {
                        label: "Playoff",
                        cls: "border-amber-500/30 bg-amber-500/10 text-amber-300",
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

                  return (
                    <motion.tr
                      key={row.name}
                      layout={reduceMotion ? false : "position"}
                      transition={{ duration: 0.22, ease: [0.2, 0, 0, 1] }}
                      onClick={() => router.push(`/runners/${encodeURIComponent(row.name)}`)}
                      className={`group cursor-pointer transition-colors duration-150 hover:bg-white/[0.035] ${borderClass}`}
                    >
                      {/* Pos */}
                      <td className="py-3.5 pl-6 pr-2 font-mono text-xs font-semibold tabular-nums">
                        <span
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
                      </td>

                      {/* Runner */}
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        <div className="flex items-center gap-2.5">
                          <span className="text-sm font-semibold tracking-tight text-white transition-colors group-hover:text-[#f7f8f8]">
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
                          {fmtDec1(row.currentWeekKm)}
                        </span>
                      </td>

                      {/* Split Floored KM */}
                      <td className="py-3.5 px-3 text-right text-sm tabular-nums text-[#8a8f98]">
                        {row.regularSplitKm}
                      </td>

                      {/* Weekly Bonuses */}
                      <td className="py-3.5 px-3 text-right text-sm tabular-nums text-[#8a8f98]">
                        {row.bonusWeeksHit > 0 ? `+${row.bonusWeeksHit * 10}` : "0"}
                      </td>

                      {/* YTD / Target */}
                      <td className="py-3.5 px-3 text-right text-sm tabular-nums">
                        <span className="font-medium text-white">{fmtKm(yearlyKm)}</span>
                        <span className="text-xs text-[#62666d]">
                          /{annualTarget > 0 ? fmtKm(annualTarget) : "—"}
                        </span>
                      </td>

                      {/* Year % */}
                      <td className="py-3.5 px-3 text-right text-sm tabular-nums text-[#d0d6e0]">
                        {completion.toFixed(1)}%
                      </td>

                      {/* Primary Score (Split Pts or Full Year %) */}
                      <td className="py-3.5 px-3 text-right text-[15px] font-semibold tabular-nums text-white">
                        {horizon === "FULL_YEAR"
                          ? `${completion.toFixed(1)}%`
                          : Math.round(row.splitPoints)}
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
                          <span className="text-xs text-[#62666d]">—</span>
                        )}
                      </td>

                      {/* Last 5 Weeks Form Dots */}
                      <td className="py-3.5 px-3 text-center whitespace-nowrap">
                        {!full?.hasWeeklyLogs ? (
                          <span className="text-xs text-[#62666d]">—</span>
                        ) : (
                          <div className="inline-flex items-center justify-center gap-1">
                            {last5.map((wk) => {
                              const hitBonus = wk.km > 0 && wk.km >= row.bonusThresholdKm;
                              const active = wk.km > 0;
                              const circleCls = hitBonus
                                ? "bg-emerald-500/90 text-neutral-950"
                                : active
                                ? "bg-white/[0.12] text-[#d0d6e0]"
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
                                  className={`inline-flex h-5 w-5 items-center justify-center rounded-full text-[9.5px] font-semibold tabular-nums ${circleCls}`}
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
                            title={`Split podium +₹${splitPodiumPrize.toLocaleString("en-IN")}`}
                          >
                            +₹{splitPodiumPrize.toLocaleString("en-IN")}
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
                          <span className="text-[#62666d]">—</span>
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
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.07] px-5 py-3 text-[11px] text-[#8a8f98] sm:px-6">
          <div className="flex flex-wrap items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2 w-2 rounded-full bg-emerald-500" /> Target hit (+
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

          <span className="text-[#62666d]">
            {isPremier
              ? "Top 3 Split Podium (₹1k/₹750/₹500) · #5 Playoff · #6 Relegation"
              : "#1 Auto-Promotes · #2 Playoff Shootout"}
          </span>
        </div>
      </section>

      {/* ── 4. QUIET SPLIT CONTEXT & TIMELINE STRIP ── */}
      <section className="overflow-hidden rounded-2xl border border-white/[0.08] bg-[#0d0e11]/88 backdrop-blur-md">
        <div className="grid grid-cols-2 divide-x divide-y divide-white/[0.06] sm:grid-cols-4 sm:divide-y-0">
          <div className="p-4 sm:px-5">
            <div className="text-xs text-[#8a8f98]">
              {isPremier ? "Premier leader" : "Challengers leader"}
            </div>
            <div className="mt-1 truncate text-base font-semibold text-white">
              {leaderRow ? leaderRow.name : "—"}
            </div>
            <div className="mt-0.5 text-xs tabular-nums text-[#62666d]">
              {leaderRow
                ? horizon === "FULL_YEAR"
                  ? `${leaderRow.annualCompletionPct.toFixed(1)}% of yearly target`
                  : runnerUpRow
                  ? `${Math.round(leaderRow.splitPoints)} pts (+${Math.max(
                      0,
                      Math.round(leaderRow.splitPoints - runnerUpRow.splitPoints)
                    )} lead)`
                  : `${Math.round(leaderRow.splitPoints)} pts`
                : "Awaiting first run"}
            </div>
          </div>

          <div className="p-4 sm:px-5">
            <div className="text-xs text-[#8a8f98]">
              Week {selectedSplitEval.split.playoffWeek} playoff
            </div>
            <div className="mt-1 truncate text-base font-semibold text-white">
              {playoff ? `${playoff.defenderName} vs ${playoff.challengerName}` : "TBD"}
            </div>
            <div className="mt-0.5 truncate text-xs text-[#62666d]">
              {playoff && playoff.status === "COMPLETED"
                ? playoff.challengerPromoted
                  ? `${playoff.challengerName} promoted`
                  : `${playoff.defenderName} held seat`
                : "#5 Premier vs #2 Challengers"}
            </div>
          </div>

          <div className="p-4 sm:px-5">
            <div className="text-xs text-[#8a8f98]">Automatic swap</div>
            <div className="mt-1 truncate text-base font-semibold text-white">
              {autoPromoted || autoRelegated
                ? `↑ ${autoPromoted?.name ?? "—"} · ↓ ${autoRelegated?.name ?? "—"}`
                : "—"}
            </div>
            <div className="mt-0.5 text-xs text-[#62666d]">
              Relegation = ₹{RELEGATION_FINE} fine
            </div>
          </div>

          <button
            type="button"
            onClick={onOpenPotModal}
            className="cursor-pointer p-4 text-left transition-colors hover:bg-white/[0.03] sm:px-5"
          >
            <div className="text-xs text-[#8a8f98]">Club distance &amp; pot ↗</div>
            <div className="mt-1 text-base font-semibold tabular-nums text-white">
              {Math.round(globalStats.totalKm).toLocaleString("en-IN")} km
            </div>
            <div className="mt-0.5 text-xs tabular-nums text-[#62666d]">
              ₹{globalStats.totalPot.toLocaleString("en-IN")} active pool
            </div>
          </button>
        </div>

        {/* Slim Split Progress Footer */}
        <div className="border-t border-white/[0.06] px-4 py-3 sm:px-6">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#8a8f98]">
            <span>
              {horizon === "FULL_YEAR"
                ? `Updated through Week ${globalStats.currentWeek} of 52`
                : `${selectedSplitEval.split.label} · ${elapsedInSplit} of ${splitSpanWeeks} weeks`}
            </span>
            <span>
              {isCompletedSplit ? "Settled on " : "Deadline Day · "}
              <span className="font-medium text-amber-200 underline decoration-amber-400/60 underline-offset-2">
                {horizon === "FULL_YEAR"
                  ? "December 31, 2027"
                  : selectedSplitEval.split.auditDateLabel}
              </span>
            </span>
          </div>

          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
            <div
              className="h-full rounded-full transition-[width,background-color] duration-500 ease-out"
              style={{
                width: `${splitProgressPct}%`,
                backgroundColor: accentHex,
              }}
            />
          </div>
        </div>
      </section>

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
