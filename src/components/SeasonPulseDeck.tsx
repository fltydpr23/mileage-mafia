"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { RollingNumber, SpotlightSurface } from "@/components/KineticPrimitives";
import { motionTokens } from "@/lib/motion-tokens";
import type { EnrichedRunner, LeaderboardGlobalStats } from "@/app/leaderboard/page";
import {
  WEEKLY_BONUS_POINTS,
  ZERO_WEEK_FINE,
} from "@/lib/registration";
import type {
  LeagueTier,
  RunnerSplitRow,
} from "@/lib/league2027";
import { getRunnerAura } from "@/components/season2026/runnerAura";

type PulseCardId = "volume" | "hottest" | "bonus" | "fines";

interface SeasonPulseDeckProps {
  activeDivision: LeagueTier;
  horizon: 1 | 2 | 3 | "FULL_YEAR";
  divisionRows: RunnerSplitRow[];
  runnerMap: Map<string, EnrichedRunner>;
  globalStats: LeaderboardGlobalStats;
  splitLabel: string;
  splitStartWeek: number;
  splitPlayoffWeek: number;
  auditDateLabel: string;
  isCompletedSplit: boolean;
  formEndWeek: number;
  elapsedInSplit: number;
  splitSpanWeeks: number;
  onOpenPotModal: () => void;
}

function fmtKm(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return "0";
  return Math.round(n).toLocaleString("en-IN");
}

function fmtDec1(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return "0.0";
  return n.toFixed(1);
}

