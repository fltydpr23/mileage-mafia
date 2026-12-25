"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { RollingNumber } from "@/components/KineticPrimitives";
import SleekDropdown, { type SleekDropdownOption } from "@/components/SleekDropdown";
import SeasonPulseDeck from "@/components/SeasonPulseDeck";
import WeeklyBars from "@/components/season2026/WeeklyBars";
import { getRunnerAura } from "@/components/season2026/runnerAura";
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
export type WeekFilter = number | "ALL";

interface LeagueTelemetryDashboardProps {
  activeDivision: LeagueTier;
  onDivisionChange: (tier: LeagueTier) => void;
  horizon?: SplitHorizon;
  onHorizonChange?: (h: SplitHorizon) => void;
  selectedWeek?: WeekFilter;
  runners: EnrichedRunner[];
  simulation: SeasonSimulationResult;
  globalStats: LeaderboardGlobalStats;
  onOpenPotModal: () => void;
  hideControls?: boolean;
}

const PREMIER_HEX = "#f5d77a";
const CHALLENGER_HEX = "#2dd4bf";

function fmtKm(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return "0";
  return Math.round(n).toLocaleString("en-IN");
}

function fmtDec1(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return "0.0";
  return n.toFixed(1);
}

function podiumMetalHex(pos: number): string | null {
  if (pos === 1) return "#f5d77a";
  if (pos === 2) return "#e2e8f0";
  if (pos === 3) return "#eab07e";
  return null;
}

