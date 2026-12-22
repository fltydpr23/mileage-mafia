"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { POT_SHARE, RELEGATION_FINE, ZERO_WEEK_FINE } from "@/lib/registration";
import SleekDropdown from "@/components/SleekDropdown";
import type { SeasonBundle } from "@/lib/seasonData";
import { countZeroWeekFineIncidents, resolveCanonicalId } from "@/lib/league2027";
import {
  DossierAnimatedBar,
  DossierAtmosphere,
  DossierDivider,
  DossierSectionLabel,
  DossierStatTile,
  dossierFadeUp,
  dossierStagger,
  getDossierTier,
} from "@/components/DossierPrimitives";

type PotTab = "BASE_POT" | "PENALTY_POOL";
type AuditSplitFilter = "ALL" | 1 | 2 | 3;

export default function PotClient({ bundle }: { bundle: SeasonBundle }) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<PotTab>("BASE_POT");
  const [auditSplit, setAuditSplit] = useState<AuditSplitFilter>("ALL");

  const { runners, simulation, challenges, reserve, globalStats } = bundle;

  // Elapsed-year pace benchmark (week / 52 * 100, with 10% grace buffer for "On Pace")
  const yearPacePct = (globalStats.currentWeek / 52) * 100;

  // Current division map from active split
  const divisionByRunnerId = useMemo(() => {
    const m = new Map<string, "Premier League" | "Challengers League">();
    for (const r of simulation.activeSplit.league1) {
      m.set(resolveCanonicalId(r.name), "Premier League");
    }
    for (const r of simulation.activeSplit.subLeague) {
      m.set(resolveCanonicalId(r.name), "Challengers League");
    }
    return m;
  }, [simulation.activeSplit]);

  // Base Pot qualification stats
  const qualificationRows = useMemo(() => {
    return [...runners]
      .sort((a, b) => b.completion - a.completion)
      .map((r, idx) => {
        const isLocked = r.completion >= 100;
        const isOnPace = r.completion >= Math.max(5, yearPacePct - 8);
        return {
          ...r,
          pos: idx + 1,
          division: divisionByRunnerId.get(r.id) ?? "Challengers League",
          status: isLocked
            ? ("LOCKED" as const)
            : isOnPace
            ? ("ON_PACE" as const)
            : ("CHASING" as const),
        };
      });
  }, [runners, yearPacePct, divisionByRunnerId]);

  const projectedFinishersCount = qualificationRows.filter(
    (r) => r.status === "LOCKED" || r.status === "ON_PACE"
  ).length;
  const projectedShareInr =
    projectedFinishersCount > 0
      ? Math.round(globalStats.oathPot / projectedFinishersCount)
      : globalStats.oathPot;

  // Penalty Pool breakdown across splits
  const penaltyLedgerRows = useMemo(() => {
    return runners
      .map((r) => {
        // Compute split-specific B2B & Relegation fines
        const b2bBySplit: Record<1 | 2 | 3, number> = { 1: 0, 2: 0, 3: 0 };
        const relBySplit: Record<1 | 2 | 3, number> = { 1: 0, 2: 0, 3: 0 };

        for (const spEval of simulation.splits) {
          const spId = spEval.split.id;
          const endWk = Math.min(globalStats.currentWeek, spEval.split.playoffWeek);
          if (globalStats.currentWeek >= spEval.split.regularStartWeek && r.hasWeeklyLogs) {
            const slice = r.weeklyKms.slice(spEval.split.regularStartWeek - 1, endWk);
            b2bBySplit[spId] = countZeroWeekFineIncidents(
              slice,
              slice.length
            ).totalFineInr;
          }
          if (
            spEval.relegatedNames.some(
              (n) => resolveCanonicalId(n) === r.id
            )
          ) {
            relBySplit[spId] = RELEGATION_FINE;
          }
        }

        const b2bFine =
          auditSplit === "ALL"
            ? b2bBySplit[1] + b2bBySplit[2] + b2bBySplit[3]
            : b2bBySplit[auditSplit];
        const relFine =
          auditSplit === "ALL"
            ? relBySplit[1] + relBySplit[2] + relBySplit[3]
            : relBySplit[auditSplit];

        const splitPodiumAndStreaksBySplit: Record<1 | 2 | 3, number> = { 1: 0, 2: 0, 3: 0 };
        for (const sId of [1, 2, 3] as const) {
          const scale = reserve?.bySplit[sId]?.payoutScale ?? 1;
          const chCash = challenges.bySplit[sId].byRunnerId[r.id]?.totalCashEarnedInr ?? 0;
          const spEval = simulation.splits[sId - 1];
          const premWin = spEval.splitPodiumWinners.find(
            (w) => resolveCanonicalId(w.name) === r.id
          );
          const chalWin = spEval.challengersSplitWinners.find(
            (w) => resolveCanonicalId(w.name) === r.id
          );
          const spCash = (premWin?.bonusInr ?? 0) + (chalWin?.bonusInr ?? 0);
          splitPodiumAndStreaksBySplit[sId] = Math.round((chCash + spCash) * scale);
        }

        let milestoneEarned = 0;
        if (auditSplit === "ALL") {
          for (const w of Object.values(challenges.milestoneWinners)) {
            if (w && resolveCanonicalId(w.name) === r.id) {
              const mScale =
                challenges.totalSeasonMilestonesInr > 0 && reserve
                  ? reserve.settledMilestonesInr / challenges.totalSeasonMilestonesInr
                  : 1;
              milestoneEarned += Math.round(w.cashInr * mScale);
            }
          }
        }

        const bounties =
          auditSplit === "ALL"
            ? splitPodiumAndStreaksBySplit[1] +
              splitPodiumAndStreaksBySplit[2] +
              splitPodiumAndStreaksBySplit[3] +
              milestoneEarned
            : splitPodiumAndStreaksBySplit[auditSplit];

        // If sheet had legacy 2026 fine (e.g. SD ₹2000) and no computed B2B in ALL view, show sheet fallback
        const effectiveB2b =
          auditSplit === "ALL" && b2bFine === 0 && r.mafiaFine > relFine
            ? r.mafiaFine - relFine
            : b2bFine;

        const totalFines = effectiveB2b + relFine;
        const netSettlement = bounties - totalFines;

        return {
          id: r.id,
          name: r.name,
          division: divisionByRunnerId.get(r.id) ?? "Challengers League",
          b2bFine: effectiveB2b,
          relFine,
          totalFines,
          bounties,
          netSettlement,
        };
      })
      .sort((a, b) => b.totalFines - a.totalFines || b.bounties - a.bounties);
  }, [runners, simulation.splits, globalStats.currentWeek, auditSplit, challenges.bySplit, challenges.milestoneWinners, challenges.totalSeasonMilestonesInr, reserve, divisionByRunnerId]);

  const totalB2bDisplayed = penaltyLedgerRows.reduce((s, r) => s + r.b2bFine, 0);
  const totalRelDisplayed = penaltyLedgerRows.reduce((s, r) => s + r.relFine, 0);
  const totalBountiesDisplayed = penaltyLedgerRows.reduce((s, r) => s + r.bounties, 0);

  const auraColor = activeTab === "BASE_POT" ? "#a7f3d0" : "#fde68a";

  return (
    <main className="min-h-screen bg-[#0a0a0a] text-white relative overflow-x-hidden selection:bg-cyan-500/25 pb-24">
      <DossierAtmosphere auraColor={auraColor} />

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
                Syndicate Treasury · 2027 Vault
              </span>
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tighter uppercase leading-none text-white">
              Pot &amp; Fines
            </h1>
            <div className="flex flex-wrap items-center gap-2 pt-1.5">
              <Link
                href="/leaderboard"
                className="px-4 py-1.5 rounded-full bg-white text-neutral-950 hover:bg-neutral-200 text-[10px] font-black uppercase tracking-[0.16em] transition-colors"
              >
                ← Standings
              </Link>
              <Link
                href="/challenges"
                className="px-3.5 py-1.5 rounded-full bg-black/40 border border-white/10 hover:border-white/25 text-[10px] font-black uppercase tracking-[0.16em] text-neutral-300 hover:text-white transition-colors"
              >
                Challenges
              </Link>
              <Link
                href="/rules"
                className="px-3.5 py-1.5 rounded-full bg-black/40 border border-white/10 hover:border-white/25 text-[10px] font-black uppercase tracking-[0.16em] text-neutral-300 hover:text-white transition-colors"
              >
                Rulebook
              </Link>
            </div>
          </div>

          <div className="md:text-right shrink-0">
            <div className="text-[9.5px] font-black text-neutral-500 uppercase tracking-[0.22em]">
              Combined Prize Pool
            </div>
            <div className="text-3xl sm:text-4xl font-black tracking-tight tabular-nums text-white mt-0.5">
              ₹{globalStats.totalPot.toLocaleString("en-IN")}
            </div>
            <div className="text-[10.5px] font-mono text-neutral-500 mt-0.5">
              ₹{globalStats.oathPot.toLocaleString("en-IN")} base + ₹
              {globalStats.penaltyFund.toLocaleString("en-IN")} net penalty pool
            </div>
          </div>
        </motion.header>

        <DossierDivider />

        {/* ── TWO-TAB VAULT SWITCHER ── */}
        <motion.section
          variants={dossierFadeUp}
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="inline-flex items-center p-1 rounded-xl bg-black/40 border border-white/[0.07] self-start w-full sm:w-auto">
            <button
              type="button"
              onClick={() => setActiveTab("BASE_POT")}
              className={`flex-1 sm:flex-initial flex items-center justify-center gap-2.5 px-5 py-2.5 rounded-lg text-xs font-black uppercase tracking-[0.14em] transition-all cursor-pointer ${
                activeTab === "BASE_POT"
                  ? "bg-white text-neutral-950 shadow-lg"
                  : "text-neutral-400 hover:text-white"
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  activeTab === "BASE_POT" ? "bg-emerald-600" : "bg-emerald-400/60"
                }`}
              />
              <span>Base Pot</span>
              <span
                className={`text-[10px] tabular-nums px-1.5 py-0.5 rounded ${
                  activeTab === "BASE_POT"
                    ? "bg-neutral-950/10 text-neutral-800"
                    : "bg-white/5 text-neutral-500"
                }`}
              >
                ₹{globalStats.oathPot.toLocaleString("en-IN")}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab("PENALTY_POOL")}
              className={`flex-1 sm:flex-initial flex items-center justify-center gap-2.5 px-5 py-2.5 rounded-lg text-xs font-black uppercase tracking-[0.14em] transition-all cursor-pointer ${
                activeTab === "PENALTY_POOL"
                  ? "bg-white text-neutral-950 shadow-lg"
                  : "text-neutral-400 hover:text-white"
              }`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  activeTab === "PENALTY_POOL" ? "bg-amber-600" : "bg-amber-400/60"
                }`}
              />
              <span>Penalty Pool</span>
              <span
                className={`text-[10px] tabular-nums px-1.5 py-0.5 rounded ${
                  activeTab === "PENALTY_POOL"
                    ? "bg-neutral-950/10 text-neutral-800"
                    : "bg-white/5 text-neutral-500"
                }`}
              >
                ₹{globalStats.penaltyFund.toLocaleString("en-IN")}
              </span>
            </button>
          </div>

          <div className="text-[11px] font-mono text-neutral-500">
            {activeTab === "BASE_POT" ? (
              "100% protected · Split equally by all 100% finishers in both leagues"
            ) : (
              <>
                Settled on Deadline Days (
                <span className="text-cyan-200 underline decoration-cyan-400/75 underline-offset-2">
                  April 30
                </span>{" "}
                ·{" "}
                <span className="text-cyan-200 underline decoration-cyan-400/75 underline-offset-2">
                  August 31
                </span>{" "}
                ·{" "}
                <span className="text-cyan-200 underline decoration-cyan-400/75 underline-offset-2">
                  December 31
                </span>
                ) · ₹{RELEGATION_FINE} relegation &amp; ₹{ZERO_WEEK_FINE} B2B zero-week fines
              </>
            )}
          </div>
        </motion.section>

        {/* ════════════════════════════════════════════════════════════════════ */}
        {/* TAB 1: BASE POT                                                     */}
        {/* ════════════════════════════════════════════════════════════════════ */}
        {activeTab === "BASE_POT" && (
          <motion.div
            key="base-pot-tab"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22 }}
            className="space-y-6"
          >
            <section className="space-y-3">
              <DossierSectionLabel>Finisher Vault Telemetry</DossierSectionLabel>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <DossierStatTile
                  label="Base Pot Total"
                  value={`₹${globalStats.oathPot.toLocaleString("en-IN")}`}
                  accentText="text-emerald-200"
                  sub={`₹${POT_SHARE.toLocaleString("en-IN")} × ${globalStats.totalRunners} runners`}
                />
                <DossierStatTile
                  label="On-Pace Finishers"
                  value={`${projectedFinishersCount} / ${globalStats.totalRunners}`}
                  sub={`Benchmark: ${Math.round(yearPacePct)}% of year elapsed`}
                  barValue={projectedFinishersCount}
                  barMax={Math.max(1, globalStats.totalRunners)}
                  barColor="bg-emerald-500"
                />
                <DossierStatTile
                  label="Projected Payout / Finisher"
                  value={`₹${projectedShareInr.toLocaleString("en-IN")}`}
                  accentText="text-cyan-300"
                  sub={`If ${projectedFinishersCount} runners hit 100% by Dec 31`}
                />
                <DossierStatTile
                  label="Vault Protection"
                  value="100% Ring-Fenced"
                  sub="Never drained by fines or bounties"
                />
              </div>
            </section>

            <section className="space-y-3">
              <DossierSectionLabel>
                100% Target Qualification Tracker (Both Leagues Eligible)
              </DossierSectionLabel>

              <div className="rounded-2xl bg-black/35 border border-white/[0.06] overflow-hidden">
                {/* Mobile Card List (< md) */}
                <div className="md:hidden divide-y divide-white/[0.06]">
                  {qualificationRows.map((r) => {
                    const tier = getDossierTier(r.yearlyKm);
                    return (
                      <div
                        key={`mob-base-${r.name}`}
                        onClick={() => router.push(`/runners/${encodeURIComponent(r.name)}`)}
                        className="p-4 space-y-2.5 active:bg-white/[0.04] cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-xs font-black tabular-nums text-neutral-500 w-5">{r.pos}</span>
                            <span className={`w-2 h-2 rounded-full shrink-0 ${tier.accentBar}`} />
                            <span className="text-sm font-black text-white truncate">{r.name}</span>
                            <span className="text-[10px] font-semibold text-neutral-500 truncate">{r.division}</span>
                          </div>
                          {r.status === "LOCKED" ? (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-400 text-neutral-950 text-[9px] font-black uppercase shrink-0">
                              Locked 100% ✓
                            </span>
                          ) : r.status === "ON_PACE" ? (
                            <span className="px-2 py-0.5 rounded-full bg-emerald-950/80 border border-emerald-700/40 text-emerald-200 text-[9px] font-bold uppercase shrink-0">
                              On Pace
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full bg-white/[0.05] border border-white/10 text-neutral-400 text-[9px] font-bold uppercase shrink-0">
                              Chasing
                            </span>
                          )}
                        </div>
                        <DossierAnimatedBar
                          value={r.completion}
                          max={100}
                          colorClass={r.status === "CHASING" ? "bg-neutral-500" : "bg-emerald-500"}
                        />
                        <div className="flex items-center justify-between text-xs tabular-nums">
                          <span className="text-neutral-400">
                            <strong className="text-white">{Math.round(r.yearlyKm).toLocaleString("en-IN")}</strong> / {Math.round(r.annualTarget).toLocaleString("en-IN")} km
                          </span>
                          <span className={`font-black ${tier.accentText}`}>{r.completion.toFixed(1)}%</span>
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="hidden md:block overflow-x-auto custom-scrollbar">
                  <table className="w-full min-w-[780px] border-collapse text-left">
                    <thead>
                      <tr className="border-b border-white/[0.08] bg-white/[0.02] text-[11px] font-semibold text-neutral-400">
                        <th className="py-3.5 pl-5 pr-2 w-12">Pos</th>
                        <th className="py-3.5 px-3">Runner</th>
                        <th className="py-3.5 px-3">Division</th>
                        <th className="py-3.5 px-3 text-right">YTD / Target</th>
                        <th className="py-3.5 px-3 w-44">Progress</th>
                        <th className="py-3.5 px-3 text-right">Goal %</th>
                        <th className="py-3.5 pl-3 pr-5 text-right">Base Pot Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {qualificationRows.map((r, idx) => {
                        const tier = getDossierTier(r.yearlyKm);
                        return (
                          <tr
                            key={r.name}
                            onClick={() =>
                              router.push(`/runners/${encodeURIComponent(r.name)}`)
                            }
                            className={`hover:bg-white/[0.03] transition-colors cursor-pointer ${
                              idx > 0 ? "border-t border-white/[0.05]" : ""
                            }`}
                          >
                            <td className="py-3.5 pl-5 pr-2 tabular-nums text-sm font-bold text-neutral-400">
                              {r.pos}
                            </td>
                            <td className="py-3.5 px-3 whitespace-nowrap">
                              <div className="flex items-center gap-2">
                                <span
                                  className={`w-2 h-2 rounded-full ${tier.accentBar}`}
                                />
                                <span className="text-sm font-bold text-white">
                                  {r.name}
                                </span>
                              </div>
                            </td>
                            <td className="py-3.5 px-3 whitespace-nowrap text-xs font-semibold text-neutral-400">
                              {r.division}
                            </td>
                            <td className="py-3.5 px-3 text-right whitespace-nowrap tabular-nums text-sm">
                              <span className="font-semibold text-white">
                                {Math.round(r.yearlyKm).toLocaleString("en-IN")}
                              </span>
                              <span className="text-neutral-500 text-xs">
                                /{Math.round(r.annualTarget).toLocaleString("en-IN")} km
                              </span>
                            </td>
                            <td className="py-3.5 px-3">
                              <DossierAnimatedBar
                                value={r.completion}
                                max={100}
                                colorClass={
                                  r.status === "CHASING"
                                    ? "bg-neutral-500"
                                    : "bg-emerald-500"
                                }
                              />
                            </td>
                            <td
                              className={`py-3.5 px-3 text-right whitespace-nowrap tabular-nums text-sm font-bold ${tier.accentText}`}
                            >
                              {r.completion.toFixed(1)}%
                            </td>
                            <td className="py-3.5 pl-3 pr-5 text-right whitespace-nowrap">
                              {r.status === "LOCKED" ? (
                                <span className="px-2.5 py-0.5 rounded-full bg-emerald-400 text-neutral-950 text-[10px] font-black uppercase tracking-wider">
                                  Locked 100% ✓
                                </span>
                              ) : r.status === "ON_PACE" ? (
                                <span className="px-2.5 py-0.5 rounded-full bg-emerald-950/80 border border-emerald-700/40 text-emerald-200 text-[10px] font-bold uppercase tracking-wider">
                                  On Pace
                                </span>
                              ) : (
                                <span className="px-2.5 py-0.5 rounded-full bg-white/[0.05] border border-white/10 text-neutral-400 text-[10px] font-bold uppercase tracking-wider">
                                  Chasing
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          </motion.div>
        )}

        {/* ════════════════════════════════════════════════════════════════════ */}
        {/* TAB 2: PENALTY POOL                                                 */}
        {/* ════════════════════════════════════════════════════════════════════ */}
        {activeTab === "PENALTY_POOL" && (
          <motion.div
            key="penalty-pool-tab"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.22 }}
            className="space-y-6"
          >
            <section className="space-y-3">
              <DossierSectionLabel>Penalty Pool Telemetry</DossierSectionLabel>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                <DossierStatTile
                  label="Year-End Vault (30%+)"
                  value={`₹${globalStats.penaltyFund.toLocaleString("en-IN")}`}
                  accentText="text-amber-200"
                  sub="30% fine reserve + unused split surplus"
                />
                <DossierStatTile
                  label="B2B Zero-Week Fines"
                  value={`₹${totalB2bDisplayed.toLocaleString("en-IN")}`}
                  accentText="text-rose-200"
                  sub={`₹${ZERO_WEEK_FINE} per 2 consecutive 0-km wks`}
                />
                <DossierStatTile
                  label="Relegation Taxes"
                  value={`₹${totalRelDisplayed.toLocaleString("en-IN")}`}
                  accentText="text-rose-200"
                  sub={`₹${RELEGATION_FINE} per Premier League drop`}
                />
                <DossierStatTile
                  label="Split Prizes (70% Cap)"
                  value="Prem Top 3 · Chal #1/#2*"
                  accentText="text-emerald-200"
                  sub="Prem ₹1k/750/500 · Chal ₹400 + ₹250 Playoff"
                  barValue={Math.min(10000, globalStats.penaltyFund)}
                  barMax={10000}
                  barColor="bg-amber-500"
                />
              </div>
            </section>

            {/* 70 / 30 Split Reserve Breakdown */}
            {reserve && (
              <section className="space-y-3">
                <DossierSectionLabel
                  rightSlot={
                    <span className="text-[10px] font-black uppercase tracking-[0.18em] text-cyan-300">
                      70% Split Envelope · 30% Year-End Vault
                    </span>
                  }
                >
                  70 / 30 Split Reserve Guardrail
                </DossierSectionLabel>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {([1, 2, 3] as const).map((sId) => {
                    const led = reserve.bySplit[sId];
                    const spDef = simulation.splits[sId - 1].split;
                    return (
                      <div
                        key={sId}
                        className="rounded-xl bg-black/35 border border-white/[0.06] p-4 space-y-2.5"
                      >
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-black uppercase tracking-wider text-white">
                            Split 0{sId} · {spDef.months}
                          </span>
                          <span
                            className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                              led.isSettled
                                ? "bg-emerald-950/70 text-emerald-200 border border-emerald-700/40"
                                : "bg-white/5 text-neutral-400 border border-white/10"
                            }`}
                          >
                            {led.isSettled
                              ? led.payoutScale < 1
                                ? `Settled (${Math.round(led.payoutScale * 100)}%)`
                                : "Settled (100%)"
                              : "Live / Upcoming"}
                          </span>
                        </div>
                        <div className="grid grid-cols-3 gap-2 text-xs tabular-nums">
                          <div>
                            <div className="text-[9.5px] uppercase text-neutral-500 font-bold">
                              Fines
                            </div>
                            <div className="font-bold text-rose-200 mt-0.5">
                              ₹{led.finesCollectedInr.toLocaleString("en-IN")}
                            </div>
                          </div>
                          <div>
                            <div className="text-[9.5px] uppercase text-neutral-500 font-bold">
                              70% Paid
                            </div>
                            <div className="font-bold text-emerald-200 mt-0.5">
                              ₹{led.effectivePayoutsInr.toLocaleString("en-IN")}
                            </div>
                          </div>
                          <div>
                            <div className="text-[9.5px] uppercase text-neutral-500 font-bold">
                              30%+ Vault
                            </div>
                            <div className="font-bold text-amber-200 mt-0.5">
                              ₹{led.totalToYearEndVaultInr.toLocaleString("en-IN")}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>
            )}

            {/* Premier League Podium Allocation Strip */}
            <section className="space-y-3">
              <DossierSectionLabel
                rightSlot={
                  <span className="text-[10px] font-black uppercase tracking-[0.18em] text-rose-300">
                    Premier League Survivors Only
                  </span>
                }
              >
                Live Year-End Podium (50% / 30% / 20% of ₹{globalStats.penaltyFund.toLocaleString("en-IN")} Pool)
              </DossierSectionLabel>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {simulation.podiumWinners.map((p) => (
                  <Link
                    key={p.place}
                    href={`/runners/${encodeURIComponent(p.name)}`}
                    className="relative rounded-xl overflow-hidden bg-amber-900/12 border border-amber-500/25 hover:border-amber-400/45 p-5 flex items-center justify-between transition-colors"
                  >
                    <div className="absolute left-0 top-0 bottom-0 w-1 bg-amber-500" />
                    <div>
                      <div className="text-[9.5px] font-black uppercase tracking-[0.2em] text-amber-200">
                        0{p.place} · Premier League
                      </div>
                      <div className="text-xl font-black uppercase tracking-tight text-white mt-0.5">
                        {p.name}
                      </div>
                      <div className="text-xs font-mono text-neutral-400 mt-0.5">
                        {Math.round(p.totalSplitPoints).toLocaleString("en-IN")} pts ·{" "}
                        {p.annualCompletionPct.toFixed(1)}% ·{" "}
                        {Math.round(p.yearlyKm).toLocaleString("en-IN")} km
                      </div>
                    </div>
                    <div className="text-2xl font-black tabular-nums text-amber-200">
                      ₹{p.bonusInr.toLocaleString("en-IN")}
                    </div>
                  </Link>
                ))}
              </div>
            </section>

            {/* Split-by-Split Audit Ledger */}
            <section className="space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <DossierSectionLabel>
                  Deadline Day Fines &amp; Bounty Settlement Ledger
                </DossierSectionLabel>

                <SleekDropdown<AuditSplitFilter>
                  value={auditSplit}
                  onChange={setAuditSplit}
                  prefixLabel="Split"
                  ariaLabel="Filter settlement ledger by split"
                  align="right"
                  minMenuWidthPx={225}
                  options={[
                    { value: "ALL", label: "All Splits", sublabel: "Full Season" },
                    ...simulation.splits.map((s) => ({
                      value: s.split.id,
                      label: `Split 0${s.split.id}`,
                      sublabel: s.split.months,
                      dotColor:
                        s.split.id === simulation.activeSplit.split.id
                          ? "#10b981"
                          : undefined,
                    })),
                  ]}
                />
              </div>

              <div className="rounded-2xl bg-black/35 border border-white/[0.06] overflow-hidden">
                {/* Mobile Card List (< md) */}
                <div className="md:hidden divide-y divide-white/[0.06]">
                  {penaltyLedgerRows.map((r) => (
                    <div
                      key={`mob-pen-${r.id}`}
                      onClick={() => router.push(`/runners/${encodeURIComponent(r.name)}`)}
                      className="p-4 space-y-2.5 active:bg-white/[0.04] cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="text-sm font-black text-white truncate">{r.name}</span>
                          <span className="text-[10px] font-semibold text-neutral-500">{r.division}</span>
                        </div>
                        <span
                          className={`text-sm font-black tabular-nums ${
                            r.netSettlement > 0
                              ? "text-emerald-300"
                              : r.netSettlement < 0
                              ? "text-rose-300"
                              : "text-neutral-500"
                          }`}
                        >
                          {r.netSettlement === 0
                            ? "₹0"
                            : `${r.netSettlement > 0 ? "+" : "−"}₹${Math.abs(r.netSettlement).toLocaleString("en-IN")}`}
                        </span>
                      </div>

                      <div className="grid grid-cols-3 gap-2 text-xs">
                        <div className="rounded-lg bg-black/40 border border-white/[0.04] px-2.5 py-1.5">
                          <div className="text-[9px] font-bold uppercase text-neutral-500">B2B Zero</div>
                          <div className="font-bold tabular-nums text-rose-300 mt-0.5">
                            {r.b2bFine > 0 ? `−₹${r.b2bFine}` : "—"}
                          </div>
                        </div>
                        <div className="rounded-lg bg-black/40 border border-white/[0.04] px-2.5 py-1.5">
                          <div className="text-[9px] font-bold uppercase text-neutral-500">Relegation</div>
                          <div className="font-bold tabular-nums text-rose-300 mt-0.5">
                            {r.relFine > 0 ? `−₹${r.relFine}` : "—"}
                          </div>
                        </div>
                        <div className="rounded-lg bg-black/40 border border-white/[0.04] px-2.5 py-1.5">
                          <div className="text-[9px] font-bold uppercase text-neutral-500">Bounties</div>
                          <div className="font-bold tabular-nums text-emerald-200 mt-0.5">
                            {r.bounties > 0 ? `+₹${r.bounties}` : "—"}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="hidden md:block overflow-x-auto custom-scrollbar">
                  <table className="w-full min-w-[780px] border-collapse text-left">
                    <thead>
                      <tr className="border-b border-white/[0.08] bg-white/[0.02] text-[11px] font-semibold text-neutral-400">
                        <th className="py-3.5 pl-5 pr-3">Runner</th>
                        <th className="py-3.5 px-3">Division</th>
                        <th className="py-3.5 px-3 text-right">B2B Zero Fines</th>
                        <th className="py-3.5 px-3 text-right">Relegation Taxes</th>
                        <th className="py-3.5 px-3 text-right">Total Fines</th>
                        <th className="py-3.5 px-3 text-right">Bounties Earned</th>
                        <th className="py-3.5 pl-3 pr-5 text-right">Net Settlement</th>
                      </tr>
                    </thead>
                    <tbody>
                      {penaltyLedgerRows.map((r, idx) => (
                        <tr
                          key={r.id}
                          onClick={() =>
                            router.push(`/runners/${encodeURIComponent(r.name)}`)
                          }
                          className={`hover:bg-white/[0.03] transition-colors cursor-pointer ${
                            idx > 0 ? "border-t border-white/[0.05]" : ""
                          }`}
                        >
                          <td className="py-3.5 pl-5 pr-3 whitespace-nowrap text-sm font-bold text-white">
                            {r.name}
                          </td>
                          <td className="py-3.5 px-3 whitespace-nowrap text-xs font-semibold text-neutral-400">
                            {r.division}
                          </td>
                          <td className="py-3.5 px-3 text-right whitespace-nowrap tabular-nums text-sm text-rose-300">
                            {r.b2bFine > 0
                              ? `−₹${r.b2bFine.toLocaleString("en-IN")}`
                              : "—"}
                          </td>
                          <td className="py-3.5 px-3 text-right whitespace-nowrap tabular-nums text-sm text-rose-300">
                            {r.relFine > 0
                              ? `−₹${r.relFine.toLocaleString("en-IN")}`
                              : "—"}
                          </td>
                          <td className="py-3.5 px-3 text-right whitespace-nowrap tabular-nums text-sm font-bold text-rose-200">
                            {r.totalFines > 0
                              ? `−₹${r.totalFines.toLocaleString("en-IN")}`
                              : "—"}
                          </td>
                          <td className="py-3.5 px-3 text-right whitespace-nowrap tabular-nums text-sm font-bold text-emerald-200">
                            {r.bounties > 0
                              ? `+₹${r.bounties.toLocaleString("en-IN")}`
                              : "—"}
                          </td>
                          <td
                            className={`py-3.5 pl-3 pr-5 text-right whitespace-nowrap tabular-nums text-sm font-black ${
                              r.netSettlement > 0
                                ? "text-emerald-300"
                                : r.netSettlement < 0
                                ? "text-rose-300"
                                : "text-neutral-500"
                            }`}
                          >
                            {r.netSettlement === 0
                              ? "₹0"
                              : `${r.netSettlement > 0 ? "+" : "−"}₹${Math.abs(
                                  r.netSettlement
                                ).toLocaleString("en-IN")}`}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          </motion.div>
        )}
      </motion.div>
    </main>
  );
}
