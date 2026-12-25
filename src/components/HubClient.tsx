"use client";

import React, { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { wrappedFontVariables } from "@/components/season2026/wrappedFonts";
import SyndicateNav from "@/components/SyndicateNav";
import LeaderboardBackdrop from "@/components/LeaderboardBackdrop";
import { RollingNumber } from "@/components/KineticPrimitives";
import SleekDropdown, { type SleekDropdownOption } from "@/components/SleekDropdown";
import { springs } from "@/lib/motion-tokens";
import PotBreakdownModal from "@/components/PotBreakdownModal";
import SpeedBoardModal, { type SpeedDistanceTab } from "@/components/SpeedBoardModal";
import NowPlaying from "@/components/NowPlaying";
import WelcomeTourModal from "@/components/WelcomeTourModal";
import ShareStandingsModal from "@/components/ShareStandingsModal";
import LeagueTelemetryDashboard, {
  type SplitHorizon,
  type WeekFilter,
} from "@/components/LeagueTelemetryDashboard";
import type { EnrichedRunner, LeaderboardGlobalStats } from "@/app/leaderboard/page";
import type { LeagueTier, SeasonSimulationResult } from "@/lib/league2027";

interface HubClientProps {
  runners: EnrichedRunner[];
  simulation: SeasonSimulationResult;
  globalStats: LeaderboardGlobalStats;
}

const PREMIER_HEX = "#f5d77a";
const CHALLENGER_HEX = "#2dd4bf";
const SPEED_HEX = "#a5f3fc";

export default function HubClient({
  runners,
  simulation,
  globalStats,
}: HubClientProps) {
  const [activeDivision, setActiveDivision] = useState<LeagueTier>("LEAGUE_1");
  const [horizon, setHorizon] = useState<SplitHorizon>(simulation.activeSplit.split.id);
  const [selectedWeek, setSelectedWeek] = useState<WeekFilter>("ALL");
  const [showPotModal, setShowPotModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [speedModalTab, setSpeedModalTab] = useState<SpeedDistanceTab | null>(null);
  const [tourForceOpen, setTourForceOpen] = useState(false);
  const [showStickyBar, setShowStickyBar] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const div = params.get("division")?.toLowerCase();
    if (div === "challengers" || div === "sub_league") {
      setActiveDivision("SUB_LEAGUE");
    }
    if (params.get("tour") === "1") {
      setTourForceOpen(true);
    }
  }, []);

  useEffect(() => {
    const onScroll = () => {
      setShowStickyBar(window.scrollY > 210);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const handleDivisionChange = (tier: LeagueTier) => {
    setActiveDivision(tier);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set(
        "division",
        tier === "SUB_LEAGUE" ? "challengers" : "premier"
      );
      window.history.replaceState({}, "", url.toString());
    }
  };

  const runnerMap = useMemo(() => {
    const m = new Map<string, EnrichedRunner>();
    for (const r of runners) {
      m.set(r.name.trim().toLowerCase(), r);
    }
    return m;
  }, [runners]);

  const selectedSplitEval =
    horizon === "FULL_YEAR"
      ? simulation.activeSplit
      : simulation.splits[horizon - 1] ?? simulation.activeSplit;

  const weekRange = useMemo(() => {
    if (horizon === "FULL_YEAR") {
      return { start: 1, end: Math.max(1, globalStats.currentWeek) };
    }
    const start = selectedSplitEval.split.regularStartWeek;
    const end = Math.max(
      start,
      Math.min(globalStats.currentWeek, selectedSplitEval.split.playoffWeek)
    );
    return { start, end };
  }, [horizon, selectedSplitEval, globalStats.currentWeek]);

  const handleHorizonChange = (next: SplitHorizon) => {
    setHorizon(next);
    setSelectedWeek("ALL");
  };

  const isFilterModified =
    horizon !== simulation.activeSplit.split.id || selectedWeek !== "ALL";

  const handleResetFilters = () => {
    setHorizon(simulation.activeSplit.split.id);
    setSelectedWeek("ALL");
  };

  const splitFullLabel = (id: 1 | 2 | 3) =>
    id === 1
      ? "Split 1 · Jan to Apr"
      : id === 2
      ? "Split 2 · May to Aug"
      : "Split 3 · Sep to Dec";

  const weekOptions = useMemo<SleekDropdownOption<WeekFilter>[]>(() => {
    const opts: SleekDropdownOption<WeekFilter>[] = [
      {
        value: "ALL",
        label: horizon === "FULL_YEAR" ? "All Weeks" : "All Split Weeks",
        sublabel: `W${weekRange.start}–W${weekRange.end}`,
      },
    ];
    for (let wk = weekRange.end; wk >= weekRange.start; wk--) {
      const isCurrent = wk === globalStats.currentWeek;
      const isPlayoff =
        horizon !== "FULL_YEAR" && wk === selectedSplitEval.split.playoffWeek;
      const dotColor = activeDivision === "LEAGUE_1" ? PREMIER_HEX : CHALLENGER_HEX;
      opts.push({
        value: wk,
        label: `Week ${String(wk).padStart(2, "0")}`,
        badge: isPlayoff ? "Playoff" : isCurrent ? "Latest" : undefined,
        dotColor: isCurrent ? dotColor : undefined,
      });
    }
    return opts;
  }, [horizon, weekRange, globalStats.currentWeek, selectedSplitEval, activeDivision]);

  const shareRows = useMemo(() => {
    const base =
      activeDivision === "LEAGUE_1"
        ? selectedSplitEval.league1
        : selectedSplitEval.subLeague;
    if (horizon !== "FULL_YEAR") return base;

    const split3OrActive =
      globalStats.currentWeek >= 35 ? simulation.splits[2] : simulation.activeSplit;
    const list =
      activeDivision === "LEAGUE_1"
        ? split3OrActive.league1
        : split3OrActive.subLeague;

    return [...list]
      .map((row) => {
        const full = runnerMap.get(row.name.trim().toLowerCase());
        return {
          ...row,
          yearlyKmToDate: full?.yearlyKm ?? row.yearlyKmToDate,
          annualCompletionPct: full?.completion ?? row.annualCompletionPct,
        };
      })
      .sort((a, b) =>
        b.annualCompletionPct !== a.annualCompletionPct
          ? b.annualCompletionPct - a.annualCompletionPct
          : b.yearlyKmToDate - a.yearlyKmToDate
      )
      .map((row, idx) => ({ ...row, position: idx + 1 }));
  }, [activeDivision, horizon, selectedSplitEval, simulation, globalStats.currentWeek, runnerMap]);

  const reduceMotion = useReducedMotion();
  const isPremier = activeDivision === "LEAGUE_1";
  const accentHex = isPremier ? PREMIER_HEX : CHALLENGER_HEX;
  const accentRgb = isPremier ? "245, 215, 122" : "45, 212, 191";
  const activeDeadline = selectedSplitEval.split.auditDateLabel.replace(", 2027", "");
  const horizonLabel =
    horizon === "FULL_YEAR"
      ? "Full Year Target %"
      : `Split 0${selectedSplitEval.split.id} (${selectedSplitEval.split.months})`;

  const l1Count = selectedSplitEval.league1.length;
  const subCount = selectedSplitEval.subLeague.length;

  const weeksLeft = Math.max(
    0,
    selectedSplitEval.split.playoffWeek - globalStats.currentWeek + 1
  );

  // All-club speed benchmarks (identical across Premier & Challengers)
  const top5k = globalStats.speedRecords?.fastest5k?.[0] ?? null;
  const second5k = globalStats.speedRecords?.fastest5k?.[1] ?? null;
  const count5k = globalStats.speedRecords?.fastest5k?.length ?? 0;

  const top10k = globalStats.speedRecords?.fastest10k?.[0] ?? null;
  const second10k = globalStats.speedRecords?.fastest10k?.[1] ?? null;
  const count10k = globalStats.speedRecords?.fastest10k?.length ?? 0;

  // Non-duplicate Card #2: Division Cutline (Safety vs Playoff in Premier, Playoff vs Pack in Challengers, or Pot Finishers in Full Year)
  const cutlineInfo = useMemo(() => {
    if (horizon === "FULL_YEAR") {
      const expectedPct = Math.min(100, (globalStats.currentWeek / 52) * 100);
      const onPaceCount = runners.filter((r) => r.completion >= expectedPct).length;
      const ratio =
        runners.length > 0 ? Math.min(100, Math.round((onPaceCount / runners.length) * 100)) : 0;
      return {
        eyebrow: "Base Pot Pace",
        badge: `Wk ${globalStats.currentWeek}`,
        badgeColor: accentHex,
        heroValue: onPaceCount,
        heroSuffix: `/ ${runners.length}`,
        barPct: ratio,
        barColor: accentHex,
        leftMeta: `≥ ${expectedPct.toFixed(0)}% target pace`,
        rightMeta: "100% splits pot",
      };
    }

    if (isPremier) {
      const safeRow = selectedSplitEval.league1[3]; // #4
      const playoffRow = selectedSplitEval.league1[4]; // #5
      const relRow = selectedSplitEval.league1[5]; // #6
      if (safeRow && playoffRow) {
        const margin = Math.max(0, Math.round(safeRow.splitPoints - playoffRow.splitPoints));
        const safePct = Math.min(100, Math.max(18, Math.round((margin / Math.max(1, safeRow.splitPoints)) * 260)));
        return {
          eyebrow: "Safety Cutline",
          badge: "#4 vs #5",
          badgeColor: "#fbbf24",
          heroValue: margin,
          heroSuffix: "pts",
          barPct: safePct,
          barColor: margin <= 15 ? "#fb7185" : "#fbbf24",
          leftMeta: `${safeRow.name} over ${playoffRow.name}`,
          rightMeta: relRow ? `#6 ${relRow.name} ↓` : "Playoff line",
        };
      }
    } else {
      const playoffChallenger = selectedSplitEval.subLeague[1]; // #2
      const packChaser = selectedSplitEval.subLeague[2]; // #3
      const autoPromo = selectedSplitEval.subLeague[0]; // #1
      if (playoffChallenger && packChaser) {
        const margin = Math.max(
          0,
          Math.round(playoffChallenger.splitPoints - packChaser.splitPoints)
        );
        const barPct = Math.min(
          100,
          Math.max(18, Math.round((margin / Math.max(1, playoffChallenger.splitPoints)) * 260))
        );
        return {
          eyebrow: "Playoff Cutline",
          badge: "#2 vs #3",
          badgeColor: CHALLENGER_HEX,
          heroValue: margin,
          heroSuffix: "pts",
          barPct,
          barColor: CHALLENGER_HEX,
          leftMeta: `${playoffChallenger.name} over ${packChaser.name}`,
          rightMeta: autoPromo ? `#1 ${autoPromo.name} ↑` : "Top 2 advance",
        };
      }
    }

    // Fallback when division has fewer than 3-5 seeded runners
    const splitSpan = Math.max(
      1,
      selectedSplitEval.split.playoffWeek - selectedSplitEval.split.regularStartWeek + 1
    );
    const elapsed = Math.max(
      0,
      Math.min(splitSpan, globalStats.currentWeek - selectedSplitEval.split.regularStartWeek + 1)
    );
    return {
      eyebrow: "Split Window",
      badge: weeksLeft > 0 ? "Active" : "Settled",
      badgeColor: accentHex,
      heroValue: weeksLeft,
      heroSuffix: weeksLeft === 1 ? "wk left" : "wks left",
      barPct: Math.round((elapsed / splitSpan) * 100),
      barColor: accentHex,
      leftMeta: `${elapsed} of ${splitSpan} wks logged`,
      rightMeta: activeDeadline,
    };
  }, [
    horizon,
    isPremier,
    selectedSplitEval,
    globalStats.currentWeek,
    runners,
    accentHex,
    weeksLeft,
    activeDeadline,
  ]);

  return (
    <main
      className={`${wrappedFontVariables} mm-wrapped-root relative min-h-screen overflow-x-clip bg-[#07080a] text-[#f7f8f8] selection:bg-white/15`}
    >
      <LeaderboardBackdrop activeDivision={activeDivision} />

      {/* ── STICKY COMPACT BAR ON SCROLL ── */}
      <div
        className={`fixed inset-x-0 top-0 z-50 border-b border-white/[0.08] bg-[#080a0d]/86 shadow-[0_12px_36px_rgba(0,0,0,0.65),inset_0_-1px_0_rgba(255,255,255,0.04)] backdrop-blur-2xl transition-[transform,opacity] duration-200 ${
          showStickyBar
            ? "translate-y-0 opacity-100"
            : "pointer-events-none -translate-y-full opacity-0"
        }`}
      >
        <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-2 px-4 py-2.5 sm:px-8">
          <div className="mm-obsidian-rail inline-flex rounded-xl border border-white/[0.08] p-0.5">
            <button
              type="button"
              onClick={() => handleDivisionChange("LEAGUE_1")}
              className={`relative inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-[10px] px-3 py-1 text-xs font-medium transition-[color,transform] duration-150 active:scale-[0.96] ${
                isPremier ? "text-white" : "text-[#8a8f98] hover:text-white"
              }`}
            >
              {isPremier && (
                <motion.span
                  layoutId="mm-sticky-division-pill"
                  transition={reduceMotion ? { duration: 0 } : springs.pill}
                  className="mm-machined-pill pointer-events-none absolute inset-0 rounded-[10px]"
                />
              )}
              <span
                className="relative z-10 h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: PREMIER_HEX }}
              />
              <span className="relative z-10">Premier</span>
            </button>
            <button
              type="button"
              onClick={() => handleDivisionChange("SUB_LEAGUE")}
              className={`relative inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-[10px] px-3 py-1 text-xs font-medium transition-[color,transform] duration-150 active:scale-[0.96] ${
                !isPremier ? "text-white" : "text-[#8a8f98] hover:text-white"
              }`}
            >
              {!isPremier && (
                <motion.span
                  layoutId="mm-sticky-division-pill"
                  transition={reduceMotion ? { duration: 0 } : springs.pill}
                  className="mm-machined-pill pointer-events-none absolute inset-0 rounded-[10px]"
                />
              )}
              <span
                className="relative z-10 h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: CHALLENGER_HEX }}
              />
              <span className="relative z-10">Challengers</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowShareModal(true)}
              aria-label="Share standings card"
              className="mm-machined-btn inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-xl border border-white/[0.1] px-3 py-1.5 text-xs font-medium text-[#d0d6e0] transition-[background-color,border-color,color,transform] duration-150 hover:border-white/20 hover:text-white active:scale-[0.96]"
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 16 16"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M8 2.5V10.5M8 2.5L4.75 5.75M8 2.5L11.25 5.75M3 10.5V12.25C3 12.9404 3.55964 13.5 4.25 13.5H11.75C12.4404 13.5 13 12.9404 13 12.25V10.5"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span className="hidden sm:inline">Share</span>
            </button>

            <SyndicateNav
              activeDivision={activeDivision}
              onDivisionSelect={handleDivisionChange}
              onOpenHowItWorks={() => setTourForceOpen(true)}
              initialDataSource={globalStats.dataSource}
              compact
            />
          </div>
        </div>
      </div>

      {/* ── MAIN PAGE CONTAINER ── */}
      <div className="relative z-10 mx-auto max-w-[1280px] px-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-4 sm:px-8 sm:pb-24 sm:pt-6">
        {/* ── CONCEPT A · ROW 1: PRECISION TOP UTILITY BAR ── */}
        <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] pb-3.5">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <span className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.2em] text-white sm:text-[13px]">
              <span
                aria-hidden="true"
                className="h-2 w-2 shrink-0 rounded-full transition-[background-color,box-shadow] duration-500"
                style={{
                  backgroundColor: accentHex,
                  boxShadow: `0 0 10px ${accentHex}99`,
                }}
              />
              <span>Mileage Mafia</span>
            </span>

            <span aria-hidden="true" className="h-3.5 w-px bg-white/15" />

            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.03] px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.12em] tabular-nums text-white/65">
              <span>S03</span>
              <span className="text-white/25">·</span>
              <span>Wk {String(globalStats.currentWeek).padStart(2, "0")}</span>
            </span>
          </div>

          {/* Locked Equal-Height Action Pair (Share Card + Hamburger Menu) */}
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setShowShareModal(true)}
              aria-label="Share standings card"
              className="mm-machined-btn inline-flex min-h-[42px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/[0.1] px-3.5 py-2 text-xs font-medium text-[#f7f8f8] transition-[background-color,border-color,color,transform] duration-150 hover:border-white/20 hover:text-white active:scale-[0.96] sm:min-h-[40px]"
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 16 16"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M8 2.5V10.5M8 2.5L4.75 5.75M8 2.5L11.25 5.75M3 10.5V12.25C3 12.9404 3.55964 13.5 4.25 13.5H11.75C12.4404 13.5 13 12.9404 13 12.25V10.5"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <span className="hidden sm:inline">Share Card</span>
            </button>

            <SyndicateNav
              activeDivision={activeDivision}
              onDivisionSelect={handleDivisionChange}
              onOpenHowItWorks={() => setTourForceOpen(true)}
              initialDataSource={globalStats.dataSource}
            />
          </div>
        </div>

        {/* ── CONCEPT A · ROW 2: DYNAMIC EDITORIAL HERO & UNIFIED CONTROLS ── */}
        <header className="mt-5 flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <h1 className="mm-wrapped-serif text-[42px] leading-[0.94] text-white sm:text-[56px]">
              {isPremier ? "Premier " : "Challengers "}
              <span
                className="italic transition-colors duration-300"
                style={{ color: accentHex }}
              >
                League.
              </span>
            </h1>

            <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11px] tracking-[0.04em] tabular-nums text-white/55 sm:text-xs">
              {horizon === "FULL_YEAR" ? (
                <>
                  <span className="text-white/80">Full Year Target Race</span>
                  <span className="text-white/25">·</span>
                  <span>52 Weeks</span>
                  <span className="text-white/25">·</span>
                  <span>
                    Settlement <span className="text-white/85">Dec 31</span>
                  </span>
                </>
              ) : (
                <>
                  <span className="text-white/80">
                    Split 0{selectedSplitEval.split.id} ({selectedSplitEval.split.months})
                  </span>
                  <span className="text-white/25">·</span>
                  <span>
                    {weeksLeft > 0
                      ? `${weeksLeft} ${weeksLeft === 1 ? "week" : "weeks"} to `
                      : "Settled "}
                    <span className="font-medium text-white/85">{activeDeadline}</span>
                    {weeksLeft > 0 ? " settlement" : ""}
                  </span>
                </>
              )}
            </p>
          </div>

          {/* Premier-League-Style 3-Dropdown Filter Bar (Division · Split · Week · Reset) */}
          <div
            className="flex flex-wrap items-center gap-2"
            role="group"
            aria-label="Standings filters"
          >
            {/* 1. Division Dropdown */}
            <SleekDropdown<LeagueTier>
              value={activeDivision}
              onChange={handleDivisionChange}
              ariaLabel="Select league division"
              align="left"
              minMenuWidthPx={215}
              buttonClassName="min-h-[42px] rounded-xl px-3.5"
              options={[
                {
                  value: "LEAGUE_1",
                  label: "Premier League",
                  dotColor: PREMIER_HEX,
                  badge: String(l1Count),
                },
                {
                  value: "SUB_LEAGUE",
                  label: "Challengers League",
                  dotColor: CHALLENGER_HEX,
                  badge: String(subCount),
                },
              ]}
            />

            {/* 2. Split Dropdown (clean label, no "Split /" prefix) */}
            <SleekDropdown<SplitHorizon>
              value={horizon}
              onChange={handleHorizonChange}
              ariaLabel="Select season split"
              align="left"
              minMenuWidthPx={235}
              buttonClassName="min-h-[42px] rounded-xl px-3.5"
              options={[
                ...simulation.splits.map((s): SleekDropdownOption<SplitHorizon> => {
                  const current = s.split.id === simulation.activeSplit.split.id;
                  return {
                    value: s.split.id,
                    label: splitFullLabel(s.split.id),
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

            {/* 3. Week Dropdown */}
            <SleekDropdown<WeekFilter>
              value={selectedWeek}
              onChange={setSelectedWeek}
              ariaLabel="Select week"
              align="right"
              minMenuWidthPx={195}
              buttonClassName="min-h-[42px] rounded-xl px-3.5"
              options={weekOptions}
            />

            {/* Subtle Reset Button */}
            <button
              type="button"
              onClick={handleResetFilters}
              disabled={!isFilterModified}
              className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border px-3 text-xs font-medium transition-[background-color,border-color,color,transform] duration-150 ${
                isFilterModified
                  ? "cursor-pointer border-white/[0.14] bg-white/[0.04] text-white/85 hover:border-white/25 hover:bg-white/[0.08] hover:text-white active:scale-[0.96]"
                  : "cursor-not-allowed border-white/[0.06] bg-white/[0.015] text-white/30"
              }`}
              aria-label="Reset filters to active split and all weeks"
            >
              <span>Reset</span>
              <span aria-hidden="true" className="text-[13px] leading-none">
                ↺
              </span>
            </button>
          </div>
        </header>

        {/* ── CONCEPT A · ROW 3: 4-INSTRUMENT TELEMETRY RIBBON ── */}
        <section
          aria-label="Key Season & Speed Telemetry"
          className="mt-5 grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4"
        >
          {/* 1. CLUB PRIZE POOL */}
          {(() => {
            const total = Math.max(1, globalStats.totalPot);
            const basePct = Math.min(100, Math.round((globalStats.oathPot / total) * 100));
            const finePct = Math.max(0, 100 - basePct);
            return (
              <button
                type="button"
                onClick={() => setShowPotModal(true)}
                aria-label={`Club Prize Pool ₹${globalStats.totalPot.toLocaleString("en-IN")}. Open breakdown`}
                className="group relative flex flex-col justify-between overflow-hidden rounded-[20px] border border-white/[0.09] bg-gradient-to-b from-[#131722]/90 to-[#0a0c12]/94 p-4 text-left shadow-[0_14px_34px_-18px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.1)] transition-[border-color,box-shadow,transform] duration-150 hover:-translate-y-[2px] hover:border-white/20 active:scale-[0.98] cursor-pointer sm:px-4.5 sm:py-4"
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-x-5 top-0 h-px opacity-75 transition-opacity duration-200 group-hover:opacity-100"
                  style={{
                    background: `linear-gradient(90deg, transparent, ${accentHex}, transparent)`,
                  }}
                />
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-white/55 transition-colors group-hover:text-white/85">
                    Prize Pool
                  </span>
                  <span
                    aria-hidden="true"
                    className="font-mono text-[11px] text-white/45 transition-transform duration-150 group-hover:translate-x-[1px] group-hover:-translate-y-[1px] group-hover:text-white/85"
                  >
                    ↗
                  </span>
                </div>

                <div className="mt-2.5 text-[24px] font-semibold leading-none tracking-tight tabular-nums text-white sm:text-[28px]">
                  <RollingNumber
                    value={globalStats.totalPot}
                    prefix="₹"
                    localeInr
                    durationMs={680}
                    animateOnMount
                  />
                </div>

                <div className="mt-3">
                  <div
                    aria-hidden="true"
                    className="flex h-[3px] w-full overflow-hidden rounded-full bg-white/[0.08]"
                  >
                    <span
                      className="h-full bg-white/45 transition-[width] duration-500"
                      style={{ width: `${basePct}%` }}
                    />
                    <span
                      className="h-full transition-[width,background-color] duration-500"
                      style={{
                        width: `${finePct}%`,
                        backgroundColor: accentHex,
                      }}
                    />
                  </div>
                  <div className="mt-1.5 flex items-center justify-between gap-1.5 font-mono text-[10px] tabular-nums text-white/50">
                    <span>
                      ₹{(globalStats.oathPot / 1000).toFixed(globalStats.oathPot % 1000 === 0 ? 0 : 1)}k base
                    </span>
                    <span style={{ color: accentHex }}>
                      ₹{(globalStats.penaltyFund / 1000).toFixed(1)}k fines
                    </span>
                  </div>
                </div>
              </button>
            );
          })()}

          {/* 2. DIVISION CUTLINE / SURVIVAL MARGIN (Non-duplicate!) */}
          <div
            className="relative flex flex-col justify-between overflow-hidden rounded-[20px] border border-white/[0.09] bg-gradient-to-b from-[#131722]/90 to-[#0a0c12]/94 p-4 text-left shadow-[0_14px_34px_-18px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.09)] sm:px-4.5 sm:py-4"
            aria-label={`${cutlineInfo.eyebrow}: ${cutlineInfo.heroValue} ${cutlineInfo.heroSuffix}`}
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-5 top-0 h-px opacity-55"
              style={{
                background: `linear-gradient(90deg, transparent, ${cutlineInfo.barColor}, transparent)`,
              }}
            />
            <div className="flex items-center justify-between gap-2">
              <span className="truncate font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-white/55">
                {cutlineInfo.eyebrow}
              </span>
              <span
                className="shrink-0 rounded-full border border-white/[0.09] bg-white/[0.04] px-2 py-0.5 font-mono text-[9.5px] font-semibold tabular-nums"
                style={{ color: cutlineInfo.badgeColor }}
              >
                {cutlineInfo.badge}
              </span>
            </div>

            <div className="mt-2.5 flex items-baseline gap-1.5 tabular-nums">
              <span className="text-[24px] font-semibold leading-none tracking-tight text-white sm:text-[28px]">
                <RollingNumber value={cutlineInfo.heroValue} durationMs={520} />
              </span>
              <span className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-white/50">
                {cutlineInfo.heroSuffix}
              </span>
            </div>

            <div className="mt-3">
              <div
                aria-hidden="true"
                className="flex h-[3px] w-full overflow-hidden rounded-full bg-white/[0.08]"
              >
                <span
                  className="h-full rounded-full transition-[width,background-color] duration-500"
                  style={{
                    width: `${cutlineInfo.barPct}%`,
                    backgroundColor: cutlineInfo.barColor,
                  }}
                />
              </div>
              <div className="mt-1.5 flex items-center justify-between gap-1.5 font-mono text-[10px] tabular-nums text-white/50">
                <span className="truncate">{cutlineInfo.leftMeta}</span>
                <span className="shrink-0 text-white/70">{cutlineInfo.rightMeta}</span>
              </div>
            </div>
          </div>

          {/* 3. FASTEST 5K (ALL-CLUB RECORD) */}
          <button
            type="button"
            onClick={() => setSpeedModalTab("5k")}
            aria-label={
              top5k
                ? `Fastest 5K across all runners: ${top5k.name} in ${top5k.timeFormatted}. View 5K leaderboard`
                : "View 5K club speed records"
            }
            className="group relative flex flex-col justify-between overflow-hidden rounded-[20px] border border-white/[0.09] bg-gradient-to-b from-[#111924]/90 to-[#090d13]/94 p-4 text-left shadow-[0_14px_34px_-18px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(165,243,252,0.14)] transition-[border-color,box-shadow,transform] duration-150 hover:-translate-y-[2px] hover:border-[#a5f3fc]/35 active:scale-[0.98] cursor-pointer sm:px-4.5 sm:py-4"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-5 top-0 h-px opacity-65 transition-opacity duration-200 group-hover:opacity-100"
              style={{
                background: `linear-gradient(90deg, transparent, ${SPEED_HEX}, transparent)`,
              }}
            />
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-white/55 transition-colors group-hover:text-white/85">
                Fastest 5K
              </span>
              {top5k && (
                <span className="rounded-full border border-[#a5f3fc]/25 bg-[#a5f3fc]/[0.08] px-2 py-0.5 font-mono text-[9.5px] font-semibold tabular-nums text-[#a5f3fc]">
                  {top5k.paceFormatted}
                </span>
              )}
            </div>

            <div className="mt-2.5 flex items-baseline justify-between gap-2">
              <span className="text-[24px] font-semibold leading-none tracking-tight tabular-nums text-white sm:text-[28px]">
                {top5k ? top5k.timeFormatted : "—"}
              </span>
              {top5k && (
                <span className="mm-wrapped-serif truncate text-xl italic leading-none text-[#a5f3fc] sm:text-2xl">
                  {top5k.name}
                </span>
              )}
            </div>

            <div className="mt-3">
              <div
                aria-hidden="true"
                className="h-[3px] w-full overflow-hidden rounded-full bg-white/[0.07]"
              >
                <span
                  className="block h-full w-full rounded-full opacity-75 transition-opacity duration-200 group-hover:opacity-100"
                  style={{
                    background:
                      "linear-gradient(90deg, rgba(34,211,238,0.35) 0%, #a5f3fc 100%)",
                  }}
                />
              </div>
              <div className="mt-1.5 flex items-center justify-between gap-1.5 font-mono text-[10px] tabular-nums text-white/50">
                <span className="truncate">
                  {second5k
                    ? `#2 ${second5k.name} · ${second5k.timeFormatted}`
                    : "All-club record"}
                </span>
                <span className="shrink-0 text-[#a5f3fc]/85 transition-transform duration-150 group-hover:translate-x-0.5">
                  {count5k > 1 ? `Top ${count5k} →` : "Board →"}
                </span>
              </div>
            </div>
          </button>

          {/* 4. FASTEST 10K (ALL-CLUB RECORD) */}
          <button
            type="button"
            onClick={() => setSpeedModalTab("10k")}
            aria-label={
              top10k
                ? `Fastest 10K across all runners: ${top10k.name} in ${top10k.timeFormatted}. View 10K leaderboard`
                : "View 10K club speed records"
            }
            className="group relative flex flex-col justify-between overflow-hidden rounded-[20px] border border-white/[0.09] bg-gradient-to-b from-[#111924]/90 to-[#090d13]/94 p-4 text-left shadow-[0_14px_34px_-18px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(165,243,252,0.14)] transition-[border-color,box-shadow,transform] duration-150 hover:-translate-y-[2px] hover:border-[#a5f3fc]/35 active:scale-[0.98] cursor-pointer sm:px-4.5 sm:py-4"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-5 top-0 h-px opacity-65 transition-opacity duration-200 group-hover:opacity-100"
              style={{
                background: `linear-gradient(90deg, transparent, ${SPEED_HEX}, transparent)`,
              }}
            />
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-white/55 transition-colors group-hover:text-white/85">
                Fastest 10K
              </span>
              {top10k && (
                <span className="rounded-full border border-[#a5f3fc]/25 bg-[#a5f3fc]/[0.08] px-2 py-0.5 font-mono text-[9.5px] font-semibold tabular-nums text-[#a5f3fc]">
                  {top10k.paceFormatted}
                </span>
              )}
            </div>

            <div className="mt-2.5 flex items-baseline justify-between gap-2">
              <span className="text-[24px] font-semibold leading-none tracking-tight tabular-nums text-white sm:text-[28px]">
                {top10k ? top10k.timeFormatted : "—"}
              </span>
              {top10k && (
                <span className="mm-wrapped-serif truncate text-xl italic leading-none text-[#a5f3fc] sm:text-2xl">
                  {top10k.name}
                </span>
              )}
            </div>

            <div className="mt-3">
              <div
                aria-hidden="true"
                className="h-[3px] w-full overflow-hidden rounded-full bg-white/[0.07]"
              >
                <span
                  className="block h-full w-full rounded-full opacity-75 transition-opacity duration-200 group-hover:opacity-100"
                  style={{
                    background:
                      "linear-gradient(90deg, rgba(34,211,238,0.35) 0%, #a5f3fc 100%)",
                  }}
                />
              </div>
              <div className="mt-1.5 flex items-center justify-between gap-1.5 font-mono text-[10px] tabular-nums text-white/50">
                <span className="truncate">
                  {second10k
                    ? `#2 ${second10k.name} · ${second10k.timeFormatted}`
                    : "All-club record"}
                </span>
                <span className="shrink-0 text-[#a5f3fc]/85 transition-transform duration-150 group-hover:translate-x-0.5">
                  {count10k > 1 ? `Top ${count10k} →` : "Board →"}
                </span>
              </div>
            </div>
          </button>
        </section>

        {/* ── PODIUM, STANDINGS TOWER & SEASON PULSE ── */}
        <div className="mt-5">
          <LeagueTelemetryDashboard
            activeDivision={activeDivision}
            onDivisionChange={handleDivisionChange}
            horizon={horizon}
            onHorizonChange={handleHorizonChange}
            selectedWeek={selectedWeek}
            runners={runners}
            simulation={simulation}
            globalStats={globalStats}
            onOpenPotModal={() => setShowPotModal(true)}
            hideControls
          />
        </div>
      </div>

      {/* Desktop-only Floating Radio Player (mobile uses AudioRoot's single centered pill) */}
      <div className="pointer-events-none fixed bottom-6 right-6 z-[90] hidden sm:block">
        <div className="pointer-events-auto rounded-full border border-white/10 bg-black/70 p-1 shadow-2xl backdrop-blur-xl transition-colors hover:border-white/20">
          <NowPlaying />
        </div>
      </div>

      <PotBreakdownModal
        isOpen={showPotModal}
        onClose={() => setShowPotModal(false)}
        globalStats={globalStats}
      />
      <SpeedBoardModal
        open={speedModalTab !== null}
        initialTab={speedModalTab ?? "5k"}
        onClose={() => setSpeedModalTab(null)}
        speedRecords={globalStats.speedRecords}
      />
      <ShareStandingsModal
        open={showShareModal}
        onClose={() => setShowShareModal(false)}
        activeDivision={activeDivision}
        horizonLabel={horizonLabel}
        deadlineLabel={activeDeadline}
        isFullYear={horizon === "FULL_YEAR"}
        rows={shareRows}
        runnerMap={runnerMap}
        globalStats={globalStats}
      />
      <WelcomeTourModal
        forceOpen={tourForceOpen}
        onCloseForce={() => setTourForceOpen(false)}
      />
    </main>
  );
}
