"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import type { EnrichedRunner, LeaderboardGlobalStats } from "@/app/leaderboard/page";
import {
  LEAGUE_1_BONUS_FLOOR_KM,
  RELEGATION_FINE,
  WEEKLY_BONUS_POINTS,
  ZERO_WEEK_FINE,
} from "@/lib/registration";
import type {
  LeagueTier,
  RunnerSplitRow,
  SeasonSimulationResult,
} from "@/lib/league2027";
import {
  DossierDivider,
  DossierSectionLabel,
  DossierStatTile,
  dossierFadeUp,
  getDossierTier,
} from "@/components/DossierPrimitives";

type SplitHorizon = 1 | 2 | 3 | "FULL_YEAR";

interface LeagueTelemetryDashboardProps {
  activeDivision: LeagueTier;
  onDivisionChange: (tier: LeagueTier) => void;
  runners: EnrichedRunner[];
  simulation: SeasonSimulationResult;
  globalStats: LeaderboardGlobalStats;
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

export default function LeagueTelemetryDashboard({
  activeDivision,
  onDivisionChange,
  runners,
  simulation,
  globalStats,
  onOpenPotModal,
}: LeagueTelemetryDashboardProps) {
  const router = useRouter();

  const defaultSplitId = simulation.activeSplit.split.id;
  const [horizon, setHorizon] = useState<SplitHorizon>(defaultSplitId);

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

  // Option A Podium Pace map (Top 3 full-year % inside League 1)
  const l1PodiumBonusByName = useMemo(() => {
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

    const map = new Map<string, number>();
    const prizes = [5000, 3000, 2000];
    rankedByPct.slice(0, 3).forEach((item, idx) => {
      map.set(item.nameKey, prizes[idx]);
    });
    return map;
  }, [simulation, globalStats.currentWeek, runnerMap]);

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

  return (
    <div className="space-y-6">
      {/* ── DIVISION & SPLIT SWITCHER BAR ── */}
      <motion.section
        variants={dossierFadeUp}
        className="flex flex-col lg:flex-row lg:items-center justify-between gap-3"
      >
        <div className="inline-flex items-center p-1 rounded-xl bg-black/40 border border-white/[0.07] self-start w-full sm:w-auto">
          <button
            type="button"
            onClick={() => onDivisionChange("LEAGUE_1")}
            className={`flex-1 sm:flex-initial flex items-center justify-center gap-2.5 px-5 py-2.5 rounded-lg text-xs font-black uppercase tracking-[0.14em] transition-all cursor-pointer ${
              activeDivision === "LEAGUE_1"
                ? "bg-white text-neutral-950 shadow-lg"
                : "text-neutral-400 hover:text-white"
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                activeDivision === "LEAGUE_1" ? "bg-rose-600" : "bg-rose-400/60"
              }`}
            />
            <span>Premier League</span>
            <span
              className={`text-[10px] tabular-nums px-1.5 py-0.5 rounded ${
                activeDivision === "LEAGUE_1"
                  ? "bg-neutral-950/10 text-neutral-800"
                  : "bg-white/5 text-neutral-500"
              }`}
            >
              {String(l1Count).padStart(2, "0")}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onDivisionChange("SUB_LEAGUE")}
            className={`flex-1 sm:flex-initial flex items-center justify-center gap-2.5 px-5 py-2.5 rounded-lg text-xs font-black uppercase tracking-[0.14em] transition-all cursor-pointer ${
              activeDivision === "SUB_LEAGUE"
                ? "bg-white text-neutral-950 shadow-lg"
                : "text-neutral-400 hover:text-white"
            }`}
          >
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                activeDivision === "SUB_LEAGUE"
                  ? "bg-emerald-600"
                  : "bg-emerald-400/60"
              }`}
            />
            <span>Challengers</span>
            <span
              className={`text-[10px] tabular-nums px-1.5 py-0.5 rounded ${
                activeDivision === "SUB_LEAGUE"
                  ? "bg-neutral-950/10 text-neutral-800"
                  : "bg-white/5 text-neutral-500"
              }`}
            >
              {String(subCount).padStart(2, "0")}
            </span>
          </button>
        </div>

        <div className="flex items-center gap-1 overflow-x-auto p-1 rounded-xl bg-black/40 border border-white/[0.07]">
          {simulation.splits.map((s) => {
            const selected = horizon === s.split.id;
            const current = s.split.id === simulation.activeSplit.split.id;
            return (
              <button
                key={s.split.id}
                type="button"
                onClick={() => setHorizon(s.split.id)}
                className={`shrink-0 flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-[11px] font-black uppercase tracking-[0.12em] transition-all cursor-pointer ${
                  selected
                    ? "bg-white/[0.12] text-white border border-white/15"
                    : "text-neutral-500 hover:text-neutral-200 border border-transparent"
                }`}
              >
                <span>Split 0{s.split.id}</span>
                <span className="hidden sm:inline text-[10px] font-semibold text-neutral-400">
                  {s.split.months}
                </span>
                {current && (
                  <span
                    className="w-1.5 h-1.5 rounded-full bg-cyan-400 shadow-[0_0_6px_rgba(34,211,238,0.8)]"
                    title="Current Split"
                  />
                )}
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setHorizon("FULL_YEAR")}
            className={`shrink-0 px-3.5 py-2 rounded-lg text-[11px] font-black uppercase tracking-[0.12em] transition-all cursor-pointer ${
              horizon === "FULL_YEAR"
                ? "bg-white/[0.12] text-amber-200 border border-amber-400/25"
                : "text-neutral-500 hover:text-amber-200 border border-transparent"
            }`}
          >
            Full Year %
          </button>
        </div>
      </motion.section>

      {/* ── PREMIER LEAGUE STYLE CLEAN STANDINGS TABLE ── */}
      <motion.section variants={dossierFadeUp} className="space-y-3">
        <DossierSectionLabel
          rightSlot={
            <div className="flex items-center gap-4 text-[10px] font-black uppercase tracking-[0.18em]">
              <span className="text-neutral-500 hidden sm:inline">
                {horizon === "FULL_YEAR"
                  ? "Ranked by Annual Goal %"
                  : `1 km = 1 pt · +${WEEKLY_BONUS_POINTS} wk bonus`}
              </span>
              <Link
                href="/rules"
                className="text-cyan-400 hover:text-cyan-300 transition-colors"
              >
                Rules →
              </Link>
            </div>
          }
        >
          {activeDivision === "LEAGUE_1"
            ? "Premier League Standings"
            : "Challengers Standings"}
        </DossierSectionLabel>

        <div className="rounded-2xl bg-black/35 border border-white/[0.06] overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.45)]">
          {/* Native Mobile Card Standings (< md) — zero horizontal scrolling */}
          <div className="md:hidden divide-y divide-white/[0.06]">
            {divisionRows.length === 0 ? (
              <div className="py-12 px-4 text-center text-xs text-neutral-500">
                No runners seeded in this division yet.
              </div>
            ) : (
              divisionRows.map((row, idx) => {
                const full = runnerMap.get(row.name.trim().toLowerCase());
                const yearlyKm = full?.yearlyKm ?? row.yearlyKmToDate;
                const annualTarget = full?.annualTarget ?? row.annualTargetKm;
                const completion = full?.completion ?? row.annualCompletionPct;
                const avgWeek = full?.avgWeek ?? 0;
                const totalFine = full?.mafiaFine ?? 0;
                const weeklyKms = full?.weeklyKms ?? [];
                const tierStyle = getDossierTier(yearlyKm);
                const podiumBonus =
                  activeDivision === "LEAGUE_1"
                    ? l1PodiumBonusByName.get(row.name.trim().toLowerCase())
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
                const isPlayoffChal = horizon !== "FULL_YEAR" && row.zone === "PLAYOFF_CHALLENGER";

                const leftTickClass = isAutoDrop
                  ? "bg-rose-500"
                  : isAutoPromo
                  ? "bg-emerald-400"
                  : isPlayoffDef || isPlayoffChal
                  ? "bg-amber-400"
                  : row.position === 1 && activeDivision === "LEAGUE_1"
                  ? "bg-cyan-400"
                  : "bg-transparent";

                const hasL1CutlineAbove =
                  horizon !== "FULL_YEAR" &&
                  activeDivision === "LEAGUE_1" &&
                  idx === 4 &&
                  divisionRows.length >= 5;
                const hasSubCutlineAbove =
                  horizon !== "FULL_YEAR" &&
                  activeDivision === "SUB_LEAGUE" &&
                  idx === 2 &&
                  divisionRows.length > 2;

                const statusBadge = isAutoDrop
                  ? { label: "Relegation", cls: "bg-rose-950/80 text-rose-200 border-rose-700/40" }
                  : isAutoPromo
                  ? { label: "Auto ↑", cls: "bg-emerald-950/80 text-emerald-200 border-emerald-700/40" }
                  : isPlayoffDef || isPlayoffChal
                  ? { label: "Playoff", cls: "bg-amber-950/70 text-amber-200 border-amber-700/40" }
                  : row.badgeEnteringSplit === "RELEGATED"
                  ? { label: "↓ Rel", cls: "bg-rose-950/70 text-rose-300 border-rose-800/40" }
                  : row.badgeEnteringSplit === "PROMOTED"
                  ? { label: "↑ Pro", cls: "bg-emerald-950/70 text-emerald-300 border-emerald-800/40" }
                  : null;

                return (
                  <div
                    key={`mob-${row.name}`}
                    onClick={() => router.push(`/runners/${encodeURIComponent(row.name)}`)}
                    className={`relative p-4 active:bg-white/[0.04] transition-colors cursor-pointer ${
                      hasL1CutlineAbove
                        ? "border-t border-t-rose-500/50"
                        : hasSubCutlineAbove
                        ? "border-t border-t-emerald-500/50"
                        : ""
                    }`}
                  >
                    <span className={`absolute left-0 top-2 bottom-2 w-[3px] rounded-r ${leftTickClass}`} />

                    {/* Row 1: Rank + Name + Status + Split Points */}
                    <div className="flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="text-sm font-black tabular-nums text-neutral-400 w-5 shrink-0">
                          {String(row.position).padStart(2, "0")}
                        </span>
                        <span className={`w-2 h-2 rounded-full shrink-0 ${tierStyle.accentBar}`} />
                        <span className="text-base font-black text-white tracking-tight truncate">
                          {row.name}
                        </span>
                        {statusBadge && (
                          <span className={`px-2 py-0.5 rounded-full border text-[9px] font-bold shrink-0 ${statusBadge.cls}`}>
                            {statusBadge.label}
                          </span>
                        )}
                      </div>

                      <div className="text-right shrink-0">
                        <div className="text-base font-black tabular-nums text-white leading-none">
                          {row.splitPoints.toFixed(1)}
                          <span className="text-[10px] font-bold text-neutral-500 ml-1">PTS</span>
                        </div>
                      </div>
                    </div>

                    {/* Row 2: 4 compact metrics */}
                    <div className="mt-3 grid grid-cols-4 gap-2 text-xs">
                      <div className="rounded-lg bg-black/40 border border-white/[0.04] px-2.5 py-1.5">
                        <div className="text-[9px] font-bold uppercase text-neutral-500">This Wk</div>
                        <div className={`font-bold tabular-nums mt-0.5 ${isLiveSplit && row.currentWeekBonusEarned ? "text-emerald-300" : "text-white"}`}>
                          {fmtDec1(row.currentWeekKm)}
                        </div>
                      </div>
                      <div className="rounded-lg bg-black/40 border border-white/[0.04] px-2.5 py-1.5">
                        <div className="text-[9px] font-bold uppercase text-neutral-500">YTD</div>
                        <div className="font-bold tabular-nums text-white mt-0.5">
                          {fmtKm(yearlyKm)}
                        </div>
                      </div>
                      <div className="rounded-lg bg-black/40 border border-white/[0.04] px-2.5 py-1.5">
                        <div className="text-[9px] font-bold uppercase text-neutral-500">Goal</div>
                        <div className={`font-bold tabular-nums mt-0.5 ${tierStyle.accentText}`}>
                          {completion.toFixed(0)}%
                        </div>
                      </div>
                      <div className="rounded-lg bg-black/40 border border-white/[0.04] px-2.5 py-1.5">
                        <div className="text-[9px] font-bold uppercase text-neutral-500">Avg</div>
                        <div className="font-bold tabular-nums text-neutral-300 mt-0.5">
                          {avgWeek > 0 ? avgWeek.toFixed(1) : "—"}
                        </div>
                      </div>
                    </div>

                    {/* Row 3: Form Circles + Stakes */}
                    <div className="mt-3 flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <span className="text-[9px] font-bold uppercase tracking-wider text-neutral-500 mr-1">
                          Form
                        </span>
                        {!full?.hasWeeklyLogs ? (
                          <span className="text-[10px] text-neutral-600">Manual YTD ({fmtKm(annualTarget)} tgt)</span>
                        ) : (
                          last5.map((wk) => {
                            const hitBonus = wk.km > 0 && wk.km >= row.bonusThresholdKm;
                            const active = wk.km > 0;
                            const circleCls = hitBonus
                              ? "bg-emerald-500/90 text-neutral-950"
                              : active
                              ? "bg-white/15 text-white"
                              : "bg-rose-500/80 text-white";
                            return (
                              <span
                                key={wk.weekNum}
                                className={`w-6 h-6 rounded-full inline-flex items-center justify-center text-[10px] font-extrabold tabular-nums ${circleCls}`}
                              >
                                {active ? Math.round(wk.km) : "0"}
                              </span>
                            );
                          })
                        )}
                      </div>

                      <div className="text-xs font-bold tabular-nums shrink-0">
                        {podiumBonus ? (
                          <span className="text-amber-200">+₹{(podiumBonus / 1000).toFixed(0)}k</span>
                        ) : full && full.netWalletInr > 0 ? (
                          <span className="text-emerald-300">+₹{full.netWalletInr.toLocaleString("en-IN")}</span>
                        ) : full && full.netWalletInr < 0 ? (
                          <span className="text-rose-300">−₹{Math.abs(full.netWalletInr).toLocaleString("en-IN")}</span>
                        ) : (
                          <span className="text-neutral-600">—</span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          <div className="hidden md:block overflow-x-auto custom-scrollbar">
            <table className="w-full min-w-[920px] border-collapse text-left">
              <thead>
                <tr className="border-b border-white/[0.08] bg-white/[0.02] text-[11px] font-semibold text-neutral-400">
                  <th className="py-3.5 pl-5 pr-2 w-12 text-left whitespace-nowrap">
                    Pos
                  </th>
                  <th className="py-3.5 px-3 w-full whitespace-nowrap">
                    Runner
                  </th>
                  <th
                    className="py-3.5 px-3 text-right whitespace-nowrap"
                    title="Active Weeks Logged"
                  >
                    Wks
                  </th>
                  <th
                    className="py-3.5 px-3 text-right whitespace-nowrap"
                    title="Current Week Mileage"
                  >
                    This Wk
                  </th>
                  <th
                    className="py-3.5 px-3 text-right whitespace-nowrap"
                    title="Weeks Weekly Target Hit (+10 pts each)"
                  >
                    Hits
                  </th>
                  <th
                    className="py-3.5 px-3 text-right whitespace-nowrap"
                    title="Weekly Average KM"
                  >
                    Avg
                  </th>
                  <th
                    className="py-3.5 px-3 text-right whitespace-nowrap"
                    title="Best Single Week KM"
                  >
                    Best
                  </th>
                  <th
                    className="py-3.5 px-3 text-right whitespace-nowrap"
                    title="Year-to-Date / Annual Target KM"
                  >
                    YTD
                  </th>
                  <th
                    className="py-3.5 px-3 text-right whitespace-nowrap"
                    title="Annual Target Completion %"
                  >
                    Goal
                  </th>
                  <th
                    className="py-3.5 px-3 text-right whitespace-nowrap font-bold text-white"
                    title="Split Points (KM + Weekly Bonuses)"
                  >
                    Pts
                  </th>
                  <th className="py-3.5 px-4 text-center whitespace-nowrap">
                    Form
                  </th>
                  <th className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                    Stakes
                  </th>
                </tr>
              </thead>

              <tbody>
                {divisionRows.length === 0 ? (
                  <tr>
                    <td
                      colSpan={12}
                      className="py-14 text-center text-xs text-neutral-500"
                    >
                      No runners seeded in this division yet.
                    </td>
                  </tr>
                ) : (
                  divisionRows.map((row, idx) => {
                    const full = runnerMap.get(row.name.trim().toLowerCase());
                    const yearlyKm = full?.yearlyKm ?? row.yearlyKmToDate;
                    const annualTarget = full?.annualTarget ?? row.annualTargetKm;
                    const completion = full?.completion ?? row.annualCompletionPct;
                    const activeWeeks = full?.activeWeeksCount ?? 0;
                    const avgWeek = full?.avgWeek ?? 0;
                    const bestWeek = full?.bestWeek ?? 0;
                    const totalFine = full?.mafiaFine ?? 0;
                    const weeklyKms = full?.weeklyKms ?? [];

                    const tierStyle = getDossierTier(yearlyKm);
                    const nameKey = row.name.trim().toLowerCase();
                    const podiumBonus =
                      activeDivision === "LEAGUE_1"
                        ? l1PodiumBonusByName.get(nameKey)
                        : undefined;

                    // Last 5 weeks up to formEndWeek
                    const startWk = Math.max(1, formEndWeek - 4);
                    const last5: Array<{ weekNum: number; km: number }> = [];
                    for (let w = startWk; w <= formEndWeek; w++) {
                      last5.push({
                        weekNum: w,
                        km: full?.hasWeeklyLogs ? weeklyKms[w - 1] ?? 0 : 0,
                      });
                    }

                    const isAutoDrop =
                      horizon !== "FULL_YEAR" && row.zone === "AUTO_RELEGATE";
                    const isPlayoffDef =
                      horizon !== "FULL_YEAR" && row.zone === "PLAYOFF_DEFENDER";
                    const isAutoPromo =
                      horizon !== "FULL_YEAR" && row.zone === "AUTO_PROMOTE";
                    const isPlayoffChal =
                      horizon !== "FULL_YEAR" && row.zone === "PLAYOFF_CHALLENGER";

                    // Clean 2px left-edge zone tick (just like Premier League table!)
                    const leftTickClass = isAutoDrop
                      ? "bg-rose-500"
                      : isAutoPromo
                      ? "bg-emerald-400"
                      : isPlayoffDef || isPlayoffChal
                      ? "bg-amber-400"
                      : row.position === 1 && activeDivision === "LEAGUE_1"
                      ? "bg-cyan-400"
                      : "bg-transparent";

                    // Subtle 1px horizontal cutline (no loud banner!)
                    const hasL1CutlineAbove =
                      horizon !== "FULL_YEAR" &&
                      activeDivision === "LEAGUE_1" &&
                      idx === 4 &&
                      divisionRows.length >= 5;

                    const hasSubCutlineAbove =
                      horizon !== "FULL_YEAR" &&
                      activeDivision === "SUB_LEAGUE" &&
                      idx === 2 &&
                      divisionRows.length > 2;

                    const cutlineClass = hasL1CutlineAbove
                      ? "border-t border-t-rose-500/45"
                      : hasSubCutlineAbove
                      ? "border-t border-t-emerald-500/45"
                      : "border-t border-t-white/[0.05]";

                    // Single crisp inline status tag if applicable
                    const statusBadge = isAutoDrop
                      ? {
                          label: "Relegation",
                          cls: "bg-rose-950/80 text-rose-200 border-rose-700/40",
                        }
                      : isAutoPromo
                      ? {
                          label: "Auto ↑",
                          cls: "bg-emerald-950/80 text-emerald-200 border-emerald-700/40",
                        }
                      : isPlayoffDef || isPlayoffChal
                      ? {
                          label: "Playoff",
                          cls: "bg-amber-950/70 text-amber-200 border-amber-700/40",
                        }
                      : row.badgeEnteringSplit === "RELEGATED"
                      ? {
                          label: "↓ Rel",
                          cls: "bg-rose-950/70 text-rose-300 border-rose-800/40",
                        }
                      : row.badgeEnteringSplit === "PROMOTED"
                      ? {
                          label: "↑ Pro",
                          cls: "bg-emerald-950/70 text-emerald-300 border-emerald-800/40",
                        }
                      : null;

                    return (
                      <tr
                        key={row.name}
                        onClick={() =>
                          router.push(`/runners/${encodeURIComponent(row.name)}`)
                        }
                        className={`group transition-colors hover:bg-white/[0.04] cursor-pointer ${
                          idx > 0 ? cutlineClass : ""
                        }`}
                      >
                        {/* POS */}
                        <td className="py-3.5 pl-5 pr-2 relative whitespace-nowrap tabular-nums">
                          <span
                            className={`absolute left-0 top-1 bottom-1 w-[3px] rounded-r ${leftTickClass}`}
                          />
                          <span className="text-sm font-bold text-neutral-300 group-hover:text-white">
                            {row.position}
                          </span>
                        </td>

                        {/* RUNNER (Clean single-line PL-style cell) */}
                        <td className="py-3.5 px-3 whitespace-nowrap">
                          <div className="flex items-center gap-2.5">
                            <span
                              className={`w-2 h-2 rounded-full shrink-0 ${tierStyle.accentBar}`}
                              title={tierStyle.name}
                            />
                            <span className="text-sm font-bold text-white tracking-tight group-hover:text-cyan-200 transition-colors">
                              {row.name}
                            </span>
                            <span
                              className={`text-[10px] font-semibold uppercase tracking-wider ${tierStyle.accentText} opacity-75 hidden sm:inline`}
                            >
                              {tierStyle.name}
                            </span>
                            {statusBadge && (
                              <span
                                className={`px-2 py-0.5 rounded-full border text-[10px] font-bold tracking-wide ${statusBadge.cls}`}
                              >
                                {statusBadge.label}
                              </span>
                            )}
                          </div>
                        </td>

                        {/* WKS */}
                        <td className="py-3.5 px-3 text-right whitespace-nowrap tabular-nums text-sm text-neutral-300">
                          {full?.hasWeeklyLogs ? activeWeeks : "—"}
                        </td>

                        {/* THIS WK */}
                        <td className="py-3.5 px-3 text-right whitespace-nowrap tabular-nums text-sm">
                          <span
                            className={
                              isLiveSplit && row.currentWeekBonusEarned
                                ? "font-bold text-emerald-300"
                                : "text-neutral-200"
                            }
                          >
                            {fmtDec1(row.currentWeekKm)}
                          </span>
                        </td>

                        {/* BONUS HITS */}
                        <td className="py-3.5 px-3 text-right whitespace-nowrap tabular-nums text-sm text-neutral-300">
                          {row.bonusWeeksHit}
                        </td>

                        {/* AVG */}
                        <td className="py-3.5 px-3 text-right whitespace-nowrap tabular-nums text-sm text-neutral-300">
                          {avgWeek > 0 ? avgWeek.toFixed(1) : "—"}
                        </td>

                        {/* BEST */}
                        <td className="py-3.5 px-3 text-right whitespace-nowrap tabular-nums text-sm text-neutral-300">
                          {bestWeek > 0 ? bestWeek.toFixed(1) : "—"}
                        </td>

                        {/* YTD / TARGET */}
                        <td className="py-3.5 px-3 text-right whitespace-nowrap tabular-nums text-sm">
                          <span className="font-semibold text-white">
                            {fmtKm(yearlyKm)}
                          </span>
                          <span className="text-neutral-500 text-xs">
                            /{annualTarget > 0 ? fmtKm(annualTarget) : "—"}
                          </span>
                        </td>

                        {/* GOAL % */}
                        <td
                          className={`py-3.5 px-3 text-right whitespace-nowrap tabular-nums text-sm font-bold ${tierStyle.accentText}`}
                        >
                          {completion.toFixed(1)}%
                        </td>

                        {/* PTS (Bold PL Anchor Column) */}
                        <td className="py-3.5 px-3 text-right whitespace-nowrap tabular-nums text-[15px] font-black text-white">
                          {row.splitPoints.toFixed(1)}
                        </td>

                        {/* FORM (5 Crisp PL-style Circles) */}
                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                          {!full?.hasWeeklyLogs ? (
                            <span className="text-xs text-neutral-600">—</span>
                          ) : (
                            <div className="inline-flex items-center justify-center gap-1.5">
                              {last5.map((wk) => {
                                const hitBonus =
                                  wk.km > 0 && wk.km >= row.bonusThresholdKm;
                                const active = wk.km > 0;
                                const circleCls = hitBonus
                                  ? "bg-emerald-500/90 text-neutral-950"
                                  : active
                                  ? "bg-white/15 text-white"
                                  : "bg-rose-500/80 text-white";

                                return (
                                  <span
                                    key={wk.weekNum}
                                    title={`W${wk.weekNum}: ${wk.km.toFixed(1)} km${
                                      hitBonus
                                        ? ` (+${WEEKLY_BONUS_POINTS} bonus hit)`
                                        : active
                                        ? ""
                                        : " (0 km week)"
                                    }`}
                                    className={`w-6 h-6 rounded-full inline-flex items-center justify-center text-[10px] font-extrabold tabular-nums ${circleCls}`}
                                  >
                                    {active ? Math.round(wk.km) : "0"}
                                  </span>
                                );
                              })}
                            </div>
                          )}
                        </td>

                        {/* STAKES (Podium + Net Wallet Bounties - Fines) */}
                        <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap tabular-nums text-xs font-bold">
                          {podiumBonus ? (
                            <span
                              className="text-amber-200"
                              title={`Podium pace +₹${podiumBonus.toLocaleString("en-IN")} · Net wallet ${
                                (full?.netWalletInr ?? 0) >= 0 ? "+" : "−"
                              }₹${Math.abs(full?.netWalletInr ?? 0).toLocaleString("en-IN")}`}
                            >
                              +₹{(podiumBonus / 1000).toFixed(0)}k
                            </span>
                          ) : full && full.netWalletInr > 0 ? (
                            <span
                              className="text-emerald-300"
                              title={`Earned ₹${full.bountyEarnedInr} · Fines ₹${totalFine}`}
                            >
                              +₹{full.netWalletInr.toLocaleString("en-IN")}
                            </span>
                          ) : full && full.netWalletInr < 0 ? (
                            <span
                              className="text-rose-300"
                              title={`Earned ₹${full.bountyEarnedInr} · Fines ₹${totalFine}`}
                            >
                              −₹{Math.abs(full.netWalletInr).toLocaleString("en-IN")}
                            </span>
                          ) : (
                            <span className="text-neutral-600">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <DossierDivider />

          {/* Clean Compact Legend */}
          <div className="px-5 py-3 flex flex-wrap items-center justify-between gap-3 text-[11px] text-neutral-400">
            <div className="flex flex-wrap items-center gap-4">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block" />
                <span>Target Hit (+{WEEKLY_BONUS_POINTS} pts)</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-white/20 inline-block" />
                <span>Active Week</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-rose-500 inline-block" />
                <span>0 km (2× B2B = ₹{ZERO_WEEK_FINE})</span>
              </span>
            </div>

            <div className="flex items-center gap-4 text-neutral-500">
              <span>
                {activeDivision === "LEAGUE_1"
                  ? "Top 4 Safe · #5 Playoff · #6 Relegation"
                  : "#1 Auto Promote · #2 Playoff"}
              </span>
            </div>
          </div>
        </div>
      </motion.section>

      {/* ── DIVISION INTELLIGENCE & TIMELINE BELOW TABLE ── */}
      <motion.section variants={dossierFadeUp} className="space-y-3 pt-1">
        <DossierSectionLabel
          rightSlot={
            <span className="text-[10px] font-black uppercase tracking-[0.2em] text-neutral-500">
              Week {globalStats.currentWeek} of 52
            </span>
          }
        >
          Division Intelligence
        </DossierSectionLabel>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <DossierStatTile
              label={
              activeDivision === "LEAGUE_1"
                ? "Premier League Leader"
                : "Challengers Leader"
            }
            value={leaderRow ? leaderRow.name.toUpperCase() : "—"}
            accentText={
              activeDivision === "LEAGUE_1" ? "text-rose-200" : "text-emerald-200"
            }
            sub={
              leaderRow
                ? horizon === "FULL_YEAR"
                  ? `${leaderRow.annualCompletionPct.toFixed(1)}% of annual target`
                  : runnerUpRow
                  ? `${leaderRow.splitPoints.toFixed(1)} pts (+${Math.max(
                      0,
                      leaderRow.splitPoints - runnerUpRow.splitPoints
                    ).toFixed(1)} lead)`
                  : `${leaderRow.splitPoints.toFixed(1)} split pts`
                : "Awaiting first run"
            }
            barValue={leaderRow ? leaderRow.annualCompletionPct : 0}
            barMax={100}
            barColor={
              activeDivision === "LEAGUE_1" ? "bg-rose-500" : "bg-emerald-500"
            }
          />

          <DossierStatTile
            label={`Wk ${selectedSplitEval.split.playoffWeek} Survival Playoff`}
            value={
              playoff
                ? `${playoff.defenderName} vs ${playoff.challengerName}`
                : "TBD"
            }
            accentText="text-amber-200"
            sub={
              playoff
                ? playoff.status === "COMPLETED"
                  ? playoff.challengerPromoted
                    ? `${playoff.challengerName} won (${fmtDec1(
                        playoff.challengerKm
                      )} vs ${fmtDec1(playoff.defenderKm)} km)`
                    : `${playoff.defenderName} held seat (${fmtDec1(
                        playoff.defenderKm
                      )} km)`
                  : `#5 Premier League vs #2 Challengers · 7-day shootout`
                : "1-week sudden-death km shootout"
            }
          />

          <DossierStatTile
            label="Automatic Swap Line"
            value={
              autoPromoted || autoRelegated
                ? `↑ ${autoPromoted?.name ?? "—"} · ↓ ${autoRelegated?.name ?? "—"}`
                : "—"
            }
            sub={`Relegation carries ₹${RELEGATION_FINE} fine + Shame badge`}
          />

          <DossierStatTile
            label="Club Volume & Pot"
            value={`${Math.round(globalStats.totalKm).toLocaleString("en-IN")} km`}
            accentText="text-cyan-300"
            sub={`Pot ₹${globalStats.totalPot.toLocaleString(
              "en-IN"
            )} · Tap for ledger →`}
            onClick={onOpenPotModal}
          />
        </div>
      </motion.section>

      {/* ── SPLIT TIMELINE SHIMMER BAR ── */}
      <motion.section
        variants={dossierFadeUp}
        className="rounded-xl bg-black/30 border border-white/5 p-4 sm:p-5 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <DossierSectionLabel>
            {horizon === "FULL_YEAR"
              ? "Season 2027 Macro Timeline"
              : `${selectedSplitEval.split.label} (${selectedSplitEval.split.months})`}
          </DossierSectionLabel>
          <span className="text-[10px] font-black uppercase tracking-[0.2em] text-cyan-200">
            {horizon === "FULL_YEAR" ? (
              <>
                Final Deadline Day ·{" "}
                <span className="underline decoration-cyan-400 decoration-2 underline-offset-4">
                  December 31, 2027
                </span>
              </>
            ) : isCompletedSplit ? (
              <>
                Settled ·{" "}
                <span className="underline decoration-cyan-400 decoration-2 underline-offset-4">
                  {selectedSplitEval.split.auditDateLabel}
                </span>
              </>
            ) : (
              <>
                Deadline Day · Relegation ·{" "}
                <span className="underline decoration-cyan-400 decoration-2 underline-offset-4">
                  {selectedSplitEval.split.auditDateLabel}
                </span>
              </>
            )}
          </span>
        </div>

        <div className="relative h-7 bg-black/50 rounded-full border border-white/5 overflow-hidden">
          <motion.div
            className={`absolute inset-y-0 left-0 ${
              activeDivision === "LEAGUE_1" ? "bg-rose-800/80" : "bg-emerald-700/80"
            }`}
            initial={{ width: 0 }}
            animate={{ width: `${splitProgressPct}%` }}
            transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
          >
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/10 to-white/20" />
            <motion.div
              className="absolute inset-y-0 w-16 bg-gradient-to-r from-transparent via-white/20 to-transparent"
              animate={{ x: ["-100%", "900%"] }}
              transition={{ duration: 4.2, repeat: Infinity, repeatDelay: 5 }}
            />
          </motion.div>

          {horizon !== "FULL_YEAR" && (
            <div
              className="absolute top-1 bottom-1 w-px bg-amber-300/40"
              style={{ left: "93%" }}
              title={`Week ${selectedSplitEval.split.playoffWeek} Playoff Shootout`}
            />
          )}

          <div className="absolute inset-0 flex items-center justify-between px-3.5 pointer-events-none text-[9.5px] font-black uppercase tracking-[0.2em]">
            <span className="text-white/60">
              {horizon === "FULL_YEAR"
                ? "Wk 01"
                : `Wk ${String(selectedSplitEval.split.regularStartWeek).padStart(2, "0")}`}
            </span>
            <span className="text-white/85">
              {activeDivision === "LEAGUE_1"
                ? `1 km = 1 pt · +${WEEKLY_BONUS_POINTS} bonus (${LEAGUE_1_BONUS_FLOOR_KM} km/wk floor)`
                : `1 km = 1 pt · +${WEEKLY_BONUS_POINTS} weekly target bonus`}
            </span>
            <span className="text-amber-200/80 hidden sm:inline">
              {horizon === "FULL_YEAR"
                ? "Wk 52"
                : `Playoff Wk ${selectedSplitEval.split.playoffWeek}`}
            </span>
          </div>
        </div>
      </motion.section>
    </div>
  );
}
