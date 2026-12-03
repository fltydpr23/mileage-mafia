"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import SyndicateNav from "@/components/SyndicateNav";
import PotBreakdownModal from "@/components/PotBreakdownModal";
import NowPlaying from "@/components/NowPlaying";
import ShareButton from "@/components/ShareButton";
import WelcomeTourModal from "@/components/WelcomeTourModal";
import LeagueTelemetryDashboard from "@/components/LeagueTelemetryDashboard";
import {
  DossierAtmosphere,
  DossierDivider,
  dossierFadeUp,
  dossierStagger,
} from "@/components/DossierPrimitives";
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
  const [showPotModal, setShowPotModal] = useState(false);
  const [tourForceOpen, setTourForceOpen] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const div = params.get("division")?.toLowerCase();
    if (div === "challengers" || div === "sub_league") {
      setActiveDivision("SUB_LEAGUE");
    }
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

  // Soft Dossier pastel top aura shifts gently between Premier League (#fecdd3) and Challengers (#a7f3d0)
  const auraColor = activeDivision === "LEAGUE_1" ? "#fecdd3" : "#a7f3d0";
  const divLabel = activeDivision === "LEAGUE_1" ? "Premier League" : "Challengers";
  const activeLeader =
    activeDivision === "LEAGUE_1"
      ? simulation.activeSplit.league1[0]
      : simulation.activeSplit.subLeague[0];

  return (
    <main className="min-h-screen bg-[#0a0a0a] text-white relative overflow-x-hidden selection:bg-cyan-500/25">
      <DossierAtmosphere auraColor={auraColor} />

      <motion.div
        variants={dossierStagger}
        initial="hidden"
        animate="show"
        className="relative z-10 max-w-[1360px] mx-auto px-4 sm:px-8 pt-6 sm:pt-10 pb-[calc(6rem+env(safe-area-inset-bottom))] sm:pb-24 space-y-6"
      >
        {/* ── DOSSIER HEADER ── */}
        <motion.header
          variants={dossierFadeUp}
          className="flex flex-col md:flex-row md:items-end justify-between gap-5"
        >
          <div className="space-y-2 min-w-0">
            <div className="flex items-center justify-between md:justify-start gap-4">
              <div className="flex items-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse shadow-[0_0_8px_rgba(34,211,238,0.8)]" />
                <span className="text-[10px] font-black uppercase tracking-[0.25em] text-cyan-400">
                  Mileage Mafia · Syndicate Standings
                </span>
              </div>

              <div className="flex items-center gap-2 md:hidden">
                <button
                  type="button"
                  onClick={() => setTourForceOpen(true)}
                  className="px-2.5 py-1.5 rounded-full bg-cyan-950/50 border border-cyan-500/30 text-cyan-300 text-[10px] font-black uppercase tracking-wider cursor-pointer"
                  aria-label="How 2027 works"
                >
                  ?
                </button>
                <ShareButton
                  title={`Mileage Mafia · ${divLabel}`}
                  text={
                    activeLeader
                      ? `Mileage Mafia ${divLabel} Standings — ${activeLeader.name} leads with ${activeLeader.splitPoints.toFixed(1)} pts`
                      : `Mileage Mafia ${divLabel} Standings`
                  }
                  urlPath={`/leaderboard?division=${activeDivision === "SUB_LEAGUE" ? "challengers" : "premier"}`}
                />
                <SyndicateNav
                  activeDivision={activeDivision}
                  onDivisionSelect={handleDivisionChange}
                />
              </div>
            </div>

            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tighter uppercase leading-none text-white">
              Leaderboard
            </h1>

            {/* Clean Dossier Pill Navigation */}
            <div className="hidden md:flex flex-wrap items-center gap-2 pt-1.5">
              <Link
                href="/onboarding-2027"
                className="px-3.5 py-1.5 rounded-full bg-white text-neutral-950 text-[10px] font-black uppercase tracking-[0.16em] hover:bg-neutral-200 transition-colors"
              >
                2027 Registration →
              </Link>
              <Link
                href="/waiting-room"
                className="px-3.5 py-1.5 rounded-full bg-black/40 border border-white/10 hover:border-white/25 text-neutral-300 hover:text-white text-[10px] font-black uppercase tracking-[0.16em] transition-colors"
              >
                Starting Grid
              </Link>
              <Link
                href="/challenges"
                className="px-3.5 py-1.5 rounded-full bg-black/40 border border-white/10 hover:border-white/25 text-neutral-300 hover:text-white text-[10px] font-black uppercase tracking-[0.16em] transition-colors"
              >
                Challenges
              </Link>
              <Link
                href="/rules"
                className="px-3.5 py-1.5 rounded-full bg-black/40 border border-white/10 hover:border-white/25 text-neutral-300 hover:text-white text-[10px] font-black uppercase tracking-[0.16em] transition-colors"
              >
                Rulebook
              </Link>
              <Link
                href="/pot"
                className="px-3.5 py-1.5 rounded-full bg-black/40 border border-white/10 hover:border-white/25 text-neutral-300 hover:text-white text-[10px] font-black uppercase tracking-[0.16em] transition-colors"
              >
                Pot &amp; Fines
              </Link>
              <Link
                href="/races"
                className="px-3.5 py-1.5 rounded-full bg-black/40 border border-white/10 hover:border-white/25 text-neutral-300 hover:text-white text-[10px] font-black uppercase tracking-[0.16em] transition-colors"
              >
                Races
              </Link>
              <button
                type="button"
                onClick={() => setTourForceOpen(true)}
                className="px-3.5 py-1.5 rounded-full bg-cyan-950/50 border border-cyan-500/30 hover:border-cyan-400/60 text-cyan-300 hover:text-cyan-200 text-[10px] font-black uppercase tracking-[0.16em] transition-colors cursor-pointer"
              >
                ? How It Works
              </button>
              <ShareButton
                title={`Mileage Mafia · ${divLabel}`}
                text={
                  activeLeader
                    ? `Mileage Mafia ${divLabel} Standings — ${activeLeader.name} leads with ${activeLeader.splitPoints.toFixed(1)} pts`
                    : `Mileage Mafia ${divLabel} Standings`
                }
                urlPath={`/leaderboard?division=${activeDivision === "SUB_LEAGUE" ? "challengers" : "premier"}`}
              />
            </div>
          </div>

          {/* Right: Syndicate Prize Pool Readout (Mirrors Dossier Header Right Column) */}
          <div className="flex items-center justify-between md:flex-col md:items-end gap-2 shrink-0">
            <div className="md:text-right">
              <div className="text-[9.5px] font-black text-neutral-500 uppercase tracking-[0.22em] mb-0.5">
                Syndicate Prize Pool
              </div>
              <button
                type="button"
                onClick={() => setShowPotModal(true)}
                className="group inline-flex items-baseline gap-2 cursor-pointer text-left md:text-right"
                title="Open Syndicate Treasury Breakdown"
              >
                <span className="text-3xl sm:text-4xl font-black tracking-tight tabular-nums text-white group-hover:text-cyan-200 transition-colors">
                  ₹{globalStats.totalPot.toLocaleString("en-IN")}
                </span>
              </button>
              <div className="text-[10px] font-mono text-neutral-500 mt-0.5">
                ₹{globalStats.oathPot.toLocaleString("en-IN")} base + ₹
                {globalStats.penaltyFund.toLocaleString("en-IN")} fines
              </div>
            </div>

            <Link
              href="/onboarding-2027"
              className="md:hidden px-3.5 py-2 rounded-full bg-white text-neutral-950 text-[10px] font-black uppercase tracking-[0.15em]"
            >
              2027 Entry →
            </Link>
          </div>
        </motion.header>

        <DossierDivider />

        {/* ── TWO-LEAGUE FULL-STAT STANDINGS ── */}
        <LeagueTelemetryDashboard
          activeDivision={activeDivision}
          onDivisionChange={handleDivisionChange}
          runners={runners}
          simulation={simulation}
          globalStats={globalStats}
          onOpenPotModal={() => setShowPotModal(true)}
        />
      </motion.div>

      {/* ── FLOATING RADIO PLAYER (IDENTICAL TO RUNNER DOSSIER) ── */}
      <motion.div
        initial={{ opacity: 0, y: 80 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: "spring", stiffness: 100, damping: 20, delay: 0.6 }}
        className="fixed bottom-4 left-0 right-0 sm:left-auto sm:right-6 sm:bottom-6 z-[100] flex justify-center sm:block pointer-events-none"
      >
        <div className="pointer-events-auto bg-black/60 backdrop-blur-xl border border-white/10 rounded-full p-1 shadow-2xl hover:border-white/20 transition-colors">
          <NowPlaying />
        </div>
      </motion.div>

      <PotBreakdownModal
        isOpen={showPotModal}
        onClose={() => setShowPotModal(false)}
        globalStats={globalStats}
      />
      <WelcomeTourModal
        forceOpen={tourForceOpen}
        onCloseForce={() => setTourForceOpen(false)}
      />
    </main>
  );
}
