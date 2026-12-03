"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import ShareButton from "@/components/ShareButton";
import {
  SEASON_MILESTONE_CHALLENGES,
  SPLIT_CHALLENGES,
  type ClubChallengesEvaluation,
  type RunnerChallengeSummary,
} from "@/lib/challenges2027";
import {
  DossierAnimatedBar,
  DossierAtmosphere,
  DossierDivider,
  DossierSectionLabel,
  DossierStatTile,
  dossierFadeUp,
  dossierStagger,
} from "@/components/DossierPrimitives";

interface ChallengesClientProps {
  challenges: ClubChallengesEvaluation;
  currentWeek: number;
  penaltyFund: number;
}

export default function ChallengesClient({
  challenges,
  currentWeek,
  penaltyFund,
}: ChallengesClientProps) {
  const [selectedSplitId, setSelectedSplitId] = useState<1 | 2 | 3>(
    challenges.activeSplitId
  );
  const [selectedRunnerId, setSelectedRunnerId] = useState<string>("ALL");

  const splitEval = challenges.bySplit[selectedSplitId];
  const isCurrentSplit = selectedSplitId === challenges.activeSplitId;
  const isSettled = currentWeek > splitEval.split.playoffWeek;

  const visibleSplitChallenges = useMemo(() => {
    const filtered = SPLIT_CHALLENGES.filter(
      (c) => !c.onlySplit || c.onlySplit === selectedSplitId
    );
    if (!selectedRunnerId || selectedRunnerId === "ALL") return filtered;
    const runner = splitEval.byRunnerId[selectedRunnerId];
    if (!runner) return filtered;
    const unlockedSet = new Set(runner.unlocked.map((u) => u.challengeId));
    // Bring achieved challenges to the top while preserving definition order
    return [...filtered].sort((a, b) => {
      const aHit = unlockedSet.has(a.id) ? 0 : 1;
      const bHit = unlockedSet.has(b.id) ? 0 : 1;
      return aHit - bHit;
    });
  }, [selectedSplitId, selectedRunnerId, splitEval.byRunnerId]);

  const sortedSummaries = useMemo(
    () =>
      [...splitEval.summaries].sort((a, b) => {
        if (b.totalCashEarnedInr !== a.totalCashEarnedInr) {
          return b.totalCashEarnedInr - a.totalCashEarnedInr;
        }
        return b.totalBonusPoints - a.totalBonusPoints;
      }),
    [splitEval.summaries]
  );

  const selectedRunner: RunnerChallengeSummary | null =
    selectedRunnerId === "ALL"
      ? null
      : splitEval.byRunnerId[selectedRunnerId] ?? null;

  const totalUnlockedInSplit = splitEval.summaries.reduce(
    (s, r) => s + r.unlocked.length,
    0
  );

  return (
    <main className="min-h-screen bg-[#0a0a0a] text-white relative overflow-x-hidden selection:bg-cyan-500/25 pb-24">
      <DossierAtmosphere auraColor="#a7f3d0" />

      <motion.div
        variants={dossierStagger}
        initial="hidden"
        animate="show"
        className="relative z-10 max-w-[1360px] mx-auto px-4 sm:px-8 pt-8 sm:pt-10 space-y-6"
      >
        {/* ── DOSSIER HEADER ── */}
        <motion.header
          variants={dossierFadeUp}
          className="flex flex-col md:flex-row md:items-end justify-between gap-5"
        >
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse shadow-[0_0_8px_rgba(34,211,238,0.8)]" />
              <span className="text-[10px] font-black uppercase tracking-[0.25em] text-cyan-400">
                Split-Wise Bounties &amp; Streaks · Season 2027
              </span>
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tighter uppercase leading-none text-white">
              Challenges
            </h1>
            <p className="text-neutral-400 text-sm max-w-2xl pt-1">
              Every split resets streaks, bounties, and fines to zero — settle on Deadline Day (
              <span className="font-bold text-cyan-200 underline decoration-cyan-400/80 decoration-2 underline-offset-4">
                {splitEval.split.auditDateLabel}
              </span>
              ), then start fresh next split.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <ShareButton
              title="Mileage Mafia · 2027 Challenges & Streaks"
              text={`Mileage Mafia Split 0${selectedSplitId} Challenges — ₹${splitEval.totalBountiesEarnedInr.toLocaleString("en-IN")} in bounties unlocked`}
            />
            <Link
              href="/pot"
              className="px-3.5 py-2 rounded-full bg-black/40 border border-white/10 hover:border-white/25 text-[10px] font-black uppercase tracking-[0.16em] text-neutral-300 hover:text-white transition-colors"
            >
              Pot &amp; Fines
            </Link>
            <Link
              href="/rules"
              className="px-3.5 py-2 rounded-full bg-black/40 border border-white/10 hover:border-white/25 text-[10px] font-black uppercase tracking-[0.16em] text-neutral-300 hover:text-white transition-colors"
            >
              Rulebook
            </Link>
            <Link
              href="/leaderboard"
              className="px-4 py-2 rounded-full bg-white text-neutral-950 hover:bg-neutral-200 text-[10px] font-black uppercase tracking-[0.16em] transition-colors"
            >
              ← Standings
            </Link>
          </div>
        </motion.header>

        <DossierDivider />

        {/* ── SPLIT SWITCHER (RESETS EVERY SPLIT) ── */}
        <motion.section
          variants={dossierFadeUp}
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="inline-flex items-center p-1 rounded-xl bg-black/40 border border-white/[0.07] self-start">
            {([1, 2, 3] as const).map((id) => {
              const sp = challenges.bySplit[id].split;
              const selected = selectedSplitId === id;
              const isActive = challenges.activeSplitId === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setSelectedSplitId(id)}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-black uppercase tracking-[0.12em] transition-all cursor-pointer ${
                    selected
                      ? "bg-white text-neutral-950 shadow-lg"
                      : "text-neutral-400 hover:text-white"
                  }`}
                >
                  <span>Split 0{id}</span>
                  <span
                    className={`hidden sm:inline text-[10px] font-semibold ${
                      selected ? "text-neutral-600" : "text-neutral-500"
                    }`}
                  >
                    {sp.months}
                  </span>
                  {isActive && (
                    <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="text-[11px] font-mono text-neutral-400">
            {isSettled
              ? `Settled on ${splitEval.split.auditDateLabel} · Streaks reset for next split`
              : isCurrentSplit
              ? `Live Split (Wk ${currentWeek}) · Settles ${splitEval.split.auditDateLabel}`
              : `Starts Wk ${splitEval.split.regularStartWeek} · Settles ${splitEval.split.auditDateLabel}`}
          </div>
        </motion.section>

        {/* ── SPLIT TELEMETRY TILES ── */}
        <motion.section variants={dossierFadeUp} className="space-y-3">
          <DossierSectionLabel>
            Split 0{selectedSplitId} Bounty Telemetry
          </DossierSectionLabel>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <DossierStatTile
              label={`Split 0${selectedSplitId} Bounties`}
              value={`₹${splitEval.totalBountiesEarnedInr.toLocaleString("en-IN")}`}
              accentText="text-emerald-200"
              sub={`${totalUnlockedInSplit} badges unlocked this split`}
            />
            <DossierStatTile
              label={`Split 0${selectedSplitId} Fines`}
              value={`₹${splitEval.totalSplitFinesInr.toLocaleString("en-IN")}`}
              accentText="text-rose-200"
              sub="B2B 0-km + Relegation taxes"
            />
            <DossierStatTile
              label="Penalty Pool Remaining"
              value={`₹${penaltyFund.toLocaleString("en-IN")}`}
              accentText="text-amber-200"
              sub="Backs ₹10k Podium + future splits"
            />
            <DossierStatTile
              label={`Split 0${selectedSplitId} Leader`}
              value={
                sortedSummaries[0]
                  ? sortedSummaries[0].name.toUpperCase()
                  : "—"
              }
              sub={
                sortedSummaries[0]
                  ? `₹${sortedSummaries[0].totalCashEarnedInr.toLocaleString(
                      "en-IN"
                    )} earned · +${sortedSummaries[0].totalBonusPoints} SP`
                  : "No streaks yet"
              }
            />
          </div>
        </motion.section>

        {/* ── PERSONAL / RUNNER FILTER + LIVE STREAK PROGRESS ── */}
        <motion.section variants={dossierFadeUp} className="space-y-3">
          <DossierSectionLabel>
            Split 0{selectedSplitId} Runner Streak Tracker
          </DossierSectionLabel>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setSelectedRunnerId("ALL")}
              className={`shrink-0 px-3.5 py-2 rounded-full text-[11px] font-black uppercase tracking-[0.14em] transition-all cursor-pointer ${
                selectedRunnerId === "ALL"
                  ? "bg-white text-neutral-950"
                  : "bg-black/40 border border-white/10 text-neutral-400 hover:text-white"
              }`}
            >
              All Club
            </button>
            {sortedSummaries.map((r) => {
              const active = selectedRunnerId === r.runnerId;
              return (
                <button
                  key={r.runnerId}
                  type="button"
                  onClick={() => setSelectedRunnerId(r.runnerId)}
                  className={`shrink-0 px-3.5 py-2 rounded-full text-[11px] font-black uppercase tracking-[0.14em] transition-all cursor-pointer ${
                    active
                      ? "bg-white text-neutral-950"
                      : "bg-black/40 border border-white/10 text-neutral-400 hover:text-white"
                  }`}
                >
                  {r.name}
                </button>
              );
            })}
          </div>

          {selectedRunner && (
            <div className="rounded-2xl bg-black/35 border border-white/[0.08] p-5 sm:p-6 grid grid-cols-1 lg:grid-cols-3 gap-5">
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-[10px] font-black uppercase tracking-[0.22em] text-cyan-400">
                    {selectedRunner.name} · Split 0{selectedSplitId} Settlement
                  </div>
                  <Link
                    href={`/runners/${encodeURIComponent(selectedRunner.name)}`}
                    className="text-[10px] font-black uppercase tracking-wider text-neutral-400 hover:text-white transition-colors"
                  >
                    Dossier →
                  </Link>
                </div>
                <div className="flex items-baseline gap-3">
                  <span
                    className={`text-4xl font-black tabular-nums ${
                      selectedRunner.netWalletInr >= 0
                        ? "text-emerald-200"
                        : "text-rose-300"
                    }`}
                  >
                    {selectedRunner.netWalletInr >= 0 ? "+" : "−"}₹
                    {Math.abs(selectedRunner.netWalletInr).toLocaleString("en-IN")}
                  </span>
                  <span className="text-xs font-mono text-neutral-500">
                    (+₹{selectedRunner.totalCashEarnedInr} earned · −₹
                    {selectedRunner.finesOwedInr} fines)
                  </span>
                </div>
                <div className="text-xs text-neutral-400">
                  Split 0{selectedSplitId} Bonus:{" "}
                  <strong className="text-white">
                    +{selectedRunner.totalBonusPoints} Split Points
                  </strong>
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-black uppercase tracking-wider text-white">
                    Target Streak ({selectedRunner.currentTargetStreak} wks)
                  </span>
                  <span className="font-mono text-neutral-400">
                    4 wks = ₹250
                  </span>
                </div>
                <DossierAnimatedBar
                  value={Math.min(4, selectedRunner.currentTargetStreak)}
                  max={4}
                  colorClass="bg-emerald-500"
                />
                <div className="text-[11px] font-mono text-neutral-500">
                  Best in Split 0{selectedSplitId}: {selectedRunner.bestTargetStreak} wks
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-black uppercase tracking-wider text-white">
                    Iron Eight ({selectedRunner.currentActiveStreak} wks)
                  </span>
                  <span className="font-mono text-neutral-400">
                    8 wks = ₹500
                  </span>
                </div>
                <DossierAnimatedBar
                  value={Math.min(8, selectedRunner.currentActiveStreak)}
                  max={8}
                  colorClass="bg-cyan-400"
                />
                <div className="text-[11px] font-mono text-neutral-500">
                  Best in Split 0{selectedSplitId}: {selectedRunner.bestActiveStreak} wks
                </div>
              </div>
            </div>
          )}
        </motion.section>

        {/* ── SPLIT CHALLENGES GRID ── */}
        <motion.section variants={dossierFadeUp} className="space-y-3">
          <DossierSectionLabel
            rightSlot={
              selectedRunner ? (
                <span className="text-[10px] font-black uppercase tracking-[0.18em] text-emerald-300">
                  {selectedRunner.unlocked.length} Achieved by {selectedRunner.name}
                </span>
              ) : null
            }
          >
            Split 0{selectedSplitId} Challenges (Reset Every Split)
          </DossierSectionLabel>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {visibleSplitChallenges.map((ch) => {
              const unlockers = splitEval.summaries.filter((r) =>
                r.unlocked.some((u) => u.challengeId === ch.id)
              );
              const achievedEntry = selectedRunner
                ? selectedRunner.unlocked.find((u) => u.challengeId === ch.id) ?? null
                : null;
              const isSelectedUnlocked = Boolean(achievedEntry);
              const isDimmed = Boolean(selectedRunner && !isSelectedUnlocked);

              const leftBar = isSelectedUnlocked
                ? "bg-emerald-400"
                : unlockers.length > 0
                ? "bg-cyan-400"
                : "bg-neutral-700";

              return (
                <div
                  key={ch.id}
                  className={`relative rounded-xl overflow-hidden border p-5 space-y-3 transition-all ${
                    isSelectedUnlocked
                      ? "bg-emerald-950/25 border-emerald-400/50 shadow-[0_0_28px_rgba(16,185,129,0.12)]"
                      : isDimmed
                      ? "bg-black/25 border-white/[0.04] opacity-55 hover:opacity-90"
                      : "bg-black/30 border-white/5 hover:border-white/10"
                  }`}
                >
                  <div className={`absolute left-0 top-0 bottom-0 w-1 ${leftBar}`} />

                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[9.5px] font-black uppercase tracking-[0.2em] text-neutral-500">
                          {ch.category} · {ch.cadenceLabel}
                        </span>
                        {achievedEntry && (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-400 text-neutral-950 text-[9.5px] font-black uppercase tracking-wider">
                            ✓ Achieved · {achievedEntry.detail}
                          </span>
                        )}
                      </div>
                      <h3 className="text-lg font-black uppercase tracking-tight text-white mt-0.5">
                        {ch.title}
                      </h3>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      {ch.cashInr > 0 && (
                        <span className="px-2.5 py-1 rounded-full bg-emerald-950/80 border border-emerald-700/40 text-[11px] font-black text-emerald-200 tabular-nums">
                          +₹{ch.cashInr}
                        </span>
                      )}
                      {ch.splitPoints > 0 && (
                        <span className="px-2.5 py-1 rounded-full bg-cyan-950/70 border border-cyan-700/35 text-[11px] font-black text-cyan-200 tabular-nums">
                          +{ch.splitPoints} SP
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="text-xs sm:text-sm text-neutral-400 leading-relaxed">
                    {ch.criteria}
                  </p>

                  <div className="pt-2 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-2">
                    <span className="text-[10px] font-black uppercase tracking-wider text-neutral-500">
                      Unlocked ({unlockers.length})
                    </span>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {unlockers.length === 0 ? (
                        <span className="text-[11px] font-mono text-neutral-600">
                          Unclaimed
                        </span>
                      ) : (
                        unlockers.map((u) => {
                          const isTargetRunner =
                            selectedRunner && u.runnerId === selectedRunner.runnerId;
                          return (
                            <button
                              key={u.runnerId}
                              type="button"
                              onClick={() => setSelectedRunnerId(u.runnerId)}
                              className={`px-2 py-0.5 rounded-full border text-[10px] font-bold transition-colors cursor-pointer ${
                                isTargetRunner
                                  ? "bg-emerald-400 border-emerald-300 text-neutral-950 font-black"
                                  : "bg-white/[0.06] hover:bg-white/[0.12] border-white/10 text-neutral-200"
                              }`}
                            >
                              {u.name}
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </motion.section>

        {/* ── SEPARATE SEASON-LONG MILESTONE BADGES (500 / 1000 / 1500 KM) ── */}
        <motion.section variants={dossierFadeUp} className="space-y-3">
          <DossierSectionLabel>
            Season-Long Milestone Races (52 Weeks)
          </DossierSectionLabel>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {SEASON_MILESTONE_CHALLENGES.map((ch) => {
              const winner = challenges.milestoneWinners[ch.id] ?? null;
              return (
                <div
                  key={ch.id}
                  className={`relative rounded-xl overflow-hidden border p-5 space-y-3 ${
                    winner
                      ? "bg-amber-900/12 border-amber-500/30"
                      : "bg-black/30 border-white/5"
                  }`}
                >
                  <div
                    className={`absolute left-0 top-0 bottom-0 w-1 ${
                      winner ? "bg-amber-500" : "bg-neutral-700"
                    }`}
                  />
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[9.5px] font-black uppercase tracking-[0.2em] text-amber-200/80">
                        Season Milestone
                      </span>
                      <h3 className="text-lg font-black uppercase tracking-tight text-white mt-0.5">
                        {ch.title}
                      </h3>
                    </div>
                    <span className="px-2.5 py-1 rounded-full bg-amber-900/50 border border-amber-700/35 text-[11px] font-black text-amber-200 tabular-nums">
                      +₹{ch.cashInr}
                    </span>
                  </div>

                  <p className="text-xs text-neutral-400">{ch.criteria}</p>

                  <div className="pt-2 border-t border-white/[0.06] flex items-center justify-between text-xs">
                    <span className="text-[10px] font-black uppercase tracking-wider text-neutral-500">
                      Claimed By
                    </span>
                    {winner ? (
                      <Link
                        href={`/runners/${encodeURIComponent(winner.name)}`}
                        className="font-black text-amber-200 hover:underline"
                      >
                        {winner.name} ({Math.round(winner.km).toLocaleString("en-IN")} km)
                      </Link>
                    ) : (
                      <span className="font-mono text-neutral-600">Open</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </motion.section>

        {/* ── SPLIT WALLET & SETTLEMENT LEDGER ── */}
        <motion.section variants={dossierFadeUp} className="space-y-3">
          <DossierSectionLabel
            rightSlot={
              <span className="text-[10px] font-mono text-neutral-500">
                Settles {splitEval.split.auditDateLabel}
              </span>
            }
          >
            Split 0{selectedSplitId} Runner Wallets &amp; Streaks
          </DossierSectionLabel>

          <div className="rounded-2xl bg-black/35 border border-white/[0.06] overflow-hidden">
            {/* Mobile Card List (< md) */}
            <div className="md:hidden divide-y divide-white/[0.06]">
              {sortedSummaries.map((r) => {
                const isSelectedRow =
                  selectedRunner && r.runnerId === selectedRunner.runnerId;
                return (
                  <div
                    key={`mob-ch-${r.runnerId}`}
                    onClick={() => {
                      setSelectedRunnerId(isSelectedRow ? "ALL" : r.runnerId);
                      window.scrollTo({ top: 220, behavior: "smooth" });
                    }}
                    className={`p-4 space-y-2.5 cursor-pointer transition-colors ${
                      isSelectedRow ? "bg-emerald-950/25" : "active:bg-white/[0.04]"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className={`text-sm font-black truncate ${isSelectedRow ? "text-emerald-200" : "text-white"}`}>
                          {r.name}
                        </span>
                        {isSelectedRow && (
                          <span className="px-1.5 py-0.5 rounded-full bg-emerald-400 text-neutral-950 text-[9px] font-black uppercase">
                            Selected
                          </span>
                        )}
                      </div>
                      <span
                        className={`text-sm font-black tabular-nums ${
                          r.netWalletInr >= 0 ? "text-emerald-200" : "text-rose-300"
                        }`}
                      >
                        {r.netWalletInr >= 0 ? "+" : "−"}₹{Math.abs(r.netWalletInr).toLocaleString("en-IN")}
                      </span>
                    </div>

                    <div className="grid grid-cols-4 gap-2 text-xs">
                      <div className="rounded-lg bg-black/40 border border-white/[0.04] px-2 py-1.5">
                        <div className="text-[9px] font-bold uppercase text-neutral-500">Streak</div>
                        <div className="font-bold tabular-nums text-white mt-0.5">{r.currentTargetStreak}w</div>
                      </div>
                      <div className="rounded-lg bg-black/40 border border-white/[0.04] px-2 py-1.5">
                        <div className="text-[9px] font-bold uppercase text-neutral-500">Iron 8</div>
                        <div className="font-bold tabular-nums text-white mt-0.5">{r.currentActiveStreak}w</div>
                      </div>
                      <div className="rounded-lg bg-black/40 border border-white/[0.04] px-2 py-1.5">
                        <div className="text-[9px] font-bold uppercase text-neutral-500">Badges</div>
                        <div className="font-bold tabular-nums text-cyan-300 mt-0.5">{r.unlocked.length}</div>
                      </div>
                      <div className="rounded-lg bg-black/40 border border-white/[0.04] px-2 py-1.5">
                        <div className="text-[9px] font-bold uppercase text-neutral-500">Earned</div>
                        <div className="font-bold tabular-nums text-emerald-200 mt-0.5">+₹{r.totalCashEarnedInr}</div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="hidden md:block overflow-x-auto custom-scrollbar">
              <table className="w-full min-w-[760px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-white/[0.08] bg-white/[0.02] text-[11px] font-semibold text-neutral-400">
                    <th className="py-3.5 pl-5 pr-3">Runner</th>
                    <th className="py-3.5 px-3 text-right">Target Streak</th>
                    <th className="py-3.5 px-3 text-right">Active Streak</th>
                    <th className="py-3.5 px-3 text-right">Badges</th>
                    <th className="py-3.5 px-3 text-right">Split Bonus SP</th>
                    <th className="py-3.5 px-3 text-right">Earned</th>
                    <th className="py-3.5 px-3 text-right">Split Fines</th>
                    <th className="py-3.5 pl-3 pr-5 text-right">Deadline Net</th>
                  </tr>
                </thead>
                <tbody>
                  {sortedSummaries.map((r, idx) => {
                    const isSelectedRow =
                      selectedRunner && r.runnerId === selectedRunner.runnerId;
                    return (
                    <tr
                      key={r.runnerId}
                      onClick={() => {
                        setSelectedRunnerId(isSelectedRow ? "ALL" : r.runnerId);
                        window.scrollTo({ top: 220, behavior: "smooth" });
                      }}
                      className={`transition-colors cursor-pointer ${
                        isSelectedRow
                          ? "bg-emerald-950/25 hover:bg-emerald-950/35"
                          : "hover:bg-white/[0.03]"
                      } ${idx > 0 ? "border-t border-white/[0.05]" : ""}`}
                    >
                      <td className="py-3.5 pl-5 pr-3 whitespace-nowrap">
                        <div className="flex items-center gap-2">
                          <span className={`font-bold transition-colors ${isSelectedRow ? "text-emerald-200" : "text-white"}`}>
                            {r.name}
                          </span>
                          {isSelectedRow && (
                            <span className="px-1.5 py-0.5 rounded-full bg-emerald-400 text-neutral-950 text-[9px] font-black uppercase">
                              Selected
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-3.5 px-3 text-right tabular-nums text-sm text-neutral-300">
                        {r.currentTargetStreak}{" "}
                        <span className="text-neutral-500 text-xs">
                          (best {r.bestTargetStreak})
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-right tabular-nums text-sm text-neutral-300">
                        {r.currentActiveStreak}{" "}
                        <span className="text-neutral-500 text-xs">
                          (best {r.bestActiveStreak})
                        </span>
                      </td>
                      <td className="py-3.5 px-3 text-right tabular-nums text-sm font-bold text-white">
                        {r.unlocked.length}
                      </td>
                      <td className="py-3.5 px-3 text-right tabular-nums text-sm font-bold text-cyan-300">
                        +{r.totalBonusPoints}
                      </td>
                      <td className="py-3.5 px-3 text-right tabular-nums text-sm font-bold text-emerald-200">
                        +₹{r.totalCashEarnedInr.toLocaleString("en-IN")}
                      </td>
                      <td className="py-3.5 px-3 text-right tabular-nums text-sm text-rose-300">
                        {r.finesOwedInr > 0
                          ? `−₹${r.finesOwedInr.toLocaleString("en-IN")}`
                          : "—"}
                      </td>
                      <td
                        className={`py-3.5 pl-3 pr-5 text-right tabular-nums text-sm font-black ${
                          r.netWalletInr >= 0 ? "text-emerald-200" : "text-rose-300"
                        }`}
                      >
                        {r.netWalletInr >= 0 ? "+" : "−"}₹
                        {Math.abs(r.netWalletInr).toLocaleString("en-IN")}
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </motion.section>
      </motion.div>
    </main>
  );
}