export default function LeagueTelemetryDashboard({
  activeDivision,
  onDivisionChange,
  horizon: controlledHorizon,
  onHorizonChange,
  selectedWeek = "ALL",
  runners,
  simulation,
  globalStats,
  onOpenPotModal,
  hideControls = false,
}: LeagueTelemetryDashboardProps) {
  const reduceMotion = useReducedMotion();

  const defaultSplitId = simulation.activeSplit.split.id;
  const [internalHorizon, setInternalHorizon] = useState<SplitHorizon>(defaultSplitId);
  const [hoveredRow, setHoveredRow] = useState<string | null>(null);
  const [expandedName, setExpandedName] = useState<string | null>(null);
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

  const isSingleWeek = selectedWeek !== "ALL";
  const singleWeekNum = typeof selectedWeek === "number" ? selectedWeek : null;

  const divisionRows: RunnerSplitRow[] = useMemo(() => {
    const base =
      activeDivision === "LEAGUE_1"
        ? selectedSplitEval.league1
        : selectedSplitEval.subLeague;

    if (singleWeekNum !== null) {
      return [...base]
        .map((row) => {
          const full = runnerMap.get(row.name.trim().toLowerCase());
          const wkKm = full?.hasWeeklyLogs ? (full.weeklyKms[singleWeekNum - 1] ?? 0) : 0;
          const flooredKm = Math.floor(Math.max(0, wkKm));
          const bonusHit = row.bonusThresholdKm > 0 && wkKm >= row.bonusThresholdKm;
          const pts = flooredKm + (bonusHit ? WEEKLY_BONUS_POINTS : 0);
          return {
            ...row,
            currentWeekKm: wkKm,
            currentWeekBonusEarned: bonusHit,
            regularSplitKm: flooredKm,
            bonusWeeksHit: bonusHit ? 1 : 0,
            bonusPoints: bonusHit ? WEEKLY_BONUS_POINTS : 0,
            splitPoints: pts,
          };
        })
        .sort((a, b) => {
          if (b.splitPoints !== a.splitPoints) return b.splitPoints - a.splitPoints;
          if (b.currentWeekKm !== a.currentWeekKm) return b.currentWeekKm - a.currentWeekKm;
          return a.name.localeCompare(b.name);
        })
        .map((row, idx) => ({
          ...row,
          position: idx + 1,
        }));
    }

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
    singleWeekNum,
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
    singleWeekNum !== null
      ? singleWeekNum
      : horizon === "FULL_YEAR"
      ? globalStats.currentWeek
      : Math.min(globalStats.currentWeek, selectedSplitEval.split.playoffWeek);

  const sparkStartWeek =
    horizon === "FULL_YEAR"
      ? Math.max(1, globalStats.currentWeek - 11)
      : selectedSplitEval.split.regularStartWeek;

  return (
    <div className="space-y-5">
      {/* ── 1. DIVISION & SPLIT SWITCHER (hidden when rendered inside Concept A header) ── */}
      {!hideControls && (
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
      )}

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
            rankNum: "1",
            orderCls: "order-2",
            heightCls: "min-h-[156px] sm:min-h-[222px]",
            plinthCls: "mm-plinth-gold z-20",
            rimGradient:
              "linear-gradient(90deg, transparent 0%, #f5d87a 32%, #d4af37 50%, #f5d87a 68%, transparent 100%)",
            labelColor: "#f5d77a",
            badgeCls:
              "border-[#f5d77a]/35 bg-[#f5d77a]/12 text-[#f7e39c] shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]",
            numeralColor: "rgba(245, 215, 122, 0.11)",
            watermarkSizeCls: "text-[72px] sm:text-[118px]",
            scoreSizeCls: "text-[26px] sm:text-[46px]",
            title: "1st Place",
            shortTitle: "1st",
            accentBar: "#f5d77a",
            bonusBar: "rgba(255, 248, 224, 0.85)",
            riseDelay: 0.12,
          },
          {
            idx: 1,
            rankNum: "2",
            orderCls: "order-1",
            heightCls: "min-h-[134px] sm:min-h-[190px]",
            plinthCls: "mm-plinth-silver z-10",
            rimGradient:
              "linear-gradient(90deg, transparent 0%, #e2e8f0 35%, #94a3b8 55%, transparent 100%)",
            labelColor: "#cbd5e1",
            badgeCls:
              "border-slate-300/25 bg-slate-200/[0.08] text-slate-200 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]",
            numeralColor: "rgba(203, 213, 225, 0.085)",
            watermarkSizeCls: "text-[60px] sm:text-[96px]",
            scoreSizeCls: "text-[22px] sm:text-[36px]",
            title: "2nd Place",
            shortTitle: "2nd",
            accentBar: "#cbd5e1",
            bonusBar: "rgba(255, 255, 255, 0.78)",
            riseDelay: 0.06,
          },
          {
            idx: 2,
            rankNum: "3",
            orderCls: "order-3",
            heightCls: "min-h-[120px] sm:min-h-[170px]",
            plinthCls: "mm-plinth-bronze z-10",
            rimGradient:
              "linear-gradient(90deg, transparent 0%, #e9b27e 35%, #b87333 58%, transparent 100%)",
            labelColor: "#e2b184",
            badgeCls:
              "border-[#cd7f32]/30 bg-[#cd7f32]/12 text-[#ebc198] shadow-[inset_0_1px_0_rgba(255,255,255,0.10)]",
            numeralColor: "rgba(234, 176, 126, 0.095)",
            watermarkSizeCls: "text-[54px] sm:text-[86px]",
            scoreSizeCls: "text-[20px] sm:text-[33px]",
            title: "3rd Place",
            shortTitle: "3rd",
            accentBar: "#e2b184",
            bonusBar: "rgba(255, 237, 213, 0.75)",
            riseDelay: 0,
          },
        ];

        const podiumSet = new Set(top3.map((r) => r.name));
        const isPodiumHovered = hoveredRow !== null && podiumSet.has(hoveredRow);

        return (
          <section
            aria-label="Premier League Podium"
            data-division="premier"
            className="mm-podium-stage pt-1 sm:pt-2"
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
                      className={`mm-plinth ${cfg.plinthCls} ${cfg.heightCls} group flex flex-col justify-between p-3 active:scale-[0.98] sm:p-5`}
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
                                "radial-gradient(85% 100% at 50% 0%, rgba(245,215,122,0.18) 0%, rgba(245,215,122,0.04) 55%, transparent 80%)",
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
                          className={`shrink-0 rounded-full border px-1.5 py-0.5 font-mono text-[9px] font-medium tabular-nums sm:px-2.5 sm:text-[10.5px] ${cfg.badgeCls}`}
                        >
                          {horizon === "FULL_YEAR"
                            ? `${yePrize?.sharePct ?? 0}% pool`
                            : `+₹${splitPrize.toLocaleString("en-IN")}`}
                        </span>
                      </div>

                      {/* Middle hero focal point: name + giant tabular display score */}
                      <div className="relative z-10 mt-2 sm:mt-auto sm:pb-3">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-[14px] font-semibold tracking-tight text-white transition-colors duration-150 group-hover:text-[#f5df8c] sm:text-[22px]">
                            {row.name}
                          </span>
                          {isFirst && (
                            <span className="hidden rounded-md border border-[#f5d77a]/30 bg-[#f5d77a]/10 px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-[#f5d77a] sm:inline-block">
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
                              <span className="font-mono text-[9px] uppercase tracking-[0.1em] text-white/45 sm:text-[11px]">
                                pts
                              </span>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Bottom footer: two-tone metallic composition bar + crystal-clear mono labels */}
                      <div className="relative z-10 mt-2 border-t border-white/[0.06] pt-2 sm:mt-2.5 sm:pt-2.5">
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
                                opacity: isFirst ? 0.92 : 0.72,
                              }}
                            />
                            <span
                              className="h-full transition-[width] duration-500"
                              style={{
                                width: `${Math.max(0, 100 - kmSharePct)}%`,
                                backgroundColor: cfg.bonusBar,
                              }}
                            />
                          </div>
                        )}

                        <div className="flex items-center justify-between gap-1 font-mono text-[9px] tabular-nums text-white/50 sm:gap-2 sm:text-[10.5px]">
                          <span className="truncate">
                            {horizon === "FULL_YEAR" ? (
                              `${fmtKm(ytd)} km logged`
                            ) : (
                              <>
                                <span className="sm:hidden">
                                  {row.regularSplitKm}+{bonusPts}
                                </span>
                                <span className="hidden sm:inline">
                                  {row.regularSplitKm} km + {bonusPts} bonus
                                </span>
                              </>
                            )}
                          </span>
                          <span
                            className={
                              pct >= 100
                                ? "shrink-0 text-emerald-300"
                                : "shrink-0 text-white/70"
                            }
                          >
                            {pct.toFixed(0)}%<span className="hidden sm:inline"> yr</span>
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
                      className={`mm-plinth group flex flex-col justify-between p-3 active:scale-[0.98] sm:p-5 ${
                        isAuto
                          ? "mm-plinth-teal min-h-[146px] sm:min-h-[192px]"
                          : "mm-plinth-amber min-h-[128px] sm:min-h-[168px]"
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
                            {isAuto ? "Auto-Promote ↑" : `${selectedSplitEval.split.playoffDateLabel} Playoff`}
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

      {/* ── 3. THE HERO STANDINGS TOWER (2026 Wrapped / Beat6Standings Design Language) ── */}
      {(() => {
        const maxScore = Math.max(
          1,
          ...divisionRows.map((r) => {
            if (horizon === "FULL_YEAR") {
              const full = runnerMap.get(r.name.trim().toLowerCase());
              return full?.completion ?? r.annualCompletionPct;
            }
            return r.splitPoints;
          })
        );

        const dividerBorderColor = isPremier
          ? "rgba(245, 215, 122, 0.22)"
          : "rgba(45, 212, 191, 0.24)";

        return (
          <section aria-label="League Standings Tower" className="space-y-2">
            {/* Translucent Liquid Glass Standing Tower */}
            <div
              style={{
                backgroundColor: "rgba(8, 12, 22, 0.86)",
                borderColor: dividerBorderColor,
                boxShadow:
                  "0 24px 60px -20px rgba(0, 0, 0, 0.88), inset 0 1px 0 rgba(255, 255, 255, 0.09)",
              }}
              className="overflow-hidden rounded-[24px] border backdrop-blur-xl"
              onMouseLeave={() => setHoveredRow(null)}
            >
              {/* Centered Division Header Streak (Dead-Center Pill Format) */}
              <div className="bg-black/30 px-4 py-3 sm:px-6">
                <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="h-px w-full"
                    style={{
                      background: isPremier
                        ? "linear-gradient(to right, transparent, rgba(245,215,122,0.55), rgba(245,215,122,0.3))"
                        : "linear-gradient(to right, transparent, rgba(45,212,191,0.55), rgba(45,212,191,0.3))",
                    }}
                  />
                  <span
                    className="inline-flex items-center justify-center gap-2 rounded-full border bg-black/65 px-4 py-1 font-mono text-[10.5px] font-semibold uppercase tracking-[0.2em] backdrop-blur-sm sm:text-[11px]"
                    style={{
                      borderColor: isPremier
                        ? "rgba(245,215,122,0.4)"
                        : "rgba(45,212,191,0.4)",
                      color: isPremier ? "#f5d77a" : "#5eead4",
                    }}
                  >
                    <span aria-hidden="true" className="opacity-55">·</span>
                    <span>
                      {isPremier ? "Premier League" : "Challengers League"}
                      {singleWeekNum !== null ? ` · Wk ${String(singleWeekNum).padStart(2, "0")}` : ""}
                    </span>
                    <span aria-hidden="true" className="opacity-55">·</span>
                  </span>
                  <span
                    aria-hidden="true"
                    className="h-px w-full"
                    style={{
                      background: isPremier
                        ? "linear-gradient(to left, transparent, rgba(245,215,122,0.55), rgba(245,215,122,0.3))"
                        : "linear-gradient(to left, transparent, rgba(45,212,191,0.55), rgba(45,212,191,0.3))",
                    }}
                  />
                </div>
              </div>

              {/* Premier-League-Style Column Header Strip (Desktop md+) */}
              <div
                aria-hidden="true"
                className="hidden border-y border-white/[0.07] bg-white/[0.02] py-2.5 pl-5 pr-6 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-white/40 md:grid md:grid-cols-[40px_minmax(0,1.4fr)_76px_76px_80px_118px_154px_82px] md:items-center md:gap-x-3"
              >
                <span>Pos</span>
                <span>Runner</span>
                <span className="text-right">
                  {isSingleWeek
                    ? `W${singleWeekNum} Km`
                    : horizon === "FULL_YEAR"
                    ? `W${formEndWeek}`
                    : "Split Km"}
                </span>
                <span className="text-right">Bonus</span>
                <span className="text-right">Wk Avg</span>
                <span className="text-right">YTD</span>
                <span className="text-center">Form (5W)</span>
                <span className="text-right text-white/75">
                  {isSingleWeek
                    ? "Wk Pts"
                    : horizon === "FULL_YEAR"
                    ? "Yr %"
                    : "Pts"}
                </span>
              </div>

              <ul className="divide-y divide-white/[0.08]">

                {divisionRows.length === 0 ? (
                  <li className="px-6 py-14 text-center text-xs text-white/50">
                    No runners seeded in this division yet.
                  </li>
                ) : (
                  divisionRows.map((row, idx) => {
                    const full = runnerMap.get(row.name.trim().toLowerCase());
                    const aura = getRunnerAura(row.name);
                    const metalHex = podiumMetalHex(row.position);
                    const yearlyKm = full?.yearlyKm ?? row.yearlyKmToDate;
                    const annualTarget = full?.annualTarget ?? row.annualTargetKm;
                    const completion = full?.completion ?? row.annualCompletionPct;
                    const weeklyKms = full?.weeklyKms ?? [];
                    const nameKey = row.name.trim().toLowerCase();
                    const isExpanded = expandedName === row.name;
                    const isRowHovered = hoveredRow === row.name;

                    const activeScore = horizon === "FULL_YEAR" ? completion : row.splitPoints;
                    const maxRatio = Math.max(0.04, Math.min(1, activeScore / maxScore));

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
                      !isSingleWeek &&
                      horizon !== "FULL_YEAR" &&
                      isPremier &&
                      idx === 4 &&
                      divisionRows.length >= 5;
                    const hasSubCutlineAbove =
                      !isSingleWeek &&
                      horizon !== "FULL_YEAR" &&
                      !isPremier &&
                      idx === 2 &&
                      divisionRows.length > 2;

                    const statusTag = isSingleWeek
                      ? null
                      : isAutoDrop
                      ? {
                          label: "Relegation",
                          cls: "border-rose-500/35 bg-rose-500/12 text-rose-300",
                        }
                      : isAutoPromo
                      ? {
                          label: "Auto ↑",
                          cls: "border-[#2dd4bf]/35 bg-[#2dd4bf]/12 text-[#5eead4]",
                        }
                      : isPlayoffDef || isPlayoffChal
                      ? {
                          label: "Playoff",
                          cls: "border-amber-500/35 bg-amber-500/12 text-amber-200",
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

                    const spineColor = isAutoDrop
                      ? "#fb7185"
                      : metalHex ?? aura.accentHex;

                    // Compute expanded stats
                    const activeSlice = weeklyKms.slice(0, Math.max(1, formEndWeek));
                    const activeWeeks = activeSlice.filter((k) => k > 0.01);
                    const avgActiveKm =
                      activeWeeks.length > 0
                        ? activeWeeks.reduce((s, k) => s + k, 0) / activeWeeks.length
                        : 0;
                    let peakWkNum = 1;
                    let peakWkKm = 0;
                    activeSlice.forEach((k, i) => {
                      if (k > peakWkKm) {
                        peakWkKm = k;
                        peakWkNum = i + 1;
                      }
                    });
                    const bonusPts = row.bonusWeeksHit * WEEKLY_BONUS_POINTS;

                    const stakeDisplay = splitPodiumPrize
                      ? { text: `+₹${splitPodiumPrize.toLocaleString("en-IN")}`, cls: "text-[#f5d77a]" }
                      : chalAutoPrize
                      ? { text: `+₹${chalAutoPrize.toLocaleString("en-IN")}`, cls: "text-[#5eead4]" }
                      : chalPlayoffPrize
                      ? {
                          text: isCompletedSplit
                            ? `+₹${chalPlayoffPrize}`
                            : `+₹${chalPlayoffPrize} PO`,
                          cls: isCompletedSplit ? "text-emerald-300" : "text-amber-200",
                        }
                      : yePrize
                      ? {
                          text: `${yePrize.sharePct}% · ₹${yePrize.cashInr.toLocaleString("en-IN")}`,
                          cls: "text-[#f5d77a]",
                        }
                      : full && full.netWalletInr > 0
                      ? { text: `+₹${full.netWalletInr.toLocaleString("en-IN")}`, cls: "text-emerald-300" }
                      : full && full.netWalletInr < 0
                      ? { text: `−₹${Math.abs(full.netWalletInr).toLocaleString("en-IN")}`, cls: "text-rose-300" }
                      : null;

                    return (
                      <React.Fragment key={row.name}>
                        {/* Centered Qualification / Relegation Cutline Streak */}
                        {hasL1CutlineAbove && (
                          <li aria-hidden="true" className="relative bg-black/30 px-4 py-2">
                            <div className="flex items-center gap-3">
                              <span className="h-px flex-1 bg-gradient-to-r from-transparent via-rose-400/45 to-rose-400/20" />
                              <span className="inline-flex items-center justify-center gap-2 rounded-full border border-rose-400/30 bg-black/55 px-3.5 py-0.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.18em] text-rose-300 backdrop-blur-sm">
                                <span className="opacity-60">·</span>
                                <span>Playoff & Relegation Zone</span>
                                <span className="opacity-60">·</span>
                              </span>
                              <span className="h-px flex-1 bg-gradient-to-l from-transparent via-rose-400/45 to-rose-400/20" />
                            </div>
                          </li>
                        )}
                        {hasSubCutlineAbove && (
                          <li aria-hidden="true" className="relative bg-black/30 px-4 py-2">
                            <div className="flex items-center gap-3">
                              <span className="h-px flex-1 bg-gradient-to-r from-transparent via-slate-300/40 to-slate-300/20" />
                              <span className="inline-flex items-center justify-center gap-2 rounded-full border border-slate-300/25 bg-black/55 px-3.5 py-0.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.18em] text-slate-200 backdrop-blur-sm">
                                <span className="opacity-60">·</span>
                                <span>Challengers Pack</span>
                                <span className="opacity-60">·</span>
                              </span>
                              <span className="h-px flex-1 bg-gradient-to-l from-transparent via-slate-300/40 to-slate-300/20" />
                            </div>
                          </li>
                        )}

                        <li
                          className="relative"
                          onMouseEnter={() => setHoveredRow(row.name)}
                        >
                          {/* Left 3px Vertical House-Color Light Spine */}
                          <span
                            aria-hidden="true"
                            style={{
                              backgroundColor: spineColor,
                              boxShadow:
                                isExpanded || isRowHovered
                                  ? `0 0 12px ${spineColor}`
                                  : "none",
                              opacity: isExpanded || isRowHovered ? 1 : 0.72,
                            }}
                            className="pointer-events-none absolute inset-y-1.5 left-0 z-20 w-[3px] rounded-r-full transition-[opacity,box-shadow] duration-150"
                          />

                          <div
                            style={
                              isExpanded
                                ? {
                                    background: `linear-gradient(90deg, ${aura.glassTintCss} 0%, rgba(255,255,255,0.04) 70%)`,
                                  }
                                : undefined
                            }
                            className="relative overflow-hidden transition-colors duration-150 hover:bg-white/[0.04]"
                          >
                            {/* Subtle proportional progress wash */}
                            <div
                              aria-hidden="true"
                              style={{
                                transform: `scaleX(${maxRatio})`,
                                transformOrigin: "left center",
                                background:
                                  "linear-gradient(90deg, rgba(255,255,255,0.075) 0%, rgba(255,255,255,0.01) 100%)",
                              }}
                              className="pointer-events-none absolute inset-y-0 left-0 w-full transition-transform duration-500"
                            />

                            <button
                              type="button"
                              aria-expanded={isExpanded}
                              onClick={() =>
                                setExpandedName(isExpanded ? null : row.name)
                              }
                              className="relative z-10 grid min-h-[58px] w-full cursor-pointer grid-cols-[28px_minmax(0,1fr)_auto_68px] items-center gap-x-3 gap-y-2 py-3 pl-4 pr-4 text-left md:grid-cols-[40px_minmax(0,1.4fr)_76px_76px_80px_118px_154px_82px] md:gap-x-3 md:pl-5 md:pr-6"
                            >
                              {/* Editorial Italic Instrument Serif Position */}
                              <span
                                style={{
                                  color:
                                    metalHex ??
                                    (isExpanded || isRowHovered
                                      ? aura.accentHex
                                      : isAutoDrop
                                      ? "#fb7185"
                                      : isPremier
                                      ? "rgba(255,255,255,0.9)"
                                      : "rgba(255,255,255,0.52)"),
                                }}
                                className="mm-wrapped-serif italic text-[26px] leading-none tabular-nums sm:text-[28px]"
                              >
                                {row.position}
                              </span>

                              {/* Runner Name + Status Pill (Clean, zero stat clutter under name on desktop) */}
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="truncate text-[15px] font-semibold leading-tight tracking-tight text-white transition-transform duration-150 group-hover:translate-x-[2px] sm:text-[16px]">
                                    {row.name}
                                  </span>
                                  {statusTag && (
                                    <span
                                      className={`rounded-full border px-2 py-0.5 font-mono text-[9.5px] font-medium uppercase tracking-[0.06em] ${statusTag.cls}`}
                                    >
                                      {statusTag.label}
                                    </span>
                                  )}
                                </div>

                                {/* Mobile compact context + 5-week form */}
                                <div className="mt-1 flex items-center gap-1 md:hidden" aria-label="Last 5 weeks form guide">
                                  {full?.hasWeeklyLogs ? (
                                    last5.map((wk) => {
                                      const hit =
                                        row.bonusThresholdKm > 0 &&
                                        wk.km >= row.bonusThresholdKm;
                                      const ran = wk.km > 0.01;
                                      return (
                                        <span
                                          key={wk.weekNum}
                                          className={`flex h-5 w-5 items-center justify-center rounded-full border text-[8.5px] font-semibold leading-none tabular-nums ${
                                            hit
                                              ? "border-emerald-400/50 bg-emerald-500/25 text-emerald-200"
                                              : ran
                                              ? "border-white/20 bg-white/10 text-white/75"
                                              : "border-rose-400/35 bg-rose-500/15 text-rose-300"
                                          }`}
                                        >
                                          {Math.round(wk.km)}
                                        </span>
                                      );
                                    })
                                  ) : (
                                    <span className="font-mono text-[10px] text-white/35">
                                      Sheet YTD
                                    </span>
                                  )}
                                </div>
                              </div>

                              {/* Desktop Column: Split KM (or Single Week / Latest Wk KM) */}
                              <div className="hidden text-right font-mono text-[13px] font-medium tabular-nums text-white/85 md:block">
                                {isSingleWeek || horizon === "FULL_YEAR"
                                  ? `${fmtDec1(row.currentWeekKm)}`
                                  : row.regularSplitKm.toLocaleString("en-IN")}
                              </div>

                              {/* Desktop Column: Weekly Target Bonuses */}
                              <div className="hidden text-right font-mono text-[12.5px] font-medium tabular-nums md:block">
                                {bonusPts > 0 ? (
                                  <span style={{ color: isPremier ? "#f5d77a" : "#5eead4" }}>
                                    +{bonusPts}
                                  </span>
                                ) : (
                                  <span className="text-white/30">0</span>
                                )}
                              </div>

                              {/* Desktop Column: Active Week Average */}
                              <div className="hidden text-right font-mono text-[12.5px] tabular-nums text-white/65 md:block">
                                {avgActiveKm > 0 ? `${avgActiveKm.toFixed(1)}` : "—"}
                              </div>

                              {/* Desktop & Mobile Supporting Metric: YTD / Target */}
                              <div className="text-right tabular-nums">
                                <div className="text-xs font-semibold text-white/90 sm:text-[13px]">
                                  {fmtKm(yearlyKm)}{" "}
                                  <span className="font-normal text-white/45">km</span>
                                </div>
                                <div className="font-mono text-[10px] text-white/40">
                                  {annualTarget > 0
                                    ? `${completion.toFixed(0)}% of ${fmtKm(annualTarget)}`
                                    : "—"}
                                </div>
                              </div>

                              {/* Desktop Column: Last 5 Weeks Form Guide */}
                              <div
                                aria-label="Last 5 weeks form guide"
                                className="hidden items-center justify-center gap-1.5 md:flex"
                              >
                                {full?.hasWeeklyLogs ? (
                                  last5.map((wk) => {
                                    const hit =
                                      row.bonusThresholdKm > 0 &&
                                      wk.km >= row.bonusThresholdKm;
                                    const ran = wk.km > 0.01;
                                    return (
                                      <span
                                        key={wk.weekNum}
                                        title={`W${String(wk.weekNum).padStart(2, "0")}: ${wk.km.toFixed(1)} km${
                                          hit
                                            ? ` (+${WEEKLY_BONUS_POINTS} bonus)`
                                            : ran
                                            ? ""
                                            : " (0 km week)"
                                        }`}
                                        className={`flex h-6 w-6 items-center justify-center rounded-full border text-[9px] font-semibold leading-none tabular-nums transition-transform duration-150 hover:scale-110 ${
                                          hit
                                            ? "border-emerald-400/55 bg-emerald-500/25 text-emerald-200 shadow-[0_0_8px_rgba(16,185,129,0.28)]"
                                            : ran
                                            ? "border-white/20 bg-white/10 text-white/80"
                                            : "border-rose-400/35 bg-rose-500/15 text-rose-300"
                                        }`}
                                      >
                                        {Math.round(wk.km)}
                                      </span>
                                    );
                                  })
                                ) : (
                                  <span className="font-mono text-[10.5px] text-white/35">
                                    —
                                  </span>
                                )}
                              </div>

                              {/* Highlighted Primary Metric (PTS or YR %) */}
                              <div className="text-right tabular-nums">
                                {!isSingleWeek && horizon === "FULL_YEAR" ? (
                                  <span
                                    style={
                                      metalHex
                                        ? { color: metalHex }
                                        : isExpanded
                                        ? { color: aura.accentHex }
                                        : undefined
                                    }
                                    className={`text-base font-bold sm:text-lg ${
                                      completion >= 100
                                        ? "text-emerald-300"
                                        : "text-white"
                                    }`}
                                  >
                                    <RollingNumber
                                      value={completion}
                                      decimals={1}
                                      suffix="%"
                                    />
                                  </span>
                                ) : (
                                  <div className="flex items-baseline justify-end gap-1">
                                    <span
                                      style={
                                        metalHex
                                          ? { color: metalHex }
                                          : isExpanded
                                          ? { color: aura.accentHex }
                                          : undefined
                                      }
                                      className="text-base font-bold text-white sm:text-lg"
                                    >
                                      <RollingNumber value={Math.round(row.splitPoints)} />
                                    </span>
                                    <span className="font-mono text-[10px] text-white/40 md:hidden">
                                      pts
                                    </span>
                                  </div>
                                )}
                              </div>
                            </button>

                            {/* Expandable 52-Week Activity Chamber */}
                            <AnimatePresence initial={false}>
                              {isExpanded && (
                                <motion.div
                                  initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: -4 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  exit={{ opacity: 0 }}
                                  transition={{
                                    duration: motionTokens.duration.fast,
                                    ease: motionTokens.easing.smooth,
                                  }}
                                  className="relative z-10 space-y-3 border-t border-white/10 bg-black/30 pl-4 pr-4 pb-4 pt-3.5 sm:pl-6 sm:pr-6"
                                >
                                  {full?.hasWeeklyLogs && (
                                    <div className="rounded-[14px] border border-white/10 bg-black/35 p-3">
                                      <div className="mb-2 flex items-center justify-between text-[11px] font-medium text-white/60">
                                        <span>Weekly Activity · Through W{String(formEndWeek).padStart(2, "0")}</span>
                                        <span className="font-mono tabular-nums text-white/90">
                                          Peak W{String(peakWkNum).padStart(2, "0")} ·{" "}
                                          {peakWkKm.toFixed(1)} km
                                        </span>
                                      </div>

                                      <WeeklyBars
                                        weeklyKms={weeklyKms}
                                        weeks={Math.max(1, formEndWeek)}
                                        weeklyTarget={row.bonusThresholdKm}
                                        accentHex={aura.accentHex}
                                        height={48}
                                        highlightTarget
                                      />
                                    </div>
                                  )}

                                  <div className="grid grid-cols-2 gap-2 text-center tabular-nums sm:grid-cols-4">
                                    <div className="rounded-[12px] border border-white/[0.06] bg-black/35 px-2.5 py-2">
                                      <div className="font-mono text-[9.5px] uppercase tracking-[0.1em] text-white/45">
                                        Active Avg
                                      </div>
                                      <div className="mt-0.5 text-xs font-semibold text-white">
                                        {avgActiveKm.toFixed(1)} km/wk
                                      </div>
                                    </div>
                                    <div className="rounded-[12px] border border-white/[0.06] bg-black/35 px-2.5 py-2">
                                      <div className="font-mono text-[9.5px] uppercase tracking-[0.1em] text-white/45">
                                        Split Formula
                                      </div>
                                      <div className="mt-0.5 text-xs font-semibold text-white">
                                        {row.regularSplitKm} + {bonusPts}
                                      </div>
                                    </div>
                                    <div className="rounded-[12px] border border-white/[0.06] bg-black/35 px-2.5 py-2">
                                      <div className="font-mono text-[9.5px] uppercase tracking-[0.1em] text-white/45">
                                        Year Target
                                      </div>
                                      <div className="mt-0.5 text-xs font-semibold text-white">
                                        {completion.toFixed(1)}%
                                      </div>
                                    </div>
                                    <div className="rounded-[12px] border border-white/[0.06] bg-black/35 px-2.5 py-2">
                                      <div className="font-mono text-[9.5px] uppercase tracking-[0.1em] text-white/45">
                                        Stakes / Wallet
                                      </div>
                                      <div
                                        className={`mt-0.5 text-xs font-semibold ${
                                          stakeDisplay?.cls ?? "text-white/70"
                                        }`}
                                      >
                                        {stakeDisplay?.text ?? "₹0"}
                                      </div>
                                    </div>
                                  </div>

                                  <div className="flex items-center justify-between pt-0.5">
                                    <span className="font-mono text-[10.5px] text-white/40">
                                      Target {row.bonusThresholdKm.toFixed(1)} km/wk for +{WEEKLY_BONUS_POINTS} bonus pts
                                    </span>
                                    <Link
                                      href={`/runners/${encodeURIComponent(row.name)}`}
                                      onClick={(e) => e.stopPropagation()}
                                      className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full bg-white px-4 text-xs font-semibold text-neutral-950 transition-transform duration-150 hover:bg-neutral-100 active:scale-[0.96]"
                                    >
                                      <span>Open Dossier</span>
                                      <span aria-hidden="true">→</span>
                                    </Link>
                                  </div>
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        </li>
                      </React.Fragment>
                    );
                  })
                )}
              </ul>
            </div>

            {/* Subtle Legend Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-2 pt-1 text-[10.5px] text-white/45">
              <div className="flex flex-wrap items-center gap-3.5">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-emerald-500 shadow-[0_0_6px_rgba(16,185,129,0.5)]" />
                  Target hit (+{WEEKLY_BONUS_POINTS} pts)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-white/30" />
                  Active week
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full border border-rose-400/50 bg-rose-500/25" />
                  0 km (2× B2B = ₹{ZERO_WEEK_FINE})
                </span>
              </div>
              <span className="font-mono text-[10px] text-white/35">
                Tap row for weekly graph
              </span>
            </div>
          </section>
        );
      })()}

      {/* ── 4. SEASON PULSE — TACTILE INTERACTIVE TELEMETRY DECK ── */}
      <SeasonPulseDeck
        activeDivision={activeDivision}
        horizon={horizon}
        divisionRows={divisionRows}
        runnerMap={runnerMap}
        globalStats={globalStats}
        splitLabel={selectedSplitEval.split.label}
        splitStartWeek={selectedSplitEval.split.regularStartWeek}
        splitPlayoffWeek={selectedSplitEval.split.playoffWeek}
        auditDateLabel={selectedSplitEval.split.auditDateLabel}
        isCompletedSplit={isCompletedSplit}
        formEndWeek={formEndWeek}
        elapsedInSplit={elapsedInSplit}
        splitSpanWeeks={splitSpanWeeks}
        onOpenPotModal={onOpenPotModal}
      />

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
