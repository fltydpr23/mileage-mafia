"use client";

import React, { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import SyndicateNav from "@/components/SyndicateNav";
import LeaderboardBackdrop from "@/components/LeaderboardBackdrop";
import { RollingNumber } from "@/components/KineticPrimitives";
import { springs } from "@/lib/motion-tokens";
import PotBreakdownModal from "@/components/PotBreakdownModal";
import NowPlaying from "@/components/NowPlaying";
import WelcomeTourModal from "@/components/WelcomeTourModal";
import ShareStandingsModal from "@/components/ShareStandingsModal";
import LeagueTelemetryDashboard, {
  type SplitHorizon,
} from "@/components/LeagueTelemetryDashboard";
import type { EnrichedRunner, LeaderboardGlobalStats } from "@/app/leaderboard/page";
import type { LeagueTier, SeasonSimulationResult } from "@/lib/league2027";

interface HubClientProps {
  runners: EnrichedRunner[];
  simulation: SeasonSimulationResult;
  globalStats: LeaderboardGlobalStats;
}

export default function HubClient({
  runners,
  simulation,
  globalStats,
}: HubClientProps) {
  const [activeDivision, setActiveDivision] = useState<LeagueTier>("LEAGUE_1");
  const [horizon, setHorizon] = useState<SplitHorizon>(simulation.activeSplit.split.id);
  const [showPotModal, setShowPotModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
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
      setShowStickyBar(window.scrollY > 190);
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
  const accentHex = isPremier ? "#d4af37" : "#2dd4bf";
  const activeDeadline = selectedSplitEval.split.auditDateLabel.replace(", 2027", "");
  const horizonLabel =
    horizon === "FULL_YEAR"
      ? "Full Year Target %"
      : `Split 0${selectedSplitEval.split.id} (${selectedSplitEval.split.months})`;

  return (
    <main className="relative min-h-screen overflow-x-hidden bg-[#07080a] text-[#f7f8f8] selection:bg-white/15">
      <LeaderboardBackdrop activeDivision={activeDivision} />

      {/* ── STICKY COMPACT BAR ON SCROLL ── */}
      <div
        className={`fixed inset-x-0 top-0 z-50 border-b border-white/[0.08] bg-[#080a0d]/82 shadow-[0_12px_36px_rgba(0,0,0,0.65),inset_0_-1px_0_rgba(255,255,255,0.04)] backdrop-blur-2xl transition-[transform,opacity] duration-200 ${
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
              className={`relative inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-medium transition-colors ${
                isPremier ? "text-white" : "text-[#8a8f98] hover:text-white"
              }`}
            >
              {isPremier && (
                <motion.span
                  layoutId="mm-sticky-division-pill"
                  transition={reduceMotion ? { duration: 0 } : springs.pill}
                  className="mm-machined-pill pointer-events-none absolute inset-0 rounded-lg"
                />
              )}
              <span className="relative z-10 h-1.5 w-1.5 rounded-full bg-[#d4af37]" />
              <span className="relative z-10">Premier</span>
            </button>
            <button
              type="button"
              onClick={() => handleDivisionChange("SUB_LEAGUE")}
              className={`relative inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-medium transition-colors ${
                !isPremier ? "text-white" : "text-[#8a8f98] hover:text-white"
              }`}
            >
              {!isPremier && (
                <motion.span
                  layoutId="mm-sticky-division-pill"
                  transition={reduceMotion ? { duration: 0 } : springs.pill}
                  className="mm-machined-pill pointer-events-none absolute inset-0 rounded-lg"
                />
              )}
              <span className="relative z-10 h-1.5 w-1.5 rounded-full bg-[#2dd4bf]" />
              <span className="relative z-10">Challengers League</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowShareModal(true)}
              aria-label="Share standings card"
              className="mm-machined-btn inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border border-white/[0.1] px-3 py-1.5 text-xs font-medium text-[#d0d6e0] transition-[background-color,border-color,transform,color] duration-150 hover:border-white/20 hover:text-white active:scale-[0.96]"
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
      <div className="relative z-10 mx-auto max-w-[1280px] px-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-6 sm:px-8 sm:pb-24 sm:pt-9">
        {/* ── CLEAN BROADCAST HEADER (Logo / Meta + Prize Pool + Share + Menu) ── */}
        <header className="relative flex flex-col gap-5 border-b border-white/[0.08] pb-6 md:flex-row md:items-end md:justify-between">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-px transition-colors duration-700"
            style={{
              background: `linear-gradient(90deg, ${accentHex}55 0%, rgba(255,255,255,0.08) 38%, transparent 100%)`,
            }}
          />
          <div className="min-w-0">
            <div className="flex items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#8a8f98]">
                <span className="inline-flex items-center gap-1.5 font-medium text-[#d0d6e0]">
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 rounded-full transition-[background-color,box-shadow] duration-500"
                    style={{
                      backgroundColor: accentHex,
                      boxShadow: `0 0 10px ${accentHex}88`,
                    }}
                  />
                  Season 03
                </span>
                <span className="text-[#9aa1ad]">·</span>
                <span className="tabular-nums">Updated through Wk {globalStats.currentWeek}</span>
                <span className="text-[#9aa1ad]">·</span>
                <span>
                  Deadline{" "}
                  <span className="font-medium text-amber-200 underline decoration-amber-400/60 underline-offset-2">
                    {activeDeadline}
                  </span>
                </span>
              </div>

              {/* Mobile Share + Hamburger right in top row */}
              <div className="flex items-center gap-2 md:hidden">
                <button
                  type="button"
                  onClick={() => setShowShareModal(true)}
                  aria-label="Share standings card"
                  className="mm-machined-btn inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl border border-white/[0.1] px-3 py-2 text-xs font-medium text-[#f7f8f8] transition-[background-color,border-color,transform] duration-150 hover:border-white/20 active:scale-[0.96]"
                >
                  <svg
                    width="15"
                    height="15"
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
                </button>
                <SyndicateNav
                  activeDivision={activeDivision}
                  onDivisionSelect={handleDivisionChange}
                  onOpenHowItWorks={() => setTourForceOpen(true)}
                  initialDataSource={globalStats.dataSource}
                />
              </div>
            </div>

            <h1 className="mt-2 bg-gradient-to-b from-white via-white to-white/80 bg-clip-text text-3xl font-semibold tracking-tight text-transparent sm:text-5xl">
              Mileage Mafia
            </h1>
          </div>

          {/* Right Cluster: Prize Pool + Countdown Plaque Pair + Desktop Actions */}
          <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-end">
            <div className="grid grid-cols-2 gap-2.5 md:flex md:items-stretch md:gap-3">
              {(() => {
                const total = Math.max(1, globalStats.totalPot);
                const basePct = Math.min(100, Math.round((globalStats.oathPot / total) * 100));
                const finePct = Math.max(0, 100 - basePct);
                return (
                  <button
                    type="button"
                    onClick={() => setShowPotModal(true)}
                    aria-label={`Club Prize Pool ₹${globalStats.totalPot.toLocaleString("en-IN")}. Open breakdown`}
                    className="mm-pool-plaque group relative cursor-pointer overflow-hidden rounded-2xl px-3.5 py-2.5 text-left transition-[border-color,transform,box-shadow] duration-200 hover:-translate-y-[1px] hover:border-white/20 active:scale-[0.98] sm:px-4 md:min-w-[206px] md:text-right"
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-4 top-0 h-px opacity-80"
                      style={{
                        background: `linear-gradient(90deg, transparent, ${accentHex}aa, transparent)`,
                      }}
                    />
                    <div className="flex items-center justify-between gap-2 text-[10.5px] font-medium uppercase tracking-[0.12em] text-[#9aa1ad] transition-colors group-hover:text-[#e2e6ed] md:justify-end">
                      <span className="truncate">Prize Pool</span>
                      <span
                        aria-hidden="true"
                        className="text-[11px] opacity-75 transition-transform duration-150 group-hover:translate-x-[1px] group-hover:-translate-y-[1px]"
                      >
                        ↗
                      </span>
                    </div>
                    <div className="mt-1 text-[22px] font-semibold leading-none tracking-tight tabular-nums text-white sm:text-[30px]">
                      <RollingNumber
                        value={globalStats.totalPot}
                        prefix="₹"
                        localeInr
                        durationMs={680}
                        animateOnMount
                      />
                    </div>
                    {/* Split ratio micro-bar (Base Pot vs Fine Pool) */}
                    <div
                      aria-hidden="true"
                      className="mt-2 flex h-[3px] w-full overflow-hidden rounded-full bg-white/[0.08]"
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
                          boxShadow: `0 0 8px ${accentHex}88`,
                        }}
                      />
                    </div>
                    <div className="mt-1.5 flex items-center justify-between gap-1.5 font-mono text-[10px] tabular-nums text-[#9aa1ad]">
                      <span>₹{(globalStats.oathPot / 1000).toFixed(globalStats.oathPot % 1000 === 0 ? 0 : 1)}k base</span>
                      <span style={{ color: accentHex }}>
                        ₹{(globalStats.penaltyFund / 1000).toFixed(1)}k fines
                      </span>
                    </div>
                  </button>
                );
              })()}

              {/* Companion Stat Plaque: Split Title Gap / Active Weeks Left */}
              {(() => {
                const topList =
                  activeDivision === "LEAGUE_1"
                    ? selectedSplitEval.league1
                    : selectedSplitEval.subLeague;
                const lead = topList[0];
                const chase = topList[1];
                const gapPts =
                  lead && chase ? Math.max(0, Math.round(lead.splitPoints - chase.splitPoints)) : 0;
                const splitSpan = Math.max(
                  1,
                  selectedSplitEval.split.playoffWeek - selectedSplitEval.split.regularStartWeek + 1
                );
                const weeksLeft = Math.max(
                  0,
                  selectedSplitEval.split.playoffWeek - globalStats.currentWeek + 1
                );
                const progressPct = Math.min(
                  100,
                  Math.max(
                    0,
                    Math.round(((splitSpan - weeksLeft + 1) / splitSpan) * 100)
                  )
                );

                return (
                  <div
                    className="mm-pool-plaque relative flex flex-col justify-between overflow-hidden rounded-2xl px-3.5 py-2.5 text-left sm:px-4 md:min-w-[172px] md:text-right"
                    aria-label={
                      gapPts > 0
                        ? `Title gap ${gapPts} points. ${weeksLeft} weeks left in split.`
                        : `${weeksLeft} weeks left in split.`
                    }
                  >
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-4 top-0 h-px opacity-70"
                      style={{
                        background:
                          "linear-gradient(90deg, transparent, rgba(255,255,255,0.45), transparent)",
                      }}
                    />
                    <div className="flex items-center justify-between gap-2 text-[10.5px] font-medium uppercase tracking-[0.12em] text-[#9aa1ad] md:justify-end">
                      <span className="truncate">
                        {weeksLeft > 0 ? "Title Gap" : "Split Done"}
                      </span>
                      <span
                        aria-hidden="true"
                        className="h-1.5 w-1.5 shrink-0 rounded-full"
                        style={{ backgroundColor: weeksLeft > 0 ? accentHex : "#10b981" }}
                      />
                    </div>
                    <div className="mt-1 flex items-baseline gap-1 text-[22px] font-semibold leading-none tracking-tight tabular-nums text-white sm:text-[30px] md:justify-end">
                      {lead && chase ? (
                        <>
                          <RollingNumber value={gapPts} durationMs={520} />
                          <span className="font-mono text-[11px] font-medium uppercase tracking-[0.08em] text-[#9aa1ad]">
                            pts
                          </span>
                        </>
                      ) : (
                        <span className="text-white/50">—</span>
                      )}
                    </div>
                    <div
                      aria-hidden="true"
                      className="mt-2 flex h-[3px] w-full overflow-hidden rounded-full bg-white/[0.08]"
                    >
                      <span
                        className="h-full rounded-full transition-[width] duration-500"
                        style={{
                          width: `${progressPct}%`,
                          backgroundColor: weeksLeft <= 2 ? "#fbbf24" : accentHex,
                        }}
                      />
                    </div>
                    <div className="mt-1.5 flex items-center justify-between gap-1.5 font-mono text-[10px] tabular-nums text-[#9aa1ad]">
                      <span className="truncate">
                        {lead && chase ? `${lead.name} vs ${chase.name}` : "Top 2"}
                      </span>
                      <span className={weeksLeft <= 2 ? "text-amber-300" : "text-[#cbd5e1]"}>
                        {weeksLeft > 0 ? `${weeksLeft}w left` : "Final"}
                      </span>
                    </div>
                  </div>
                );
              })()}
            </div>

            <div className="hidden items-center gap-2.5 md:flex">
              <button
                type="button"
                onClick={() => setShowShareModal(true)}
                className="mm-machined-btn inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl border border-white/[0.1] px-3.5 py-2 text-xs font-medium text-[#f7f8f8] transition-[background-color,border-color,transform] duration-150 hover:border-white/20 active:scale-[0.96]"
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
                <span>Share Card</span>
              </button>

              <SyndicateNav
                activeDivision={activeDivision}
                onDivisionSelect={handleDivisionChange}
                onOpenHowItWorks={() => setTourForceOpen(true)}
                initialDataSource={globalStats.dataSource}
              />
            </div>
          </div>
        </header>

        {/* ── STANDINGS HERO & PODIUM ── */}
        <div className="mt-6">
          <LeagueTelemetryDashboard
            activeDivision={activeDivision}
            onDivisionChange={handleDivisionChange}
            horizon={horizon}
            onHorizonChange={setHorizon}
            runners={runners}
            simulation={simulation}
            globalStats={globalStats}
            onOpenPotModal={() => setShowPotModal(true)}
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
