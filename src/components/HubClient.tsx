"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import SyndicateNav from "@/components/SyndicateNav";
import LeaderboardBackdrop from "@/components/LeaderboardBackdrop";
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

function CountUpInr({ value }: { value: number }) {
  const reduceMotion = useReducedMotion();
  const [display, setDisplay] = useState(reduceMotion ? value : 0);
  const animatedOnce = useRef(false);

  useEffect(() => {
    if (reduceMotion || animatedOnce.current) {
      setDisplay(value);
      return;
    }
    animatedOnce.current = true;
    const duration = 750;
    const start = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(value * eased));
      if (t < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [value, reduceMotion]);

  return <>₹{display.toLocaleString("en-IN")}</>;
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

  const isPremier = activeDivision === "LEAGUE_1";
  const accentHex = isPremier ? "#d4af37" : "#2dd4bf";
  const activeDeadline = selectedSplitEval.split.auditDateLabel.replace(", 2027", "");
  const horizonLabel =
    horizon === "FULL_YEAR"
      ? "Full Year Target %"
      : `Split 0${selectedSplitEval.split.id} (${selectedSplitEval.split.months})`;

  return (
    <main className="relative min-h-screen overflow-x-hidden bg-[#08090a] text-[#f7f8f8] selection:bg-white/15">
      <LeaderboardBackdrop activeDivision={activeDivision} />

      {/* ── STICKY COMPACT BAR ON SCROLL ── */}
      <div
        className={`fixed inset-x-0 top-0 z-50 border-b border-white/[0.08] bg-[#0a0b0e]/88 backdrop-blur-xl transition-[transform,opacity] duration-200 ${
          showStickyBar
            ? "translate-y-0 opacity-100"
            : "pointer-events-none -translate-y-full opacity-0"
        }`}
      >
        <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-2 px-4 py-2.5 sm:px-8">
          <div className="inline-flex rounded-xl border border-white/[0.08] bg-white/[0.03] p-0.5">
            <button
              type="button"
              onClick={() => handleDivisionChange("LEAGUE_1")}
              className={`inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-medium transition-colors ${
                isPremier ? "bg-white/[0.11] text-white" : "text-[#8a8f98] hover:text-white"
              }`}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#d4af37]" />
              <span>Premier</span>
            </button>
            <button
              type="button"
              onClick={() => handleDivisionChange("SUB_LEAGUE")}
              className={`inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-medium transition-colors ${
                !isPremier ? "bg-white/[0.11] text-white" : "text-[#8a8f98] hover:text-white"
              }`}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-[#2dd4bf]" />
              <span>Challengers</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowShareModal(true)}
              aria-label="Share standings card"
              className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-xl border border-white/[0.1] bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-[#d0d6e0] transition-[background-color,transform] duration-150 hover:bg-white/[0.08] hover:text-white active:scale-[0.96]"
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
        <header className="flex flex-col gap-5 border-b border-white/[0.08] pb-6 md:flex-row md:items-end md:justify-between">
          <div className="min-w-0">
            <div className="flex items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#8a8f98]">
                <span className="inline-flex items-center gap-1.5 font-medium text-[#d0d6e0]">
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 rounded-full transition-colors duration-500"
                    style={{ backgroundColor: accentHex }}
                  />
                  Season 03
                </span>
                <span className="text-[#62666d]">·</span>
                <span className="tabular-nums">Updated through Wk {globalStats.currentWeek}</span>
                <span className="text-[#62666d]">·</span>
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
                  className="inline-flex min-h-[40px] cursor-pointer items-center justify-center rounded-xl border border-white/[0.1] bg-white/[0.04] px-3 py-2 text-xs font-medium text-[#f7f8f8] transition-[background-color,transform] duration-150 hover:bg-white/[0.08] active:scale-[0.96]"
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

            <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white sm:text-5xl">
              Mileage Mafia
            </h1>
          </div>

          {/* Right Cluster: Prize Pool + Desktop Share Card + Desktop Hamburger */}
          <div className="flex items-center justify-between gap-5 md:justify-end">
            <button
              type="button"
              onClick={() => setShowPotModal(true)}
              title="Open prize pool & fine ledger breakdown"
              className="group cursor-pointer text-left transition-transform duration-150 active:scale-[0.98] md:text-right"
            >
              <div className="text-[11px] font-medium text-[#8a8f98] group-hover:text-[#d0d6e0]">
                Club Prize Pool ↗
              </div>
              <div className="text-2xl font-semibold tracking-tight tabular-nums text-white sm:text-3xl">
                <CountUpInr value={globalStats.totalPot} />
              </div>
              <div className="text-[11px] tabular-nums text-[#62666d]">
                ₹{globalStats.oathPot.toLocaleString("en-IN")} base + ₹
                {globalStats.penaltyFund.toLocaleString("en-IN")} fine pool
              </div>
            </button>

            <div className="hidden items-center gap-2.5 md:flex">
              <button
                type="button"
                onClick={() => setShowShareModal(true)}
                className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl border border-white/[0.1] bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-[#f7f8f8] transition-[background-color,border-color,transform] duration-150 hover:border-white/20 hover:bg-white/[0.08] active:scale-[0.96]"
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