export default function SeasonPulseDeck({
  activeDivision,
  horizon,
  divisionRows,
  runnerMap,
  globalStats,
  splitLabel,
  splitStartWeek,
  splitPlayoffWeek,
  auditDateLabel,
  isCompletedSplit,
  formEndWeek,
  elapsedInSplit,
  splitSpanWeeks,
  onOpenPotModal,
}: SeasonPulseDeckProps) {
  const reduceMotion = useReducedMotion();
  const [selectedCard, setSelectedCard] = useState<PulseCardId | null>(null);
  const [hoveredTick, setHoveredTick] = useState<number | null>(null);
  const [pinnedTick, setPinnedTick] = useState<number | null>(null);

  const isPremier = activeDivision === "LEAGUE_1";
  const accentHex = isPremier ? "#f5d77a" : "#2dd4bf";
  const accentRgb = isPremier ? "245, 215, 122" : "45, 212, 191";
  const divisionLabel = isPremier ? "Premier" : "Challengers";

  const clubPct =
    globalStats.totalTargetKm > 0
      ? Math.min(100, (globalStats.totalKm / globalStats.totalTargetKm) * 100)
      : 0;

  const pulseStartWk = horizon === "FULL_YEAR" ? 1 : splitStartWeek;
  const pulseEndWk =
    horizon === "FULL_YEAR"
      ? globalStats.currentWeek
      : Math.min(globalStats.currentWeek, splitPlayoffWeek);

  // Hottest single week + top 3 single weeks
  const hottestList = useMemo(() => {
    const entries: Array<{
      name: string;
      km: number;
      weekNum: number;
      accentHex: string;
    }> = [];
    for (const row of divisionRows) {
      const full = runnerMap.get(row.name.trim().toLowerCase());
      if (!full || !full.hasWeeklyLogs) continue;
      const aura = getRunnerAura(row.name);
      for (let wk = pulseStartWk; wk <= pulseEndWk; wk++) {
        const km = full.weeklyKms[wk - 1] ?? 0;
        if (km > 0) {
          entries.push({
            name: row.name,
            km,
            weekNum: wk,
            accentHex: aura.accentHex,
          });
        }
      }
    }
    entries.sort((a, b) => b.km - a.km);
    return entries;
  }, [divisionRows, runnerMap, pulseStartWk, pulseEndWk]);

  const hottest = hottestList[0] ?? null;

  // Bonus king + top 3 bonus leaders
  const bonusLeaders = useMemo(() => {
    return [...divisionRows]
      .filter((r) => r.bonusWeeksHit > 0)
      .sort((a, b) => b.bonusWeeksHit - a.bonusWeeksHit || b.splitPoints - a.splitPoints)
      .slice(0, 4)
      .map((r) => ({
        name: r.name,
        hits: r.bonusWeeksHit,
        pts: r.bonusWeeksHit * WEEKLY_BONUS_POINTS,
        accentHex: getRunnerAura(r.name).accentHex,
      }));
  }, [divisionRows]);

  const bonusKing = bonusLeaders[0] ?? null;

  // Fine watch: runners with 0 km on latest week & back-to-back risk
  const fineWatch = useMemo(() => {
    const idle: Array<{
      name: string;
      consecutiveZeros: number;
      fineTotal: number;
      accentHex: string;
    }> = [];
    for (const row of divisionRows) {
      const full = runnerMap.get(row.name.trim().toLowerCase());
      if (!full?.hasWeeklyLogs) continue;
      const wkKm = full.weeklyKms[formEndWeek - 1] ?? 0;
      if (wkKm <= 0) {
        let streak = 0;
        for (let w = formEndWeek - 1; w >= 0; w--) {
          if ((full.weeklyKms[w] ?? 0) <= 0) streak++;
          else break;
        }
        idle.push({
          name: row.name,
          consecutiveZeros: streak,
          fineTotal: full.mafiaFine ?? 0,
          accentHex: getRunnerAura(row.name).accentHex,
        });
      }
    }
    idle.sort((a, b) => b.consecutiveZeros - a.consecutiveZeros || b.fineTotal - a.fineTotal);
    return idle;
  }, [divisionRows, runnerMap, formEndWeek]);

  const totalFines = globalStats.zeroKmFinesTotal + globalStats.relegationFinesTotal;

  // Mini spark bars for the Hottest Week card (top 10 weeks across division)
  const hottestMiniBars = useMemo(() => {
    const weekTotals: number[] = [];
    const span = Math.max(1, pulseEndWk - pulseStartWk + 1);
    const start = span > 10 ? pulseEndWk - 9 : pulseStartWk;
    for (let wk = start; wk <= pulseEndWk; wk++) {
      let best = 0;
      for (const row of divisionRows) {
        const full = runnerMap.get(row.name.trim().toLowerCase());
        const km = full?.weeklyKms[wk - 1] ?? 0;
        if (km > best) best = km;
      }
      weekTotals.push(best);
    }
    const maxV = Math.max(1, ...weekTotals);
    return weekTotals.map((km, i) => ({
      wk: start + i,
      km,
      ratio: Math.max(0.14, km / maxV),
      isPeak: hottest ? start + i === hottest.weekNum : false,
    }));
  }, [divisionRows, runnerMap, pulseStartWk, pulseEndWk, hottest]);

  // Per-tick metadata for the interactive timeline
  const tickCount = horizon === "FULL_YEAR" ? 13 : Math.max(1, splitSpanWeeks);
  const filledTicks =
    horizon === "FULL_YEAR"
      ? Math.min(tickCount, Math.ceil(globalStats.currentWeek / 4))
      : elapsedInSplit;

  const activeTickIdx = hoveredTick ?? pinnedTick;
  const activeTickInfo = useMemo(() => {
    if (activeTickIdx === null) return null;
    if (horizon === "FULL_YEAR") {
      const wkStart = activeTickIdx * 4 + 1;
      const wkEnd = Math.min(52, wkStart + 3);
      let blockTotal = 0;
      for (const row of divisionRows) {
        const full = runnerMap.get(row.name.trim().toLowerCase());
        if (!full?.hasWeeklyLogs) continue;
        for (let wk = wkStart; wk <= wkEnd; wk++) {
          blockTotal += full.weeklyKms[wk - 1] ?? 0;
        }
      }
      return {
        label: `Weeks ${wkStart}–${wkEnd}`,
        badge: activeTickIdx < filledTicks ? "Logged" : "Upcoming",
        detail: blockTotal > 0 ? `${fmtKm(blockTotal)} km in ${divisionLabel}` : "No runs logged",
      };
    }

    const wkNum = splitStartWeek + activeTickIdx;
    const isPlayoff = activeTickIdx === tickCount - 1;
    let bestRunner = "";
    let bestKm = 0;
    let totalKm = 0;
    for (const row of divisionRows) {
      const full = runnerMap.get(row.name.trim().toLowerCase());
      if (!full?.hasWeeklyLogs) continue;
      const km = full.weeklyKms[wkNum - 1] ?? 0;
      totalKm += km;
      if (km > bestKm) {
        bestKm = km;
        bestRunner = row.name;
      }
    }
    const statusBadge = isPlayoff
      ? "Playoff Week"
      : wkNum === globalStats.currentWeek && !isCompletedSplit
      ? "Live Week"
      : activeTickIdx < filledTicks
      ? "Completed"
      : "Upcoming";
    return {
      label: `Week ${String(wkNum).padStart(2, "0")}`,
      badge: statusBadge,
      detail:
        totalKm > 0
          ? `${fmtKm(totalKm)} km total · Top: ${bestRunner} (${fmtDec1(bestKm)} km)`
          : "No runs logged yet",
    };
  }, [
    activeTickIdx,
    horizon,
    filledTicks,
    divisionRows,
    runnerMap,
    divisionLabel,
    splitStartWeek,
    tickCount,
    globalStats.currentWeek,
    isCompletedSplit,
  ]);

  const toggleCard = (id: PulseCardId) => {
    setSelectedCard((prev) => (prev === id ? null : id));
  };

  return (
    <section
      aria-label="Season Pulse Telemetry"
      className="space-y-3"
    >
      {/* Section eyebrow */}
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2 text-[10.5px] font-semibold uppercase tracking-[0.18em] text-white/55">
          <span
            aria-hidden="true"
            className="h-1.5 w-1.5 rounded-full"
            style={{
              backgroundColor: accentHex,
              boxShadow: `0 0 8px ${accentHex}`,
            }}
          />
          <span>Season Pulse</span>
          <span className="text-white/25">·</span>
          <span className="font-normal tracking-[0.1em] text-white/40 normal-case">
            Tap any card to inspect
          </span>
        </div>
        <span className="font-mono text-[10.5px] tabular-nums text-white/40">
          {divisionLabel} · W{String(formEndWeek).padStart(2, "0")}
        </span>
      </div>

      {/* ── 4 Tactile Interactive Glass Cards ── */}
      <div className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
        {/* 1. CLUB VOLUME */}
        <motion.button
          type="button"
          onClick={() => toggleCard("volume")}
          aria-expanded={selectedCard === "volume"}
          whileHover={reduceMotion ? undefined : { y: -3 }}
          whileTap={reduceMotion ? undefined : { scale: 0.985 }}
          transition={{ type: "spring", stiffness: 360, damping: 28 }}
          className="group relative flex flex-col justify-between overflow-hidden rounded-[20px] border text-left transition-[border-color,box-shadow] duration-200 cursor-pointer p-4 sm:p-5"
          style={{
            background:
              selectedCard === "volume"
                ? `linear-gradient(155deg, rgba(${accentRgb}, 0.14) 0%, rgba(10, 13, 20, 0.92) 55%, rgba(7, 9, 14, 0.96) 100%)`
                : "linear-gradient(160deg, rgba(18, 22, 32, 0.86) 0%, rgba(9, 11, 17, 0.92) 100%)",
            borderColor:
              selectedCard === "volume"
                ? `rgba(${accentRgb}, 0.45)`
                : "rgba(255, 255, 255, 0.09)",
            boxShadow:
              selectedCard === "volume"
                ? `0 20px 44px -18px rgba(0,0,0,0.9), 0 0 28px -12px rgba(${accentRgb}, 0.35), inset 0 1px 0 rgba(255,255,255,0.18)`
                : "0 14px 34px -18px rgba(0,0,0,0.85), inset 0 1px 0 rgba(255,255,255,0.09)",
          }}
        >
          {/* Specular top rim */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-4 top-0 h-px opacity-0 transition-opacity duration-200 group-hover:opacity-100"
            style={{
              background: `linear-gradient(90deg, transparent, ${accentHex}, transparent)`,
            }}
          />

          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-white/50 transition-colors group-hover:text-white/80">
              Club Volume
            </span>
            <span
              className="rounded-full border border-white/10 bg-white/[0.05] px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-white/80 transition-colors group-hover:border-white/20"
            >
              {clubPct.toFixed(0)}%
            </span>
          </div>

          <div className="mt-3">
            <div className="flex items-baseline gap-1.5 tabular-nums">
              <span className="text-[24px] font-semibold leading-none tracking-tight text-white sm:text-[28px]">
                <RollingNumber value={Math.round(globalStats.totalKm)} localeInr />
              </span>
              <span className="font-mono text-[11px] text-white/40">
                / {fmtKm(globalStats.totalTargetKm)} km
              </span>
            </div>

            {/* Animated volume bar with sheen */}
            <div className="relative mt-3 h-[5px] w-full overflow-hidden rounded-full bg-white/[0.08]">
              <motion.div
                initial={reduceMotion ? false : { width: 0 }}
                animate={{ width: `${clubPct}%` }}
                transition={{ duration: 0.9, ease: motionTokens.easing.smooth }}
                className="relative h-full overflow-hidden rounded-full"
                style={{
                  background: `linear-gradient(90deg, rgba(${accentRgb}, 0.65), ${accentHex})`,
                  boxShadow: `0 0 12px rgba(${accentRgb}, 0.5)`,
                }}
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 w-10 bg-gradient-to-r from-transparent via-white/50 to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100 mm-pulse-bar-sheen"
                />
              </motion.div>
            </div>
          </div>
        </motion.button>

        {/* 2. HOTTEST WEEK */}
        <motion.button
          type="button"
          onClick={() => toggleCard("hottest")}
          aria-expanded={selectedCard === "hottest"}
          whileHover={reduceMotion ? undefined : { y: -3 }}
          whileTap={reduceMotion ? undefined : { scale: 0.985 }}
          transition={{ type: "spring", stiffness: 360, damping: 28 }}
          className="group relative flex flex-col justify-between overflow-hidden rounded-[20px] border text-left transition-[border-color,box-shadow] duration-200 cursor-pointer p-4 sm:p-5"
          style={{
            background:
              selectedCard === "hottest"
                ? "linear-gradient(155deg, rgba(16, 185, 129, 0.14) 0%, rgba(10, 13, 20, 0.92) 55%, rgba(7, 9, 14, 0.96) 100%)"
                : "linear-gradient(160deg, rgba(18, 22, 32, 0.86) 0%, rgba(9, 11, 17, 0.92) 100%)",
            borderColor:
              selectedCard === "hottest"
                ? "rgba(52, 211, 153, 0.45)"
                : "rgba(255, 255, 255, 0.09)",
            boxShadow:
              selectedCard === "hottest"
                ? "0 20px 44px -18px rgba(0,0,0,0.9), 0 0 28px -12px rgba(52, 211, 153, 0.35), inset 0 1px 0 rgba(255,255,255,0.18)"
                : "0 14px 34px -18px rgba(0,0,0,0.85), inset 0 1px 0 rgba(255,255,255,0.09)",
          }}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-emerald-400 to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100"
          />

          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-white/50 transition-colors group-hover:text-white/80">
              Hottest Week
            </span>
            {hottest && (
              <span className="rounded-full border border-emerald-400/25 bg-emerald-500/10 px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-emerald-300">
                W{String(hottest.weekNum).padStart(2, "0")}
              </span>
            )}
          </div>

          <div className="mt-3 flex items-end justify-between gap-2">
            <div className="min-w-0">
              <div className="mm-wrapped-serif truncate text-[28px] italic leading-none text-white transition-colors group-hover:text-emerald-200 sm:text-[32px]">
                {hottest ? hottest.name : "—"}
              </div>
              <div className="mt-1 font-mono text-[11px] font-semibold tabular-nums text-emerald-300">
                {hottest ? `${fmtDec1(hottest.km)} km` : "No runs yet"}
              </div>
            </div>

            {/* Mini peak spark bars */}
            {hottestMiniBars.length > 0 && (
              <div className="flex h-8 shrink-0 items-end gap-[2.5px]" aria-hidden="true">
                {hottestMiniBars.map((bar) => (
                  <span
                    key={bar.wk}
                    className="w-[4px] rounded-full transition-transform duration-200 group-hover:scale-y-110"
                    style={{
                      height: `${Math.round(bar.ratio * 100)}%`,
                      transformOrigin: "bottom",
                      backgroundColor: bar.isPeak
                        ? "#34d399"
                        : "rgba(255,255,255,0.18)",
                      boxShadow: bar.isPeak
                        ? "0 0 8px rgba(52,211,153,0.75)"
                        : "none",
                    }}
                  />
                ))}
              </div>
            )}
          </div>
        </motion.button>

        {/* 3. BONUS KING */}
        <motion.button
          type="button"
          onClick={() => toggleCard("bonus")}
          aria-expanded={selectedCard === "bonus"}
          whileHover={reduceMotion ? undefined : { y: -3 }}
          whileTap={reduceMotion ? undefined : { scale: 0.985 }}
          transition={{ type: "spring", stiffness: 360, damping: 28 }}
          className="group relative flex flex-col justify-between overflow-hidden rounded-[20px] border text-left transition-[border-color,box-shadow] duration-200 cursor-pointer p-4 sm:p-5"
          style={{
            background:
              selectedCard === "bonus"
                ? `linear-gradient(155deg, rgba(${accentRgb}, 0.16) 0%, rgba(10, 13, 20, 0.92) 55%, rgba(7, 9, 14, 0.96) 100%)`
                : "linear-gradient(160deg, rgba(18, 22, 32, 0.86) 0%, rgba(9, 11, 17, 0.92) 100%)",
            borderColor:
              selectedCard === "bonus"
                ? `rgba(${accentRgb}, 0.45)`
                : "rgba(255, 255, 255, 0.09)",
            boxShadow:
              selectedCard === "bonus"
                ? `0 20px 44px -18px rgba(0,0,0,0.9), 0 0 28px -12px rgba(${accentRgb}, 0.35), inset 0 1px 0 rgba(255,255,255,0.18)`
                : "0 14px 34px -18px rgba(0,0,0,0.85), inset 0 1px 0 rgba(255,255,255,0.09)",
          }}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-4 top-0 h-px opacity-0 transition-opacity duration-200 group-hover:opacity-100"
            style={{
              background: `linear-gradient(90deg, transparent, ${accentHex}, transparent)`,
            }}
          />

          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-white/50 transition-colors group-hover:text-white/80">
              Most Consistent
            </span>
            {bonusKing && (
              <span
                className="rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums"
                style={{
                  borderColor: `rgba(${accentRgb}, 0.38)`,
                  backgroundColor: `rgba(${accentRgb}, 0.14)`,
                  color: accentHex,
                }}
              >
                +{bonusKing.pts}
              </span>
            )}
          </div>

          <div className="mt-3">
            <div className="flex items-baseline justify-between gap-2">
              <span className="mm-wrapped-serif truncate text-[28px] italic leading-none text-white transition-colors group-hover:text-[#f5df8c] sm:text-[32px]">
                {bonusKing ? bonusKing.name : "—"}
              </span>
              {bonusKing && (
                <span className="shrink-0 font-mono text-[11px] tabular-nums text-white/55">
                  {bonusKing.hits}×{WEEKLY_BONUS_POINTS}
                </span>
              )}
            </div>

            {/* Segmented target-hit pips */}
            <div className="mt-2.5 flex items-center gap-[3px]" aria-hidden="true">
              {Array.from({ length: Math.min(12, Math.max(6, bonusKing?.hits ?? 0)) }).map((_, i) => {
                const filled = i < (bonusKing?.hits ?? 0);
                return (
                  <span
                    key={i}
                    className="h-[4px] flex-1 rounded-full transition-transform duration-150 group-hover:scale-y-125"
                    style={{
                      backgroundColor: filled
                        ? accentHex
                        : "rgba(255,255,255,0.09)",
                      opacity: filled ? 0.55 + (i / 14) * 0.45 : 1,
                    }}
                  />
                );
              })}
            </div>
          </div>
        </motion.button>

        {/* 4. FINE WATCH */}
        <motion.button
          type="button"
          onClick={() => toggleCard("fines")}
          aria-expanded={selectedCard === "fines"}
          whileHover={reduceMotion ? undefined : { y: -3 }}
          whileTap={reduceMotion ? undefined : { scale: 0.985 }}
          transition={{ type: "spring", stiffness: 360, damping: 28 }}
          className="group relative flex flex-col justify-between overflow-hidden rounded-[20px] border text-left transition-[border-color,box-shadow] duration-200 cursor-pointer p-4 sm:p-5"
          style={{
            background:
              selectedCard === "fines"
                ? "linear-gradient(155deg, rgba(244, 63, 94, 0.14) 0%, rgba(10, 13, 20, 0.92) 55%, rgba(7, 9, 14, 0.96) 100%)"
                : "linear-gradient(160deg, rgba(18, 22, 32, 0.86) 0%, rgba(9, 11, 17, 0.92) 100%)",
            borderColor:
              selectedCard === "fines"
                ? "rgba(251, 113, 133, 0.45)"
                : "rgba(255, 255, 255, 0.09)",
            boxShadow:
              selectedCard === "fines"
                ? "0 20px 44px -18px rgba(0,0,0,0.9), 0 0 28px -12px rgba(244, 63, 94, 0.35), inset 0 1px 0 rgba(255,255,255,0.18)"
                : "0 14px 34px -18px rgba(0,0,0,0.85), inset 0 1px 0 rgba(255,255,255,0.09)",
          }}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-4 top-0 h-px bg-gradient-to-r from-transparent via-rose-400 to-transparent opacity-0 transition-opacity duration-200 group-hover:opacity-100"
          />

          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-white/50 transition-colors group-hover:text-white/80">
              {fineWatch.length > 0 && (
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-60" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-rose-400 shadow-[0_0_8px_rgba(251,113,133,0.9)]" />
                </span>
              )}
              Fine Watch
            </span>
            <span
              className={`rounded-full border px-2 py-0.5 font-mono text-[10px] font-semibold tabular-nums ${
                fineWatch.length > 0
                  ? "border-rose-400/30 bg-rose-500/12 text-rose-300"
                  : "border-emerald-400/25 bg-emerald-500/10 text-emerald-300"
              }`}
            >
              {fineWatch.length > 0 ? `${fineWatch.length} idle` : "Clean"}
            </span>
          </div>

          <div className="mt-3">
            <div className="flex items-baseline justify-between gap-2 tabular-nums">
              <span className="text-[24px] font-semibold leading-none tracking-tight text-white sm:text-[28px]">
                <RollingNumber value={totalFines} prefix="₹" localeInr />
              </span>
              <span className="font-mono text-[10.5px] text-rose-300/80">
                W{String(formEndWeek).padStart(2, "0")}
              </span>
            </div>
            <div className="mt-1.5 truncate text-[11px] text-white/45">
              {fineWatch.length > 0
                ? `0 km: ${fineWatch.slice(0, 2).map((r) => r.name).join(", ")}${
                    fineWatch.length > 2 ? ` +${fineWatch.length - 2}` : ""
                  }`
                : "All runners logged mileage"}
            </div>
          </div>
        </motion.button>
      </div>

      {/* ── Interactive Telemetry Detail Drawer (Expands on Click) ── */}
      <AnimatePresence initial={false}>
        {selectedCard && (
          <motion.div
            key={selectedCard}
            initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4 }}
            transition={{ duration: 0.22, ease: motionTokens.easing.smooth }}
            className="overflow-hidden rounded-[20px] border border-white/[0.11] bg-[#090c14]/90 p-4 backdrop-blur-xl sm:px-5 sm:py-4"
            style={{
              boxShadow:
                "0 20px 50px -20px rgba(0,0,0,0.85), inset 0 1px 0 rgba(255,255,255,0.08)",
            }}
          >
            {selectedCard === "volume" && (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="space-y-1">
                  <div className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-white/45">
                    Club Mileage Breakdown
                  </div>
                  <div className="text-sm text-white/85 tabular-nums">
                    <span className="font-semibold text-white">{fmtKm(globalStats.totalKm)} km</span> logged across{" "}
                    <span className="font-semibold text-white">{globalStats.totalRunners} runners</span> ·{" "}
                    <span className="text-white/60">
                      {fmtKm(Math.max(0, globalStats.totalTargetKm - globalStats.totalKm))} km remaining to collective target
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={onOpenPotModal}
                    className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-4 text-xs font-medium text-white transition-colors hover:bg-white/[0.12]"
                  >
                    <span>Open Prize Pot</span>
                    <span aria-hidden="true">↗</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedCard(null)}
                    className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-white/45 transition-colors hover:bg-white/10 hover:text-white"
                    aria-label="Close panel"
                  >
                    ✕
                  </button>
                </div>
              </div>
            )}

            {selectedCard === "hottest" && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-emerald-300/80">
                    Top Single-Week Performances · {divisionLabel}
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedCard(null)}
                    className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-white/45 transition-colors hover:bg-white/10 hover:text-white"
                    aria-label="Close panel"
                  >
                    ✕
                  </button>
                </div>
                {hottestList.length === 0 ? (
                  <p className="text-xs text-white/50">No logged runs in this window yet.</p>
                ) : (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                    {hottestList.slice(0, 3).map((item, idx) => (
                      <Link
                        key={`${item.name}-${item.weekNum}`}
                        href={`/runners/${encodeURIComponent(item.name)}`}
                        className="group flex items-center justify-between rounded-xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-2.5 transition-colors hover:border-emerald-400/35 hover:bg-emerald-500/[0.07]"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="mm-wrapped-serif text-xl italic text-white/50 group-hover:text-emerald-300">
                            {idx + 1}
                          </span>
                          <div>
                            <div className="text-sm font-semibold text-white">{item.name}</div>
                            <div className="font-mono text-[10px] text-white/45">
                              Week {String(item.weekNum).padStart(2, "0")}
                            </div>
                          </div>
                        </div>
                        <span className="font-mono text-xs font-semibold tabular-nums text-emerald-300">
                          {fmtDec1(item.km)} km →
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}

            {selectedCard === "bonus" && (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="font-mono text-[10.5px] uppercase tracking-[0.16em]" style={{ color: accentHex }}>
                    Most Weekly Target Bonuses · +{WEEKLY_BONUS_POINTS} pts each
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedCard(null)}
                    className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-white/45 transition-colors hover:bg-white/10 hover:text-white"
                    aria-label="Close panel"
                  >
                    ✕
                  </button>
                </div>
                {bonusLeaders.length === 0 ? (
                  <p className="text-xs text-white/50">No weekly bonuses earned yet in this split.</p>
                ) : (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
                    {bonusLeaders.map((item, idx) => (
                      <Link
                        key={item.name}
                        href={`/runners/${encodeURIComponent(item.name)}`}
                        className="group flex items-center justify-between rounded-xl border border-white/[0.08] bg-white/[0.03] px-3.5 py-2.5 transition-colors hover:bg-white/[0.07]"
                      >
                        <div className="flex items-center gap-2">
                          <span className="mm-wrapped-serif text-lg italic text-white/45">
                            {idx + 1}
                          </span>
                          <div>
                            <div className="text-sm font-semibold text-white">{item.name}</div>
                            <div className="font-mono text-[10px] text-white/45">
                              {item.hits} wks hit
                            </div>
                          </div>
                        </div>
                        <span
                          className="font-mono text-xs font-semibold tabular-nums"
                          style={{ color: item.accentHex }}
                        >
                          +{item.pts}
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}

            {selectedCard === "fines" && (
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-mono text-[10.5px] uppercase tracking-[0.16em] text-rose-300/85">
                    0 km Watch · W{String(formEndWeek).padStart(2, "0")} · 2× B2B = ₹{ZERO_WEEK_FINE}
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={onOpenPotModal}
                      className="inline-flex min-h-[30px] cursor-pointer items-center gap-1 rounded-full border border-rose-400/30 bg-rose-500/12 px-3 text-[11px] font-medium text-rose-200 transition-colors hover:bg-rose-500/20"
                    >
                      Fine Ledger ↗
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedCard(null)}
                      className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full text-white/45 transition-colors hover:bg-white/10 hover:text-white"
                      aria-label="Close panel"
                    >
                      ✕
                    </button>
                  </div>
                </div>
                {fineWatch.length === 0 ? (
                  <p className="text-xs text-emerald-300/80">
                    Everyone in {divisionLabel} logged mileage in Week {formEndWeek}. Zero fines triggered.
                  </p>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {fineWatch.map((item) => (
                      <Link
                        key={item.name}
                        href={`/runners/${encodeURIComponent(item.name)}`}
                        className="inline-flex items-center gap-2 rounded-full border border-rose-400/25 bg-rose-500/[0.08] px-3.5 py-1.5 text-xs transition-colors hover:border-rose-400/50 hover:bg-rose-500/[0.15]"
                      >
                        <span className="font-semibold text-white">{item.name}</span>
                        <span className="font-mono text-[10.5px] text-rose-300">
                          {item.consecutiveZeros >= 2
                            ? `${item.consecutiveZeros}w idle · fined`
                            : "1w idle · warning"}
                        </span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Tactile Interactive Segmented Week Timeline ── */}
      <SpotlightSurface
        as="div"
        accentRgb={accentRgb}
        radiusPx={260}
        className="overflow-hidden rounded-[20px] border border-white/[0.08] bg-[#080b12]/88 px-4 py-3.5 backdrop-blur-xl sm:px-5 sm:py-4"
      >
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-mono text-[11px] font-medium tabular-nums text-white/75">
              {horizon === "FULL_YEAR"
                ? `Season Progress · Week ${globalStats.currentWeek} of 52`
                : `${splitLabel} · ${elapsedInSplit} of ${splitSpanWeeks} wks`}
            </span>
            <AnimatePresence mode="wait">
              {activeTickInfo && (
                <motion.span
                  key={activeTickInfo.label}
                  initial={{ opacity: 0, y: 2 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -2 }}
                  transition={{ duration: 0.14 }}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.07] px-2.5 py-0.5 font-mono text-[10px] text-white/90"
                >
                  <span style={{ color: accentHex }}>{activeTickInfo.label}</span>
                  <span className="text-white/30">·</span>
                  <span>{activeTickInfo.badge}</span>
                  <span className="hidden text-white/30 sm:inline">·</span>
                  <span className="hidden text-white/65 sm:inline">{activeTickInfo.detail}</span>
                </motion.span>
              )}
            </AnimatePresence>
          </div>

          <span className="font-mono text-[11px] text-white/50">
            {isCompletedSplit ? "Settled · " : "Deadline · "}
            <span
              className="font-medium text-amber-200 underline decoration-amber-400/50 underline-offset-2"
            >
              {horizon === "FULL_YEAR" ? "December 31, 2027" : auditDateLabel}
            </span>
          </span>
        </div>

        {/* Interactive week bars */}
        <div
          className="relative z-10 mt-3 flex h-7 items-center gap-[4px]"
          onMouseLeave={() => setHoveredTick(null)}
          role="group"
          aria-label={`${elapsedInSplit} of ${splitSpanWeeks} weeks elapsed`}
        >
          {Array.from({ length: tickCount }).map((_, i) => {
            const isFilled = i < filledTicks;
            const isCurrent = i === filledTicks - 1 && !isCompletedSplit;
            const isPlayoffTick = horizon !== "FULL_YEAR" && i === tickCount - 1;
            const isHovered = hoveredTick === i;
            const isPinned = pinnedTick === i;
            const isNeighbor = hoveredTick !== null && Math.abs(hoveredTick - i) === 1;

            return (
              <button
                key={i}
                type="button"
                onMouseEnter={() => setHoveredTick(i)}
                onFocus={() => setHoveredTick(i)}
                onBlur={() => setHoveredTick(null)}
                onClick={() => setPinnedTick((prev) => (prev === i ? null : i))}
                aria-label={
                  horizon === "FULL_YEAR"
                    ? `Weeks ${i * 4 + 1} to ${Math.min(52, (i + 1) * 4)}`
                    : `Week ${splitStartWeek + i}${isPlayoffTick ? " (Playoff Week)" : ""}`
                }
                className="group/tick relative flex h-full flex-1 cursor-pointer items-center justify-center focus-visible:outline-none"
              >
                <span
                  className={`w-full rounded-[3px] transition-[height,background-color,opacity,box-shadow] duration-150 ${
                    isCurrent && !isHovered ? "mm-telemetry-pulse" : ""
                  }`}
                  style={{
                    height: isHovered || isPinned
                      ? "18px"
                      : isNeighbor
                      ? "11px"
                      : isCurrent
                      ? "9px"
                      : "6px",
                    backgroundColor: isFilled
                      ? isPlayoffTick
                        ? "#fbbf24"
                        : accentHex
                      : isPlayoffTick
                      ? "rgba(251, 191, 36, 0.25)"
                      : "rgba(255, 255, 255, 0.09)",
                    opacity: isHovered || isPinned ? 1 : isFilled ? (isCurrent ? 1 : 0.72) : 0.85,
                    boxShadow:
                      isHovered || isPinned || isCurrent
                        ? `0 0 12px ${isPlayoffTick ? "rgba(251,191,36,0.7)" : `rgba(${accentRgb}, 0.75)`}`
                        : "none",
                  }}
                />
              </button>
            );
          })}
        </div>

        {/* Mobile readout line when tapping a tick */}
        {activeTickInfo && (
          <div className="relative z-10 mt-1.5 text-[11px] text-white/60 sm:hidden">
            {activeTickInfo.detail}
          </div>
        )}
      </SpotlightSurface>

      <style>{`
        @keyframes mmPulseBarSheen {
          0% { transform: translateX(-140%); }
          100% { transform: translateX(340%); }
        }
        .mm-pulse-bar-sheen {
          animation: mmPulseBarSheen 1.8s ease-in-out infinite;
        }
        @media (prefers-reduced-motion: reduce) {
          .mm-pulse-bar-sheen { animation: none !important; }
        }
      `}</style>
    </section>
  );
}
