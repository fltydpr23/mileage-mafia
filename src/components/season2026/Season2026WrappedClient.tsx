"use client";

import React, { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import Backdrop from "@/components/registration/Backdrop";
import { regFontVariables } from "@/components/registration/fonts";
import {
  DossierAtmosphere,
  DossierSectionLabel,
  getDossierTier,
} from "@/components/DossierPrimitives";
import { RollingNumber, SpotlightSurface } from "@/components/KineticPrimitives";
import ShareButton from "@/components/ShareButton";
import FoilAwardCard from "./FoilAwardCard";
import LeadPackTelemetryChart from "./LeadPackTelemetryChart";
import type {
  Runner2026Record,
  Season2026Snapshot,
} from "@/lib/snapshot2026";

type SortMode = "official" | "volume" | "peak" | "streak";
type BenchmarkPreset = "champion" | "podium" | "premier6" | "finisher";

const CHAPTERS = [
  { id: "overview", label: "01 · Overview" },
  { id: "podium", label: "02 · Podium" },
  { id: "honours", label: "03 · Foil Honours" },
  { id: "telemetry", label: "04 · Race Trace" },
  { id: "standings", label: "05 · Standings" },
] as const;

function PodiumCompletionArc({
  pct,
  strokeHex,
}: {
  pct: number;
  strokeHex: string;
}) {
  const r = 22;
  const c = 2 * Math.PI * r;
  const clamped = Math.max(0, Math.min(100, pct));
  const offset = c - (clamped / 100) * c;

  return (
    <div className="relative flex h-14 w-14 shrink-0 items-center justify-center">
      <svg viewBox="0 0 56 56" className="h-full w-full -rotate-90">
        <circle
          cx="28"
          cy="28"
          r={r}
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="3.5"
        />
        <circle
          cx="28"
          cy="28"
          r={r}
          fill="none"
          stroke={strokeHex}
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={offset}
        />
      </svg>
      <span className="absolute font-mono text-[10px] font-black text-white tabular-nums">
        {Math.round(pct)}%
      </span>
    </div>
  );
}

function ClubPulseHorizon({
  weeklyTotals,
  peakWeekNum,
}: {
  weeklyTotals: number[];
  peakWeekNum: number;
}) {
  const [hoveredWeek, setHoveredWeek] = useState<number | null>(null);
  const maxVal = useMemo(
    () => Math.max(1, ...weeklyTotals),
    [weeklyTotals]
  );

  const activeWeekIdx =
    hoveredWeek !== null ? hoveredWeek - 1 : peakWeekNum - 1;
  const activeVal = weeklyTotals[activeWeekIdx] ?? 0;

  return (
    <div className="mt-6 border-t border-white/[0.08] pt-5">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span
            aria-hidden="true"
            className="h-1.5 w-1.5 rounded-full bg-[#f5d77a] shadow-[0_0_8px_rgba(245,215,122,0.85)]"
          />
          <span className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-400">
            Week-by-Week Club Mileage
          </span>
        </div>
        <div className="font-mono text-[11px] font-semibold text-neutral-300 tabular-nums">
          {hoveredWeek !== null ? (
            <>
              <span className="text-cyan-300">
                Week {String(hoveredWeek).padStart(2, "0")}
              </span>{" "}
              · {Math.round(activeVal).toLocaleString("en-IN")} km combined
            </>
          ) : (
            <>
              <span className="text-[#fde68a]">
                Peak Week {String(peakWeekNum).padStart(2, "0")}
              </span>{" "}
              · {Math.round(activeVal).toLocaleString("en-IN")} km combined
            </>
          )}
        </div>
      </div>

      {/* Machined Recessed Telemetry Well */}
      <div
        onPointerLeave={() => setHoveredWeek(null)}
        className="reg-chrono-well flex h-20 items-end gap-[3px] px-3 py-2.5 sm:gap-1 sm:px-4"
      >
        {weeklyTotals.map((km, idx) => {
          const wk = idx + 1;
          const heightPct = Math.max(8, Math.round((km / maxVal) * 100));
          const isPeak = wk === peakWeekNum;
          const isHovered = hoveredWeek === wk;

          return (
            <div
              key={`pulse-${wk}`}
              onPointerEnter={() => setHoveredWeek(wk)}
              className="group relative flex h-full flex-1 items-end cursor-crosshair"
            >
              <div
                style={{
                  height: `${heightPct}%`,
                  background: isHovered
                    ? "linear-gradient(180deg, #a5f3fc 0%, #0891b2 100%)"
                    : isPeak
                    ? "linear-gradient(180deg, #fef3c7 0%, #d4af37 100%)"
                    : "linear-gradient(180deg, rgba(226,232,240,0.68) 0%, rgba(71,85,105,0.28) 100%)",
                  boxShadow:
                    isHovered || isPeak
                      ? "0 0 12px rgba(245, 215, 122, 0.45)"
                      : "none",
                }}
                className="w-full rounded-t-[2px] transition-[height,opacity] duration-150"
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}

function RunnerSparkMountain({
  runner,
  effectiveWeek,
}: {
  runner: Runner2026Record;
  effectiveWeek: number;
}) {
  const [hoverWk, setHoverWk] = useState<number | null>(null);
  const slice = runner.weeklyKms.slice(0, effectiveWeek);
  const peak = Math.max(1, runner.weeklyTarget, ...slice);

  const inspectIdx =
    hoverWk !== null ? hoverWk - 1 : Math.max(0, runner.bestWeekNum - 1);
  const inspectKm = slice[inspectIdx] ?? 0;
  const inspectWk = hoverWk ?? runner.bestWeekNum;

  return (
    <div className="rounded-[14px] border border-white/[0.07] bg-[#06080c]/90 p-3.5 shadow-[inset_0_2px_8px_rgba(0,0,0,0.75)]">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3 font-mono text-[10px] uppercase tracking-[0.16em] text-neutral-400">
          <span>Weekly Log Tape (W01–W{String(effectiveWeek).padStart(2, "0")})</span>
          <span className="hidden items-center gap-1.5 sm:inline-flex">
            <span className="h-2 w-2 rounded-full bg-[#f5d77a]" />
            <span>≥{runner.weeklyTarget} km quota</span>
          </span>
        </div>
        <div className="font-mono text-[11px] font-bold text-white tabular-nums">
          <span className="text-cyan-300">
            W{String(inspectWk).padStart(2, "0")}
          </span>{" "}
          · {inspectKm.toFixed(1)} km
          {hoverWk === null ? (
            <span className="ml-1.5 text-[10px] font-normal text-neutral-400">
              (Season Peak)
            </span>
          ) : null}
        </div>
      </div>

      <div
        onPointerLeave={() => setHoverWk(null)}
        className="relative flex h-20 items-end gap-[2.5px] sm:gap-[3.5px]"
      >
        {/* Quota threshold laser line */}
        {runner.weeklyTarget > 0 && (
          <div
            aria-hidden="true"
            style={{
              bottom: `${Math.min(96, Math.round((runner.weeklyTarget / peak) * 100))}%`,
            }}
            className="pointer-events-none absolute inset-x-0 border-t border-dashed border-[#d4af37]/40"
          />
        )}

        {slice.map((km, idx) => {
          const wk = idx + 1;
          const hitQuota = runner.weeklyTarget > 0 && km >= runner.weeklyTarget;
          const isZero = km <= 0.01;
          const isHovered = hoverWk === wk;
          const hPct = isZero ? 7 : Math.max(12, Math.round((km / peak) * 100));

          return (
            <div
              key={`${runner.id}-w-${wk}`}
              onPointerEnter={() => setHoverWk(wk)}
              className="flex h-full flex-1 items-end cursor-crosshair"
            >
              <div
                style={{
                  height: `${hPct}%`,
                  background: isHovered
                    ? "#ffffff"
                    : isZero
                    ? "rgba(239, 68, 68, 0.32)"
                    : hitQuota
                    ? "linear-gradient(180deg, #fde68a 0%, #d4af37 100%)"
                    : "linear-gradient(180deg, #67e8f9 0%, rgba(14,116,144,0.55) 100%)",
                }}
                className="w-full rounded-t-[2px] transition-opacity duration-100"
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function Season2026WrappedClient({
  snapshot,
  registrationOpen,
}: {
  snapshot: Season2026Snapshot;
  registrationOpen: boolean;
}) {
  const { runners, summary, awards } = snapshot;
  const reduceMotion = useReducedMotion();

  const [sortMode, setSortMode] = useState<SortMode>("official");
  const [expandedRunnerId, setExpandedRunnerId] = useState<string | null>(
    runners[0]?.id ?? null
  );
  const [focusedTraceId, setFocusedTraceId] = useState<string | null>(null);
  const [benchmarkPreset, setBenchmarkPreset] =
    useState<BenchmarkPreset>("premier6");

  const podium = useMemo(() => runners.slice(0, 3), [runners]);

  const sortedRunners = useMemo(() => {
    const copy = [...runners];
    if (sortMode === "volume") {
      copy.sort((a, b) => b.yearlyKm - a.yearlyKm);
    } else if (sortMode === "peak") {
      copy.sort((a, b) => b.bestWeekKm - a.bestWeekKm);
    } else if (sortMode === "streak") {
      copy.sort((a, b) => {
        if (b.longestActiveStreak !== a.longestActiveStreak) {
          return b.longestActiveStreak - a.longestActiveStreak;
        }
        return b.activeWeeksCount - a.activeWeeksCount;
      });
    } else {
      copy.sort((a, b) => a.rank - b.rank);
    }
    return copy;
  }, [runners, sortMode]);

  const handleInspectRunnerFromCard = useCallback((runnerId: string) => {
    setSortMode("official");
    setExpandedRunnerId(runnerId);
    const rowEl = document.getElementById(`runner-2026-${runnerId}`);
    if (rowEl) {
      rowEl.scrollIntoView({ behavior: "smooth", block: "center" });
    } else {
      document
        .getElementById("standings")
        ?.scrollIntoView({ behavior: "smooth" });
    }
  }, []);

  const benchmarkMetrics = useMemo(() => {
    const champ = runners[0];
    const third = runners[Math.min(2, Math.max(0, runners.length - 1))];
    const sixth = runners[Math.min(5, Math.max(0, runners.length - 1))];
    const finishers = runners.filter((r) => r.completion >= 100);
    const lastFinisher =
      finishers[finishers.length - 1] ?? sixth ?? champ;

    const mapFor = (
      target: Runner2026Record | undefined,
      headline: string,
      note: string,
      accentHex: string
    ) => {
      if (!target) {
        return {
          headline,
          note,
          accentHex,
          runnerName: "—",
          completion: "—",
          weeklyAvg: "—",
          activeWeeks: "—",
          peakWeek: "—",
        };
      }
      return {
        headline,
        note,
        accentHex,
        runnerName: target.name,
        completion: `${target.completion.toFixed(1)}%`,
        weeklyAvg: `${(target.yearlyKm / Math.max(1, summary.effectiveWeek)).toFixed(1)} km/wk`,
        activeWeeks: `${target.activeWeeksCount} / ${summary.effectiveWeek} wks`,
        peakWeek: `${target.bestWeekKm.toFixed(1)} km`,
      };
    };

    switch (benchmarkPreset) {
      case "champion":
        return mapFor(
          champ,
          "2026 Overall #1 Standard",
          "What the Season 2 title leader averaged every single week.",
          "#f5d77a"
        );
      case "podium":
        return mapFor(
          third,
          "2026 Top-3 Podium Cutline",
          "Minimum threshold that put a runner onto the Season 2 podium.",
          "#e2e8f0"
        );
      case "finisher":
        return mapFor(
          lastFinisher,
          "100% Oath Finisher Standard",
          `${summary.finishersCount} of ${summary.totalRunners} runners cleared 100%+ of their annual contract.`,
          "#34d399"
        );
      case "premier6":
      default:
        return mapFor(
          sixth,
          "2027 Premier League Cutline (Top 6)",
          "Finishing #1–#6 in 2026 locked an automatic Season 3 Premier League seat.",
          "#22d3ee"
        );
    }
  }, [benchmarkPreset, runners, summary]);

  const scrollToChapter = useCallback((id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  }, []);

  return (
    <div className={`reg-root min-h-screen pb-24 ${regFontVariables}`}>
      {/* Layered Noir Motion Backdrop + 48px Architectural Grid + Championship Gold/Cyan Studio Glow */}
      <Backdrop activeIndex={2} />
      <DossierAtmosphere auraColor="#f5d77a" />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed top-[22%] right-[-12%] z-0 h-[520px] w-[520px] rounded-full bg-cyan-400/[0.045] blur-[140px]"
      />

      {/* ── STICKY MACHINED BROADCAST CONTROL RAIL ── */}
      <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-[#08090c]/80 backdrop-blur-2xl">
        <div className="mx-auto flex max-w-[1140px] items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              href="/waiting-room"
              className="mm-machined-btn inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3.5 py-1.5 font-mono text-[10.5px] font-bold uppercase tracking-[0.15em] text-white transition-[border-color,transform] duration-150 hover:border-white/35 active:scale-[0.96]"
            >
              <span aria-hidden="true">←</span>
              <span>Waiting Room</span>
            </Link>

            <div className="hidden items-center gap-2 border-l border-white/10 pl-3 sm:flex">
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-full bg-[#f5d77a] shadow-[0_0_10px_rgba(245,215,122,0.9)] mm-telemetry-pulse"
              />
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-neutral-300">
                Season 02 · Wk {String(summary.effectiveWeek).padStart(2, "0")}/52
              </span>
            </div>
          </div>

          {/* Chapter Jump Pills (Desktop) */}
          <nav
            aria-label="2026 Broadcast Chapters"
            className="hidden items-center gap-1 lg:flex"
          >
            {CHAPTERS.map((ch) => (
              <button
                key={ch.id}
                type="button"
                onClick={() => scrollToChapter(ch.id)}
                className="cursor-pointer rounded-full px-3 py-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.15em] text-neutral-400 transition-[background-color,color,transform] duration-150 hover:bg-white/[0.06] hover:text-white active:scale-[0.96]"
              >
                {ch.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <ShareButton
              title="Mileage Mafia · 2026 Season Wrapped"
              text={`Mileage Mafia logged ${summary.totalClubKm.toLocaleString("en-IN")} km across ${summary.totalRunners} runners in Season 2 (2026). Check the final tape:`}
              label="Share Tape"
              className="!min-h-[34px] !px-3.5 !py-1.5 !text-[10px]"
            />
            {registrationOpen && (
              <Link
                href="/registrations-2027"
                className="hidden rounded-full bg-white px-3.5 py-1.5 font-mono text-[10px] font-black uppercase tracking-[0.16em] text-neutral-950 shadow-[0_6px_18px_rgba(255,255,255,0.2)] transition-[background-color,transform] duration-150 hover:bg-neutral-200 active:scale-[0.96] sm:inline-flex"
              >
                Enter 2027 →
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-[1140px] space-y-16 px-4 pt-8 sm:space-y-24 sm:px-6 sm:pt-12">
        {/* ================================================================
            CHAPTER 01 · OPENING BROADCAST SLATE & DISTANCE MONOLITH
            ================================================================ */}
        <section id="overview" className="scroll-mt-24">
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col items-start"
          >
            <div className="inline-flex items-center gap-2.5 rounded-full border border-[#d4af37]/35 bg-[#d4af37]/[0.08] px-3.5 py-1.5 shadow-[inset_0_1px_0_rgba(254,243,199,0.25)]">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-[#f5d77a] shadow-[0_0_8px_#f5d77a]"
              />
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-[#fde68a]">
                Season 02 Broadcast Archive · Official 2026 Tape
              </span>
            </div>

            <h1 className="mt-4 text-left font-black uppercase tracking-[-0.04em] text-white text-5xl leading-[0.92] sm:text-7xl lg:text-[84px]">
              <span>Season 02 </span>
              <span
                style={{
                  backgroundImage:
                    "linear-gradient(180deg, #fffbeb 0%, #f5d77a 48%, #a5f3fc 100%)",
                  WebkitBackgroundClip: "text",
                  backgroundClip: "text",
                  color: "transparent",
                }}
              >
                Wrapped
              </span>
            </h1>

            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-neutral-300 sm:text-base">
              The full breakdown from our 2026 season: final standings, biggest
              weeks, and every kilometre logged by all {summary.totalRunners}{" "}
              runners across {summary.effectiveWeek} weeks. Finishing in the top
              6 here locked in an automatic spot in the 2027 Premier League.
            </p>
          </motion.div>

          {/* HERO SYNDICATE ODOMETER MONOLITH */}
          <motion.div
            initial={reduceMotion ? false : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{
              duration: 0.65,
              delay: 0.08,
              ease: [0.22, 1, 0.36, 1],
            }}
            className="mt-8"
          >
            <SpotlightSurface
              accentRgb="212, 175, 55"
              sheen
              radiusPx={340}
              className="overflow-hidden rounded-[26px] border border-white/[0.10] p-6 sm:p-9"
            >
              {/* Overhead champagne rim */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-[#f5d77a]/70 to-transparent"
              />

              <div className="relative z-10 grid gap-8 lg:grid-cols-[1.15fr_1fr] lg:items-center">
                {/* Left: Monumental Odometer */}
                <div>
                  <div className="font-mono text-[10.5px] font-bold uppercase tracking-[0.22em] text-neutral-400">
                    Total Club Distance · 2026
                  </div>

                  <div className="mt-2 flex flex-wrap items-baseline gap-3">
                    <span
                      style={{
                        fontFamily:
                          "var(--font-reg-numeral), var(--font-reg-sans), sans-serif",
                        backgroundImage:
                          "linear-gradient(180deg, #ffffff 0%, #f8fafc 54%, #94a3b8 100%)",
                        WebkitBackgroundClip: "text",
                        backgroundClip: "text",
                        color: "transparent",
                      }}
                      className="text-7xl font-black leading-[0.88] tracking-[-0.02em] tabular-nums drop-shadow-[0_12px_32px_rgba(0,0,0,0.85)] sm:text-8xl lg:text-[108px]"
                    >
                      <RollingNumber
                        value={summary.totalClubKm}
                        localeInr
                        animateOnMount
                        durationMs={950}
                      />
                    </span>
                    <span className="rounded-full border border-[#d4af37]/35 bg-[#d4af37]/10 px-3 py-1 font-mono text-xs font-black uppercase tracking-[0.18em] text-[#fde68a]">
                      KM Logged
                    </span>
                  </div>

                  {/* Club Collective Oath Gauge */}
                  <div className="mt-5 max-w-md">
                    <div className="flex items-center justify-between font-mono text-[11px] text-neutral-300 tabular-nums">
                      <span>
                        Collective Contract:{" "}
                        <strong className="text-white">
                          {summary.totalTargetKm.toLocaleString("en-IN")} km
                        </strong>
                      </span>
                      <span className="font-bold text-[#fde68a]">
                        {summary.clubCompletionPct}%
                      </span>
                    </div>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white/[0.07] p-[1px] shadow-[inset_0_1px_3px_rgba(0,0,0,0.8)]">
                      <motion.div
                        initial={reduceMotion ? false : { width: 0 }}
                        animate={{
                          width: `${Math.min(100, summary.clubCompletionPct)}%`,
                        }}
                        transition={{
                          duration: 1.0,
                          delay: 0.15,
                          ease: [0.22, 1, 0.36, 1],
                        }}
                        className="h-full rounded-full bg-gradient-to-r from-[#d4af37] via-[#fde68a] to-cyan-300 shadow-[0_0_14px_rgba(245,215,122,0.6)]"
                      />
                    </div>
                  </div>
                </div>

                {/* Right: 4 Recessed Chronograph Telemetry Wells */}
                <div className="grid grid-cols-2 gap-3 sm:gap-3.5">
                  <div className="reg-chrono-well flex flex-col justify-between p-4">
                    <span className="font-mono text-[9.5px] font-bold uppercase tracking-[0.18em] text-neutral-400">
                      Kashmir → Kanyakumari
                    </span>
                    <div className="mt-2 font-mono text-2xl font-black text-cyan-300 tabular-nums sm:text-3xl">
                      {summary.indiaCrossings}×
                    </div>
                    <span className="mt-1 font-mono text-[10px] text-neutral-400">
                      Full 3,676 km spine of India
                    </span>
                  </div>

                  <div className="reg-chrono-well flex flex-col justify-between p-4">
                    <span className="font-mono text-[9.5px] font-bold uppercase tracking-[0.18em] text-neutral-400">
                      Full Marathons Run
                    </span>
                    <div className="mt-2 font-mono text-2xl font-black text-white tabular-nums sm:text-3xl">
                      {summary.marathonsEquivalent}
                    </div>
                    <span className="mt-1 font-mono text-[10px] text-neutral-400 tabular-nums">
                      {summary.trackLaps400m.toLocaleString("en-IN")} × 400m laps
                    </span>
                  </div>

                  <div className="reg-chrono-well flex flex-col justify-between p-4">
                    <span className="font-mono text-[9.5px] font-bold uppercase tracking-[0.18em] text-neutral-400">
                      100%+ Finishers
                    </span>
                    <div className="mt-2 font-mono text-2xl font-black text-emerald-300 tabular-nums sm:text-3xl">
                      {summary.finishersCount}
                      <span className="text-base font-semibold text-neutral-500">
                        /{summary.totalRunners}
                      </span>
                    </div>
                    <span className="mt-1 font-mono text-[10px] text-neutral-400">
                      {summary.totalActiveRunnerWeeks} active runner-weeks
                    </span>
                  </div>

                  <div className="reg-chrono-well flex flex-col justify-between p-4">
                    <span className="font-mono text-[9.5px] font-bold uppercase tracking-[0.18em] text-neutral-400">
                      {summary.totalPenaltyVaultInr > 0
                        ? "Zero-Week Tax Jar"
                        : "Peak Club Week"}
                    </span>
                    <div className="mt-2 font-mono text-2xl font-black text-[#fde68a] tabular-nums sm:text-3xl">
                      {summary.totalPenaltyVaultInr > 0
                        ? `₹${summary.totalPenaltyVaultInr.toLocaleString("en-IN")}`
                        : `${summary.peakClubWeekKm} km`}
                    </div>
                    <span className="mt-1 font-mono text-[10px] text-neutral-400">
                      {summary.totalPenaltyVaultInr > 0
                        ? "Mafia fines added to pot"
                        : `Set in Week ${String(summary.peakClubWeekNum).padStart(2, "0")}`}
                    </span>
                  </div>
                </div>
              </div>

              {/* 52-Week Interactive Pulse Horizon */}
              <div className="relative z-10">
                <ClubPulseHorizon
                  weeklyTotals={summary.weeklyClubTotals}
                  peakWeekNum={summary.peakClubWeekNum}
                />
              </div>
            </SpotlightSurface>
          </motion.div>
        </section>

        {runners.length === 0 ? (
          <SpotlightSurface
            accentRgb="212, 175, 55"
            className="rounded-[24px] border border-white/[0.08] p-8 text-center sm:p-12"
          >
            <div className="mx-auto max-w-md space-y-3">
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-[#fde68a]">
                Telemetry Feed Offline
              </span>
              <h2 className="text-2xl font-black uppercase tracking-tight text-white">
                2026 Sheet Snapshot Unavailable
              </h2>
              <p className="text-sm leading-relaxed text-neutral-400">
                Could not reach the Season 2 Google Sheets telemetry feed right
                now. Refresh in a moment or head back to the Season 3 Waiting
                Room.
              </p>
              <div className="pt-2">
                <Link href="/waiting-room" className="reg-btn reg-btn-ghost">
                  ← Back to Waiting Room
                </Link>
              </div>
            </div>
          </SpotlightSurface>
        ) : (
          <>
        {/* ================================================================
            CHAPTER 02 · STEPPED ARCHITECTURAL CHAMPIONSHIP PODIUM
            ================================================================ */}
        {podium.length >= 3 && (
          <section id="podium" className="scroll-mt-24">
            <DossierSectionLabel
              rightSlot={
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.18em] text-[#fde68a]">
                  Top 3 · 2027 Premier Seeds #1–#3
                </span>
              }
            >
              02 · Season 02 Podium
            </DossierSectionLabel>

            <div className="mm-podium-stage mm-podium-horizon mt-6 pb-6">
              {/* Desktop: #2 Silver Left | #1 Gold Elevated Center | #3 Bronze Right */}
              <div className="grid gap-4 md:grid-cols-3 md:items-end">
                {[
                  {
                    runner: podium[1],
                    place: 2,
                    orderCls: "order-2 md:order-1 md:min-h-[286px]",
                    plinthCls: "mm-plinth mm-plinth-silver",
                    rimGrad:
                      "linear-gradient(90deg, transparent, #e2e8f0, transparent)",
                    accentHex: "#e2e8f0",
                    medalTag: "RUNNER-UP · SILVER",
                  },
                  {
                    runner: podium[0],
                    place: 1,
                    orderCls: "order-1 md:order-2 md:min-h-[332px]",
                    plinthCls: "mm-plinth mm-plinth-gold",
                    rimGrad:
                      "linear-gradient(90deg, transparent, #fde68a, #d4af37, transparent)",
                    accentHex: "#f5d77a",
                    medalTag: "2026 CHAMPION · 24K GOLD",
                  },
                  {
                    runner: podium[2],
                    place: 3,
                    orderCls: "order-3 md:order-3 md:min-h-[268px]",
                    plinthCls: "mm-plinth mm-plinth-bronze",
                    rimGrad:
                      "linear-gradient(90deg, transparent, #fdba74, transparent)",
                    accentHex: "#fdba74",
                    medalTag: "3RD PLACE · BRONZE",
                  },
                ].map((slot) => (
                  <button
                    key={slot.runner.id}
                    type="button"
                    onClick={() => handleInspectRunnerFromCard(slot.runner.id)}
                    className={`${slot.plinthCls} ${slot.orderCls} group flex w-full cursor-pointer flex-col justify-between p-6 text-left hover:-translate-y-1 active:scale-[0.98]`}
                  >
                    <span
                      aria-hidden="true"
                      style={{ background: slot.rimGrad }}
                      className="mm-plinth-rim"
                    />
                    <span
                      aria-hidden="true"
                      style={{ color: slot.accentHex }}
                      className="mm-plinth-numeral text-[124px] opacity-[0.08] transition-opacity duration-300 group-hover:opacity-[0.14]"
                    >
                      0{slot.place}
                    </span>

                    <div className="relative z-10 flex items-start justify-between gap-3">
                      <div>
                        <span
                          style={{ color: slot.accentHex }}
                          className="font-mono text-[9.5px] font-black uppercase tracking-[0.2em]"
                        >
                          {slot.medalTag}
                        </span>
                        <h3 className="mt-1.5 text-2xl font-black uppercase tracking-tight text-white sm:text-3xl">
                          {slot.runner.name}
                        </h3>
                        <span className="mt-1 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-black/40 px-2.5 py-0.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.14em] text-neutral-300">
                          {slot.runner.syndicateTier} · &apos;27 Seed #{slot.place}
                        </span>
                      </div>

                      <PodiumCompletionArc
                        pct={slot.runner.completion}
                        strokeHex={slot.accentHex}
                      />
                    </div>

                    <div className="relative z-10 mt-8 space-y-3">
                      <div className="flex items-baseline justify-between border-b border-white/[0.08] pb-2.5">
                        <div>
                          <div className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-neutral-400">
                            Contract Completion
                          </div>
                          <div
                            style={{
                              color: slot.accentHex,
                              fontFamily:
                                "var(--font-reg-numeral), var(--font-reg-sans), sans-serif",
                            }}
                            className="text-4xl font-black leading-none tracking-tight tabular-nums sm:text-5xl"
                          >
                            {slot.runner.completion.toFixed(1)}%
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-mono text-[9.5px] uppercase tracking-[0.16em] text-neutral-400">
                            Distance Logged
                          </div>
                          <div className="font-mono text-base font-black text-white tabular-nums">
                            {Math.round(slot.runner.yearlyKm).toLocaleString(
                              "en-IN"
                            )}{" "}
                            <span className="text-xs font-normal text-neutral-400">
                              / {slot.runner.annualTarget.toLocaleString("en-IN")} km
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center justify-between font-mono text-[10.5px] text-neutral-400 tabular-nums">
                        <span>
                          Peak W{String(slot.runner.bestWeekNum).padStart(2, "0")}:{" "}
                          <strong className="text-neutral-200">
                            {slot.runner.bestWeekKm.toFixed(1)} km
                          </strong>
                        </span>
                        <span className="text-neutral-300 transition-transform duration-150 group-hover:translate-x-0.5">
                          Dossier →
                        </span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* ================================================================
            CHAPTER 03 · 3D FOIL SUPERLATIVE HONOURS DECK
            ================================================================ */}
        <section id="honours" className="scroll-mt-24">
          <DossierSectionLabel
            rightSlot={
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-neutral-400">
                Tilt foil · Tap plaque to flip for Top 3
              </span>
            }
          >
            03 · 2026 Collector Foil Honours
          </DossierSectionLabel>

          <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {awards.map((award) => (
              <FoilAwardCard
                key={award.id}
                award={award}
                onInspectRunner={handleInspectRunnerFromCard}
              />
            ))}
          </div>
        </section>

        {/* ================================================================
            CHAPTER 04 · CUMULATIVE TITLE RACE & NEW-RUNNER CALIBRATOR
            ================================================================ */}
        <section id="telemetry" className="scroll-mt-24 space-y-6">
          <DossierSectionLabel
            rightSlot={
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-cyan-300">
                Interactive Scrubbing Telemetry
              </span>
            }
          >
            04 · Title Race &amp; 2027 Benchmark Calibrator
          </DossierSectionLabel>

          <LeadPackTelemetryChart
            runners={runners}
            effectiveWeek={summary.effectiveWeek}
            focusedRunnerId={focusedTraceId}
            onFocusRunner={setFocusedTraceId}
          />

          {/* "WHAT IT TOOK IN 2026" — Built specifically for Waiting Room newcomers */}
          <SpotlightSurface
            accentRgb="34, 211, 238"
            className="overflow-hidden rounded-[24px] border border-white/[0.08] p-5 sm:p-7"
          >
            <div className="relative z-10 grid gap-6 lg:grid-cols-[1fr_1.25fr] lg:items-center">
              <div>
                <span className="font-mono text-[10px] font-bold uppercase tracking-[0.22em] text-cyan-300">
                  For 2027 Waiting Room Contenders
                </span>
                <h3 className="mt-1 text-xl font-black uppercase tracking-tight text-white sm:text-2xl">
                  What It Actually Took in 2026
                </h3>
                <p className="mt-1.5 text-xs leading-relaxed text-neutral-400 sm:text-sm">
                  Setting or adjusting your 2027 distance target? Select a 2026
                  finish tier to inspect the real weekly mileage and consistency
                  that earned it.
                </p>

                <div className="mt-4 flex flex-wrap gap-2">
                  {(
                    [
                      { id: "premier6", label: "Top 6 · Premier Cut" },
                      { id: "podium", label: "Top 3 · Podium" },
                      { id: "champion", label: "#1 · Champion" },
                      { id: "finisher", label: "100% Finisher" },
                    ] as const
                  ).map((tab) => {
                    const active = benchmarkPreset === tab.id;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setBenchmarkPreset(tab.id)}
                        className={`cursor-pointer rounded-full border px-3.5 py-1.5 font-mono text-[10.5px] font-bold uppercase tracking-[0.14em] transition-[background-color,color,border-color,transform] duration-150 active:scale-[0.96] ${
                          active
                            ? "border-white bg-white text-neutral-950 shadow-[0_6px_20px_rgba(255,255,255,0.22)]"
                            : "border-white/12 bg-white/[0.04] text-neutral-300 hover:border-white/25 hover:text-white"
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="rounded-[18px] border border-white/[0.08] bg-black/50 p-4 sm:p-5 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] pb-3">
                  <div>
                    <div
                      style={{ color: benchmarkMetrics.accentHex }}
                      className="font-mono text-[10px] font-black uppercase tracking-[0.18em]"
                    >
                      {benchmarkMetrics.headline}
                    </div>
                    <p className="mt-0.5 text-xs text-neutral-400">
                      {benchmarkMetrics.note}
                    </p>
                  </div>
                  <span className="rounded-full border border-white/10 bg-white/[0.05] px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-white">
                    Benchmark: {benchmarkMetrics.runnerName}
                  </span>
                </div>

                <div className="mt-3.5 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  <div className="reg-chrono-well p-3">
                    <div className="font-mono text-[9px] uppercase tracking-[0.16em] text-neutral-400">
                      Completion
                    </div>
                    <div
                      style={{ color: benchmarkMetrics.accentHex }}
                      className="mt-1 font-mono text-base font-black tabular-nums sm:text-lg"
                    >
                      {benchmarkMetrics.completion}
                    </div>
                  </div>
                  <div className="reg-chrono-well p-3">
                    <div className="font-mono text-[9px] uppercase tracking-[0.16em] text-neutral-400">
                      Weekly Pace
                    </div>
                    <div className="mt-1 font-mono text-base font-black text-white tabular-nums sm:text-lg">
                      {benchmarkMetrics.weeklyAvg}
                    </div>
                  </div>
                  <div className="reg-chrono-well p-3">
                    <div className="font-mono text-[9px] uppercase tracking-[0.16em] text-neutral-400">
                      Active Weeks
                    </div>
                    <div className="mt-1 font-mono text-base font-black text-white tabular-nums sm:text-lg">
                      {benchmarkMetrics.activeWeeks}
                    </div>
                  </div>
                  <div className="reg-chrono-well p-3">
                    <div className="font-mono text-[9px] uppercase tracking-[0.16em] text-neutral-400">
                      Peak Week
                    </div>
                    <div className="mt-1 font-mono text-base font-black text-white tabular-nums sm:text-lg">
                      {benchmarkMetrics.peakWeek}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </SpotlightSurface>
        </section>

        {/* ================================================================
            CHAPTER 05 · FULL 2026 STANDINGS LEDGER & EXPANDABLE DOSSIERS
            ================================================================ */}
        <section id="standings" className="scroll-mt-24">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex-1 min-w-[220px]">
              <DossierSectionLabel>
                05 · Complete 2026 Classification ({runners.length} Runners)
              </DossierSectionLabel>
            </div>

            {/* Sort Controls */}
            <div
              role="group"
              aria-label="Sort 2026 standings"
              className="flex flex-wrap items-center gap-1.5"
            >
              {(
                [
                  { id: "official", label: "Official %" },
                  { id: "volume", label: "Total KM" },
                  { id: "peak", label: "Peak Week" },
                  { id: "streak", label: "Streak" },
                ] as const
              ).map((opt) => {
                const active = sortMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setSortMode(opt.id)}
                    className={`cursor-pointer rounded-full border px-3 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.14em] transition-[background-color,color,border-color,transform] duration-150 active:scale-[0.96] ${
                      active
                        ? "border-[#d4af37]/60 bg-[#d4af37]/15 text-[#fde68a]"
                        : "border-white/10 bg-white/[0.03] text-neutral-400 hover:border-white/25 hover:text-white"
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mm-ledger-slab mt-5 overflow-hidden rounded-[22px] border border-white/[0.09]">
            {/* Table Header */}
            <div className="grid grid-cols-[40px_minmax(0,1fr)_82px_68px_24px] items-center gap-2 border-b border-white/[0.07] bg-black/45 px-4 py-3 font-mono text-[10px] font-bold uppercase tracking-[0.16em] text-neutral-500 sm:grid-cols-[54px_minmax(0,1.3fr)_130px_118px_104px_92px_28px] sm:gap-4 sm:px-6">
              <span>Pos</span>
              <span>Runner</span>
              <span className="hidden sm:block">2027 Status</span>
              <span className="text-right">Logged / Target</span>
              <span className="hidden text-right sm:block">Peak Wk</span>
              <span className="text-right">Contract</span>
              <span aria-hidden="true" />
            </div>

            <ul className="divide-y divide-white/[0.06]">
              {sortedRunners.map((r, idx) => {
                const isExpanded = expandedRunnerId === r.id;
                const isPremier = r.qualifiesPremier2027;
                const tierStyle = getDossierTier(r.yearlyKm);
                const showPremierCutlineAfter =
                  sortMode === "official" &&
                  r.rank === 6 &&
                  idx < sortedRunners.length - 1;

                return (
                  <React.Fragment key={r.id}>
                    <li id={`runner-2026-${r.id}`} className="relative">
                      {/* Left metallic rank edge bar */}
                      <span
                        aria-hidden="true"
                        style={{
                          backgroundColor:
                            r.rank === 1
                              ? "#f5d77a"
                              : r.rank === 2
                              ? "#e2e8f0"
                              : r.rank === 3
                              ? "#fdba74"
                              : isPremier
                              ? "rgba(212,175,55,0.55)"
                              : "transparent",
                        }}
                        className="pointer-events-none absolute inset-y-0 left-0 w-[2.5px]"
                      />

                      <button
                        type="button"
                        aria-expanded={isExpanded}
                        onClick={() =>
                          setExpandedRunnerId(isExpanded ? null : r.id)
                        }
                        className={`grid w-full cursor-pointer grid-cols-[40px_minmax(0,1fr)_82px_68px_24px] items-center gap-2 px-4 py-3.5 text-left transition-colors duration-150 sm:grid-cols-[54px_minmax(0,1.3fr)_130px_118px_104px_92px_28px] sm:gap-4 sm:px-6 sm:py-4 ${
                          isExpanded
                            ? "bg-white/[0.055]"
                            : "hover:bg-white/[0.03]"
                        }`}
                      >
                        {/* Rank */}
                        <span
                          style={{
                            color: isPremier ? "#f5d77a" : "#94a3b8",
                          }}
                          className="font-mono text-xs font-black tabular-nums sm:text-sm"
                        >
                          #{String(r.rank).padStart(2, "0")}
                        </span>

                        {/* Name + Tier Pill */}
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="truncate text-sm font-bold tracking-tight text-white sm:text-[15px]">
                              {r.name}
                            </span>
                            <span
                              className={`hidden shrink-0 rounded-full border px-2 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.14em] md:inline-flex ${tierStyle.badge}`}
                            >
                              {r.syndicateTier}
                            </span>
                          </div>
                          <div className="mt-0.5 truncate font-mono text-[10.5px] text-neutral-500">
                            {r.activeWeeksCount}/{summary.effectiveWeek} active wks
                            · {r.longestActiveStreak}w streak
                            {r.locked2027PledgeKm ? (
                              <span className="text-cyan-300 sm:hidden">
                                {" "}
                                · &apos;27 Locked
                              </span>
                            ) : null}
                          </div>
                        </div>

                        {/* 2027 Seed / Lock Status (Desktop) */}
                        <div className="hidden sm:block">
                          {r.locked2027PledgeKm ? (
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-2.5 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-[0.12em] text-cyan-200 tabular-nums">
                              <span className="h-1.5 w-1.5 rounded-full bg-cyan-300" />
                              &apos;27 · {r.locked2027PledgeKm.toLocaleString("en-IN")}k
                            </span>
                          ) : isPremier ? (
                            <span className="inline-flex items-center rounded-full border border-[#d4af37]/30 bg-[#d4af37]/10 px-2.5 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-[0.12em] text-[#fde68a]">
                              Premier Seed #{r.rank}
                            </span>
                          ) : (
                            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-neutral-500">
                              Season 2 Vet
                            </span>
                          )}
                        </div>

                        {/* Logged / Target KM */}
                        <div className="text-right tabular-nums">
                          <div className="font-mono text-xs font-bold text-white sm:text-sm">
                            {Math.round(r.yearlyKm).toLocaleString("en-IN")}
                            <span className="ml-0.5 text-[10px] font-normal text-neutral-400">
                              km
                            </span>
                          </div>
                          <div className="font-mono text-[10px] text-neutral-500">
                            of {r.annualTarget.toLocaleString("en-IN")}
                          </div>
                        </div>

                        {/* Peak Single Week (Desktop) */}
                        <div className="hidden text-right font-mono tabular-nums sm:block">
                          <div className="text-xs font-semibold text-neutral-200">
                            {r.bestWeekKm.toFixed(1)} km
                          </div>
                          <div className="text-[10px] text-neutral-500">
                            W{String(r.bestWeekNum).padStart(2, "0")}
                          </div>
                        </div>

                        {/* Completion % */}
                        <div className="text-right">
                          <span
                            className={`inline-block font-mono text-xs font-black tabular-nums sm:text-sm ${
                              r.completion >= 100
                                ? "text-emerald-300"
                                : isPremier
                                ? "text-[#fde68a]"
                                : "text-white"
                            }`}
                          >
                            {r.completion.toFixed(1)}%
                          </span>
                        </div>

                        {/* Expand Chevron */}
                        <span
                          aria-hidden="true"
                          className={`flex h-6 w-6 items-center justify-center rounded-full border border-white/10 bg-white/[0.04] font-mono text-xs text-neutral-400 transition-transform duration-200 ${
                            isExpanded ? "rotate-180 text-white" : ""
                          }`}
                        >
                          ▾
                        </span>
                      </button>

                      {/* EXPANDABLE SMOKED-GLASS RUNNER DOSSIER */}
                      <AnimatePresence initial={false}>
                        {isExpanded && (
                          <motion.div
                            key={`dossier-${r.id}`}
                            initial={
                              reduceMotion
                                ? { opacity: 1 }
                                : { opacity: 0, y: -6 }
                            }
                            animate={{ opacity: 1, y: 0 }}
                            exit={
                              reduceMotion
                                ? { opacity: 0 }
                                : { opacity: 0, y: -4 }
                            }
                            transition={{
                              duration: 0.2,
                              ease: [0.22, 1, 0.36, 1],
                            }}
                            className="border-t border-white/[0.06] bg-[#080a0f]/95 px-4 py-5 sm:px-6"
                          >
                            <div className="space-y-4">
                              <RunnerSparkMountain
                                runner={r}
                                effectiveWeek={summary.effectiveWeek}
                              />

                              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-5">
                                <div className="reg-chrono-well p-3">
                                  <div className="font-mono text-[9px] uppercase tracking-[0.16em] text-neutral-400">
                                    Avg Active Wk
                                  </div>
                                  <div className="mt-1 font-mono text-sm font-black text-white tabular-nums">
                                    {r.avgActiveWeekKm} km/wk
                                  </div>
                                  <div className="font-mono text-[10px] text-neutral-500">
                                    Quota: {r.weeklyTarget} km/wk
                                  </div>
                                </div>

                                <div className="reg-chrono-well p-3">
                                  <div className="font-mono text-[9px] uppercase tracking-[0.16em] text-neutral-400">
                                    Quota Weeks Hit
                                  </div>
                                  <div className="mt-1 font-mono text-sm font-black text-cyan-300 tabular-nums">
                                    {r.targetHitWeeksCount} weeks
                                  </div>
                                  <div className="font-mono text-[10px] text-neutral-500">
                                    Best run: {r.longestTargetStreak} in a row
                                  </div>
                                </div>

                                <div className="reg-chrono-well p-3">
                                  <div className="font-mono text-[9px] uppercase tracking-[0.16em] text-neutral-400">
                                    H1 vs H2 Split
                                  </div>
                                  <div className="mt-1 font-mono text-sm font-black text-white tabular-nums">
                                    {Math.round(r.firstHalfKm)} /{" "}
                                    {Math.round(r.secondHalfKm)} km
                                  </div>
                                  <div className="font-mono text-[10px] text-neutral-500">
                                    {r.secondHalfSharePct}% in back half
                                  </div>
                                </div>

                                <div className="reg-chrono-well p-3">
                                  <div className="font-mono text-[9px] uppercase tracking-[0.16em] text-neutral-400">
                                    Discipline Ledger
                                  </div>
                                  <div className="mt-1 font-mono text-sm font-black text-white tabular-nums">
                                    {r.zeroWeeks === 0
                                      ? "Clean Sheet"
                                      : `${r.zeroWeeks} zero wks`}
                                  </div>
                                  <div className="font-mono text-[10px] text-neutral-500">
                                    {r.mafiaFineInr > 0
                                      ? `₹${r.mafiaFineInr.toLocaleString("en-IN")} Mafia tax`
                                      : "₹0 fines"}
                                  </div>
                                </div>

                                <div className="reg-chrono-well col-span-2 flex flex-col justify-between p-3 sm:col-span-4 lg:col-span-1">
                                  <div className="font-mono text-[9px] uppercase tracking-[0.16em] text-neutral-400">
                                    Season 03 Trajectory
                                  </div>
                                  <div className="mt-1 font-mono text-sm font-black text-[#fde68a] tabular-nums">
                                    {r.locked2027PledgeKm
                                      ? `${r.locked2027PledgeKm.toLocaleString("en-IN")} km Oath`
                                      : isPremier
                                      ? `Premier Seat #${r.rank}`
                                      : "Challengers Eligible"}
                                  </div>
                                  <div className="font-mono text-[10px] text-neutral-500">
                                    {r.locked2027PledgeKm
                                      ? "Locked in 2027 Waiting Room"
                                      : "Awaiting 2027 lock-in"}
                                  </div>
                                </div>
                              </div>
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </li>

                    {/* GLOWING 24K PREMIER LEAGUE QUALIFICATION CUTLINE */}
                    {showPremierCutlineAfter && (
                      <li
                        aria-label="Premier League qualification cutline"
                        className="relative overflow-hidden border-y border-[#d4af37]/35 bg-gradient-to-r from-[#d4af37]/[0.04] via-[#d4af37]/[0.14] to-[#d4af37]/[0.04] px-4 py-2.5 text-center"
                      >
                        <span className="font-mono text-[10px] font-black uppercase tracking-[0.22em] text-[#fde68a]">
                          ▲ Top 6 Qualified for 2027 Opening-Day Premier League ·
                          #7+ Enter Challengers Call-Up Queue ▼
                        </span>
                      </li>
                    )}
                  </React.Fragment>
                );
              })}
            </ul>
          </div>
        </section>
          </>
        )}
      </main>
    </div>
  );
}
