"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  AwardMedalSvg,
  HeroInteractiveMedal,
  getAwardTheme,
  type MedalUnlockerItem,
} from "@/components/AwardMedal3D";
import NowPlaying from "@/components/NowPlaying";
import ShareButton from "@/components/ShareButton";
import SleekDropdown, { type SleekDropdownOption } from "@/components/SleekDropdown";
import { SpotlightSurface } from "@/components/KineticPrimitives";
import {
  SEASON_MILESTONE_CHALLENGES,
  SPLIT_CHALLENGES,
  type ChallengeDefinition,
  type ClubChallengesEvaluation,
  type RunnerChallengeSummary,
} from "@/lib/challenges2027";
import type { SeasonReserveSummary } from "@/lib/league2027";
import { motionTokens } from "@/lib/motion-tokens";

interface ChallengesClientProps {
  challenges: ClubChallengesEvaluation;
  reserve?: SeasonReserveSummary;
  currentWeek: number;
  penaltyFund: number;
}

const SWIPE_OFFSET_PX = 48;
const SWIPE_VELOCITY_PX = 360;

function getStreakProgressForChallenge(
  chId: string,
  runner: RunnerChallengeSummary | null,
  unbrokenProg?: { activeWeeksLogged: number; elapsedWeeks: number; isStillUnbroken: boolean } | null
): { label: string; current: number; target: number; subNote?: string } | null {
  if (!runner) return null;
  switch (chId) {
    case "double_tap":
      return {
        label: "Best target streak this split",
        current: Math.min(2, runner.bestTargetStreak),
        target: 2,
      };
    case "monthly_grinder":
      return {
        label: "Best target streak this split",
        current: Math.min(4, runner.bestTargetStreak),
        target: 4,
      };
    case "six_week_stride":
      return {
        label: "Best target streak this split",
        current: Math.min(6, runner.bestTargetStreak),
        target: 6,
      };
    case "iron_eight":
      return {
        label: "Best target streak this split",
        current: Math.min(8, runner.bestTargetStreak),
        target: 8,
      };
    case "centurion_split":
      return {
        label: "Target weeks hit this split",
        current: Math.min(12, runner.targetWeeksHit ?? 0),
        target: 12,
      };
    case "unbroken_52":
      if (!unbrokenProg) return null;
      return {
        label: "Non-zero weeks logged (>0 km)",
        current: Math.min(52, unbrokenProg.activeWeeksLogged),
        target: 52,
        subNote: unbrokenProg.isStillUnbroken
          ? `Still unbroken through Week ${unbrokenProg.elapsedWeeks}`
          : `${unbrokenProg.elapsedWeeks - unbrokenProg.activeWeeksLogged} zero-km week(s) logged this year`,
      };
    default:
      return null;
  }
}

export default function ChallengesClient({
  challenges,
  reserve,
  currentWeek,
  penaltyFund,
}: ChallengesClientProps) {
  const reduceMotion = useReducedMotion();
  const pedestalRef = useRef<HTMLElement>(null);

  const [selectedSplitId, setSelectedSplitId] = useState<1 | 2 | 3>(
    challenges.activeSplitId
  );
  const [selectedRunnerId, setSelectedRunnerId] = useState<string>("ALL");
  const [activeChallengeId, setActiveChallengeId] = useState<string>("centurion_split");
  const [isFlipped, setIsFlipped] = useState(false);
  const [slideDir, setSlideDir] = useState<1 | -1>(1);
  const [walletsOpen, setWalletsOpen] = useState(false);

  const splitEval = challenges.bySplit[selectedSplitId];
  const splitReserve = reserve?.bySplit[selectedSplitId];
  const isSettled = currentWeek > splitEval.split.playoffWeek;

  const isExclusiveFirstRace = useCallback((chId: string) => {
    return chId === "first_500" || chId === "first_1000" || chId === "first_1500";
  }, []);

  // Filter visible milestones: once a First-to-500/1000/1500 race is won, ONLY show it on that winner (and in All Club)
  const visibleMilestoneChallenges = useMemo<ChallengeDefinition[]>(() => {
    return SEASON_MILESTONE_CHALLENGES.filter((ch) => {
      if (!isExclusiveFirstRace(ch.id)) return true;
      if (selectedRunnerId === "ALL") return true;
      const w = challenges.milestoneWinners[ch.id];
      if (!w) return true; // Still open race for everyone until claimed!
      return w.runnerId === selectedRunnerId;
    });
  }, [challenges.milestoneWinners, isExclusiveFirstRace, selectedRunnerId]);

  // All challenges visible for the selected split + visible 52-week milestones
  const deckChallenges = useMemo<ChallengeDefinition[]>(() => {
    const splitFiltered = SPLIT_CHALLENGES.filter(
      (c) => !c.onlySplit || c.onlySplit === selectedSplitId
    );
    return [...splitFiltered, ...visibleMilestoneChallenges];
  }, [selectedSplitId, visibleMilestoneChallenges]);

  const streakShelf = useMemo(
    () => deckChallenges.filter((c) => c.category === "STREAK"),
    [deckChallenges]
  );
  const calendarShelf = useMemo(
    () => deckChallenges.filter((c) => c.category === "CALENDAR"),
    [deckChallenges]
  );
  const milestoneShelf = visibleMilestoneChallenges;

  // Ensure activeChallengeId stays valid if user switches out of Split 2 while viewing Monsoon Survival
  useEffect(() => {
    if (!deckChallenges.some((c) => c.id === activeChallengeId)) {
      setActiveChallengeId(deckChallenges[0]?.id ?? "double_tap");
      setIsFlipped(false);
    }
  }, [deckChallenges, activeChallengeId]);

  const activeIdx = Math.max(
    0,
    deckChallenges.findIndex((c) => c.id === activeChallengeId)
  );
  const activeChallenge = deckChallenges[activeIdx] ?? deckChallenges[0];
  const prevChallenge =
    deckChallenges[(activeIdx - 1 + deckChallenges.length) % deckChallenges.length];
  const nextChallenge =
    deckChallenges[(activeIdx + 1) % deckChallenges.length];

  const sortedSummaries = useMemo(
    () =>
      [...splitEval.summaries].sort((a, b) => {
        if (b.totalCashEarnedInr !== a.totalCashEarnedInr) {
          return b.totalCashEarnedInr - a.totalCashEarnedInr;
        }
        return b.unlocked.length - a.unlocked.length;
      }),
    [splitEval.summaries]
  );

  const selectedRunner: RunnerChallengeSummary | null =
    selectedRunnerId === "ALL"
      ? null
      : splitEval.byRunnerId[selectedRunnerId] ?? null;

  // Compute unlockers & earned status for any challenge ID
  const getChallengeStatus = useCallback(
    (ch: ChallengeDefinition): {
      unlockers: MedalUnlockerItem[];
      isUnlockedForView: boolean;
      runnerEntryDetail: string | null;
      aliveCount?: number;
      exclusiveWinner?: { name: string; weekCrossed: number } | null;
    } => {
      if (ch.id === "unbroken_52") {
        const winners = challenges.unbroken52Winners ?? [];
        const unlockers: MedalUnlockerItem[] = winners.map((w) => ({
          runnerId: w.runnerId,
          name: w.name,
          whenLabel: "52/52 wks",
          detail: `52/52 weeks · ${Math.round(w.yearlyKm).toLocaleString("en-IN")} km`,
        }));
        const aliveCount = Object.values(
          challenges.unbrokenProgressByRunnerId ?? {}
        ).filter((p) => p.isStillUnbroken && p.activeWeeksLogged > 0).length;
        const isRunnerMatch =
          selectedRunner != null &&
          winners.some((w) => w.runnerId === selectedRunner.runnerId);
        return {
          unlockers,
          isUnlockedForView: selectedRunner ? isRunnerMatch : winners.length > 0,
          runnerEntryDetail: isRunnerMatch ? "52/52 non-zero weeks completed" : null,
          aliveCount,
        };
      }

      if (ch.category === "MILESTONE") {
        const w = challenges.milestoneWinners[ch.id];
        const unlockers: MedalUnlockerItem[] = w
          ? [
              {
                runnerId: w.runnerId,
                name: w.name,
                whenLabel: `Wk ${w.weekCrossed}`,
                detail: `1st to reach in Week ${w.weekCrossed} (${Math.round(
                  w.km
                ).toLocaleString("en-IN")} km YTD)`,
              },
            ]
          : [];
        const isRunnerMatch =
          selectedRunner != null && w != null && w.runnerId === selectedRunner.runnerId;
        return {
          unlockers,
          isUnlockedForView: selectedRunner ? isRunnerMatch : Boolean(w),
          runnerEntryDetail:
            isRunnerMatch && w
              ? `Won 1st in club in Week ${w.weekCrossed} (permanently claimed)`
              : null,
          exclusiveWinner: w ? { name: w.name, weekCrossed: w.weekCrossed } : null,
        };
      }

      const unlockers: MedalUnlockerItem[] = [];
      for (const r of splitEval.summaries) {
        const entry = r.unlocked.find((u) => u.challengeId === ch.id);
        if (entry) {
          const wkMatch = entry.detail.match(/Wk\s+(\d+)/i);
          const wkNum = entry.weekAchieved ?? (wkMatch ? Number(wkMatch[1]) : null);
          const whenLabel =
            wkNum != null
              ? `Wk ${wkNum}`
              : ch.id === "birthday_miles"
              ? "Birthday"
              : "Earned";
          unlockers.push({
            runnerId: r.runnerId,
            name: r.name,
            whenLabel,
            detail: entry.detail,
          });
        }
      }

      const personalEntry = selectedRunner
        ? selectedRunner.unlocked.find((u) => u.challengeId === ch.id) ?? null
        : null;

      return {
        unlockers,
        isUnlockedForView: selectedRunner ? Boolean(personalEntry) : unlockers.length > 0,
        runnerEntryDetail: personalEntry?.detail ?? null,
      };
    },
    [
      challenges.milestoneWinners,
      challenges.unbroken52Winners,
      challenges.unbrokenProgressByRunnerId,
      selectedRunner,
      splitEval.summaries,
    ]
  );

  const activeStatus = getChallengeStatus(activeChallenge);
  const activeTheme = getAwardTheme(activeChallenge.id);
  const selectedUnbrokenProg = selectedRunner
    ? challenges.unbrokenProgressByRunnerId?.[selectedRunner.runnerId] ?? null
    : null;
  const runnerProgress = getStreakProgressForChallenge(
    activeChallenge.id,
    selectedRunner,
    selectedUnbrokenProg
  );

  const stepMedal = useCallback(
    (delta: 1 | -1) => {
      if (deckChallenges.length <= 1) return;
      setSlideDir(delta);
      setIsFlipped(false);
      const nextIdx =
        (activeIdx + delta + deckChallenges.length) % deckChallenges.length;
      setActiveChallengeId(deckChallenges[nextIdx].id);
    },
    [activeIdx, deckChallenges]
  );

  // Keyboard navigation (ArrowLeft / ArrowRight)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        stepMedal(-1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        stepMedal(1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [stepMedal]);

  const selectShelfChallenge = (chId: string) => {
    if (chId === activeChallengeId) {
      setIsFlipped((f) => !f);
    } else {
      const targetIdx = deckChallenges.findIndex((c) => c.id === chId);
      setSlideDir(targetIdx >= activeIdx ? 1 : -1);
      setActiveChallengeId(chId);
      setIsFlipped(false);
    }
    pedestalRef.current?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "nearest" });
  };

  const totalUnlockedInSplit = splitEval.summaries.reduce(
    (s, r) => s + r.unlocked.length,
    0
  );

  const splitDropdownOptions = useMemo<SleekDropdownOption<1 | 2 | 3>[]>(
    () =>
      ([1, 2, 3] as const).map((id) => {
        const sp = challenges.bySplit[id].split;
        const isLive = challenges.activeSplitId === id;
        return {
          value: id,
          label: `Split 0${id}`,
          sublabel: sp.months,
          dotColor: isLive ? "#10b981" : undefined,
          badge: isLive ? "Live" : undefined,
        };
      }),
    [challenges.activeSplitId, challenges.bySplit]
  );

  const runnerSeasonAwardsCount = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const w of Object.values(challenges.milestoneWinners)) {
      if (w) counts[w.runnerId] = (counts[w.runnerId] ?? 0) + 1;
    }
    for (const u of challenges.unbroken52Winners ?? []) {
      counts[u.runnerId] = (counts[u.runnerId] ?? 0) + 1;
    }
    return counts;
  }, [challenges.milestoneWinners, challenges.unbroken52Winners]);

  const totalSeasonAwardsClaimed =
    Object.values(challenges.milestoneWinners).filter(Boolean).length +
    (challenges.unbroken52Winners?.length ?? 0);

  const runnerDropdownOptions = useMemo<SleekDropdownOption<string>[]>(
    () => [
      {
        value: "ALL",
        label: "All Club",
        badge: `${totalUnlockedInSplit + totalSeasonAwardsClaimed}`,
      },
      ...sortedSummaries.map((r) => {
        const count = r.unlocked.length + (runnerSeasonAwardsCount[r.runnerId] ?? 0);
        return {
          value: r.runnerId,
          label: r.name,
          badge: count > 0 ? `${count}` : undefined,
        };
      }),
    ],
    [
      runnerSeasonAwardsCount,
      sortedSummaries,
      totalSeasonAwardsClaimed,
      totalUnlockedInSplit,
    ]
  );

  const activeBountyLabel =
    activeChallenge.cashInr > 0
      ? `+₹${activeChallenge.cashInr}`
      : activeChallenge.id === "giant_killer"
      ? "Playoff +₹250"
      : "Honour Award";

  const activeStampLabel = isExclusiveFirstRace(activeChallenge.id)
    ? activeStatus.exclusiveWinner
      ? "1st in Club · Closed"
      : "1st Runner Only"
    : activeChallenge.id === "unbroken_52"
    ? "52/52 Weeks · Zero Miss"
    : `Split 0${selectedSplitId} · ${splitEval.split.months}`;

  const renderShelfButton = (ch: ChallengeDefinition) => {
    const st = getChallengeStatus(ch);
    const theme = getAwardTheme(ch.id);
    const isCurrent = ch.id === activeChallenge.id;
    const rewardText =
      ch.cashInr > 0
        ? `+₹${ch.cashInr}`
        : ch.id === "giant_killer"
        ? "+₹250*"
        : "Badge";

    return (
      <button
        key={ch.id}
        type="button"
        onClick={() => selectShelfChallenge(ch.id)}
        className={`group relative flex cursor-pointer flex-col items-center rounded-2xl border p-3.5 text-center transition-[border-color,background-color,transform,box-shadow] duration-200 active:scale-[0.97] sm:p-4 ${
          isCurrent
            ? "border-white/25 bg-white/[0.055] shadow-[inset_0_1px_0_rgba(255,255,255,0.16),0_16px_36px_-12px_rgba(0,0,0,0.8)]"
            : "border-white/[0.07] bg-white/[0.02] hover:border-white/15 hover:bg-white/[0.04]"
        }`}
      >
        {isCurrent && (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-6 top-0 h-[1.5px] rounded-full"
            style={{ backgroundColor: st.isUnlockedForView ? theme.auraHex : "#94a3b8" }}
          />
        )}

        <div className="relative h-20 w-20 transition-transform duration-200 group-hover:-translate-y-0.5 sm:h-24 sm:w-24">
          {st.isUnlockedForView && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-2 rounded-full blur-xl opacity-35"
              style={{ backgroundColor: theme.auraHex }}
            />
          )}
          <AwardMedalSvg challengeId={ch.id} unlocked={st.isUnlockedForView} />
        </div>

        <span className="mt-2.5 line-clamp-1 text-xs font-semibold tracking-tight text-white sm:text-[13px]">
          {ch.title}
        </span>

        <span className="mt-0.5 line-clamp-1 text-[11px] text-[#8a8f98]">
          {ch.subtitle}
        </span>

        <div className="mt-2.5 flex items-center justify-center gap-1.5 text-[10.5px] tabular-nums">
          <span
            className={`rounded-full border px-2 py-0.5 font-medium ${
              st.isUnlockedForView
                ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                : "border-white/[0.08] bg-white/[0.03] text-[#8a8f98]"
            }`}
          >
            {rewardText}
          </span>
          <span className="text-[#62666d]">·</span>
          <span
            className={
              st.unlockers.length > 0 ? "font-medium text-[#d0d6e0]" : "text-[#62666d]"
            }
          >
            {ch.id === "unbroken_52"
              ? st.unlockers.length > 0
                ? `${st.unlockers.length} earned`
                : st.aliveCount && st.aliveCount > 0
                ? `${st.aliveCount} on pace`
                : "52/52 wks"
              : ch.category === "MILESTONE"
              ? st.exclusiveWinner
                ? `Won: ${st.exclusiveWinner.name} (W${st.exclusiveWinner.weekCrossed})`
                : "Open race"
              : `${st.unlockers.length} earned`}
          </span>
        </div>
      </button>
    );
  };

  return (
    <main className="relative min-h-screen overflow-x-hidden bg-[#08090b] pb-[calc(5.5rem+env(safe-area-inset-bottom))] text-[#f7f8f8] selection:bg-white/20 sm:pb-24">
      {/* Dynamic Apple-Fitness Ambient Room Glow (reacts to active medal's metal/enamel color) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 transition-opacity duration-700"
        style={{
          background: `radial-gradient(680px circle at 50% 24%, rgba(${
            activeStatus.isUnlockedForView ? activeTheme.auraRgb : "148, 163, 184"
          }, ${activeStatus.isUnlockedForView ? "0.14" : "0.06"}), transparent 70%)`,
        }}
      />

      <div className="relative z-10 mx-auto max-w-[1220px] px-4 pt-6 sm:px-8 sm:pt-9">
        {/* ── 1. CLEAN BROADCAST HEADER ── */}
        <header className="flex flex-col gap-4 border-b border-white/[0.08] pb-6 md:flex-row md:items-end md:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#8a8f98]">
              <span className="inline-flex items-center gap-1.5 font-medium text-[#d0d6e0]">
                <span
                  aria-hidden="true"
                  className="h-2 w-2 rounded-full transition-colors duration-500"
                  style={{ backgroundColor: activeTheme.auraHex }}
                />
                Season 03
              </span>
              <span className="text-[#62666d]">·</span>
              <span className="tabular-nums">Updated through Wk {currentWeek}</span>
              <span className="text-[#62666d]">·</span>
              <span>
                Deadline{" "}
                <span className="font-medium text-amber-200 underline decoration-amber-400/60 underline-offset-2">
                  {splitEval.split.auditDateLabel}
                </span>
              </span>
            </div>

            <h1 className="mt-2 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
              Awards &amp; Streaks
            </h1>
            <p className="mt-1 max-w-xl text-xs leading-relaxed text-[#8a8f98] sm:text-sm">
              Swipe across awards or tap any medal to flip it and inspect who unlocked it. Badges unlock at every step; each split pays your highest streak tier.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <ShareButton
              title="Mileage Mafia · 2027 Awards & Streaks"
              text={`Mileage Mafia Split 0${selectedSplitId} Awards — ${totalUnlockedInSplit} medals unlocked`}
            />
            <Link
              href="/pot"
              className="inline-flex min-h-[38px] items-center rounded-xl border border-white/[0.1] bg-white/[0.03] px-3.5 py-1.5 text-xs font-medium text-[#d0d6e0] transition-[background-color,border-color,transform] duration-150 hover:border-white/20 hover:bg-white/[0.07] hover:text-white active:scale-[0.96]"
            >
              Pot &amp; Fines
            </Link>
            <Link
              href="/rules"
              className="inline-flex min-h-[38px] items-center rounded-xl border border-white/[0.1] bg-white/[0.03] px-3.5 py-1.5 text-xs font-medium text-[#d0d6e0] transition-[background-color,border-color,transform] duration-150 hover:border-white/20 hover:bg-white/[0.07] hover:text-white active:scale-[0.96]"
            >
              Rulebook
            </Link>
            <Link
              href="/leaderboard"
              className="inline-flex min-h-[38px] items-center rounded-xl bg-white px-4 py-1.5 text-xs font-semibold text-neutral-950 transition-[background-color,transform] duration-150 hover:bg-neutral-200 active:scale-[0.96]"
            >
              ← Standings
            </Link>
          </div>
        </header>

        {/* ── 2. MINIMAL SLEEK DROPDOWNS: SPLIT + RUNNER COLLECTION ── */}
        <section className="mt-5 flex flex-wrap items-center justify-between gap-2.5">
          <SleekDropdown<1 | 2 | 3>
            value={selectedSplitId}
            onChange={(id) => {
              setSelectedSplitId(id);
              setIsFlipped(false);
            }}
            options={splitDropdownOptions}
            prefixLabel="Split"
            ariaLabel="Select season split"
            align="left"
            minMenuWidthPx={230}
          />

          <SleekDropdown<string>
            value={selectedRunnerId}
            onChange={(id) => setSelectedRunnerId(id)}
            options={runnerDropdownOptions}
            prefixLabel="Runner"
            ariaLabel="Filter awards by runner"
            align="right"
            minMenuWidthPx={220}
          />
        </section>

        {/* ── 3. APPLE WATCH HERO SPOTLIGHT PEDESTAL (SWIPE + 3D FLIP) ── */}
        <SpotlightSurface
          as="section"
          accentRgb={
            activeStatus.isUnlockedForView ? activeTheme.auraRgb : "148, 163, 184"
          }
          radiusPx={380}
          className="mt-5 overflow-hidden rounded-3xl border border-white/[0.08] bg-gradient-to-b from-white/[0.03] to-transparent"
        >
          <div ref={pedestalRef as React.RefObject<HTMLDivElement>} className="relative px-4 py-7 sm:px-8 sm:py-9">
            {/* Top Bar Inside Pedestal: Position Counter + Flip Action */}
            <div className="flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-mono text-[11px] font-medium tabular-nums text-[#8a8f98]">
                  {String(activeIdx + 1).padStart(2, "0")} /{" "}
                  {String(deckChallenges.length).padStart(2, "0")}
                </span>
                <span className="text-[#62666d]">·</span>
                <span className="text-[11px] text-[#8a8f98]">
                  {activeTheme.metalName}
                </span>
              </div>

              <button
                type="button"
                onClick={() => setIsFlipped((f) => !f)}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/12 bg-white/[0.05] px-3 py-1.5 text-xs font-medium text-white transition-[background-color,border-color,transform] duration-150 hover:border-white/25 hover:bg-white/[0.1] active:scale-[0.96]"
              >
                <svg
                  width="13"
                  height="13"
                  viewBox="0 0 16 16"
                  fill="none"
                  aria-hidden="true"
                  className={`transition-transform duration-300 ${
                    isFlipped ? "rotate-180" : ""
                  }`}
                >
                  <path
                    d="M2.5 8a5.5 5.5 0 0 1 9.39-3.89L13.5 5.7M13.5 2.5v3.2h-3.2M13.5 8a5.5 5.5 0 0 1-9.39 3.89L2.5 10.3M2.5 13.5v-3.2h3.2"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                <span>{isFlipped ? "Show Medal Front" : "Flip for Unlocked"}</span>
              </button>
            </div>

            {/* Swipeable Carousel Stage with Left/Right Peek Medals */}
            <div className="relative mt-4 flex items-center justify-center">
              {/* Left Prev Button + Peek Medal (Desktop & Tablet) */}
              <button
                type="button"
                onClick={() => stepMedal(-1)}
                aria-label={`Previous award: ${prevChallenge.title}`}
                className="group absolute left-0 z-20 flex cursor-pointer items-center gap-2 rounded-2xl p-2 text-left transition-[opacity,transform] duration-150 hover:opacity-100 active:scale-[0.96] sm:left-2"
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-black/50 text-neutral-300 backdrop-blur-md transition-colors group-hover:border-white/25 group-hover:text-white">
                  ←
                </span>
                <div className="pointer-events-none hidden h-20 w-20 opacity-35 transition-[opacity,transform] duration-200 group-hover:scale-105 group-hover:opacity-65 md:block">
                  <AwardMedalSvg
                    challengeId={prevChallenge.id}
                    unlocked={getChallengeStatus(prevChallenge).isUnlockedForView}
                  />
                </div>
              </button>

              {/* Center Draggable / Swipeable 3D Medallion */}
              <motion.div
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.22}
                onDragEnd={(_, info) => {
                  if (
                    info.offset.x <= -SWIPE_OFFSET_PX ||
                    info.velocity.x <= -SWIPE_VELOCITY_PX
                  ) {
                    stepMedal(1);
                  } else if (
                    info.offset.x >= SWIPE_OFFSET_PX ||
                    info.velocity.x >= SWIPE_VELOCITY_PX
                  ) {
                    stepMedal(-1);
                  }
                }}
                className="w-full max-w-[340px] touch-pan-y"
              >
                <AnimatePresence mode="wait" initial={false}>
                  <motion.div
                    key={`${selectedSplitId}-${activeChallenge.id}`}
                    initial={
                      reduceMotion
                        ? false
                        : { opacity: 0, x: slideDir * 36, scale: 0.92 }
                    }
                    animate={{ opacity: 1, x: 0, scale: 1 }}
                    exit={
                      reduceMotion
                        ? { opacity: 0 }
                        : { opacity: 0, x: slideDir * -28, scale: 0.95 }
                    }
                    transition={
                      reduceMotion
                        ? { duration: 0 }
                        : { duration: motionTokens.duration.normal, ease: motionTokens.easing.smooth }
                    }
                  >
                    <HeroInteractiveMedal
                      challengeId={activeChallenge.id}
                      title={activeChallenge.title}
                      bountyLabel={activeBountyLabel}
                      stampLabel={activeStampLabel}
                      unlocked={activeStatus.isUnlockedForView}
                      flipped={isFlipped}
                      onToggleFlip={() => setIsFlipped((f) => !f)}
                      unlockers={activeStatus.unlockers}
                      onSelectRunner={(rId) => {
                        setSelectedRunnerId(rId);
                        setIsFlipped(false);
                      }}
                    />
                  </motion.div>
                </AnimatePresence>
              </motion.div>

              {/* Right Next Peek Medal + Button */}
              <button
                type="button"
                onClick={() => stepMedal(1)}
                aria-label={`Next award: ${nextChallenge.title}`}
                className="group absolute right-0 z-20 flex cursor-pointer items-center gap-2 rounded-2xl p-2 text-right transition-[opacity,transform] duration-150 hover:opacity-100 active:scale-[0.96] sm:right-2"
              >
                <div className="pointer-events-none hidden h-20 w-20 opacity-35 transition-[opacity,transform] duration-200 group-hover:scale-105 group-hover:opacity-65 md:block">
                  <AwardMedalSvg
                    challengeId={nextChallenge.id}
                    unlocked={getChallengeStatus(nextChallenge).isUnlockedForView}
                  />
                </div>
                <span className="flex h-9 w-9 items-center justify-center rounded-full border border-white/10 bg-black/50 text-neutral-300 backdrop-blur-md transition-colors group-hover:border-white/25 group-hover:text-white">
                  →
                </span>
              </button>
            </div>

            {/* Active Medal Details & Unlocked Pills Below Pedestal */}
            <div className="mx-auto mt-6 max-w-xl text-center">
              <div className="flex flex-wrap items-center justify-center gap-2">
                <span
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${
                    activeStatus.isUnlockedForView
                      ? "border-emerald-500/30 bg-emerald-500/12 text-emerald-300"
                      : "border-white/10 bg-white/[0.04] text-[#8a8f98]"
                  }`}
                >
                  {isExclusiveFirstRace(activeChallenge.id)
                    ? activeStatus.exclusiveWinner
                      ? `Won by ${activeStatus.exclusiveWinner.name} · Wk ${activeStatus.exclusiveWinner.weekCrossed} (Closed)`
                      : "Open Race · 1st Runner Wins"
                    : selectedRunner
                    ? activeStatus.isUnlockedForView
                      ? `Earned by ${selectedRunner.name} ✓`
                      : `Locked for ${selectedRunner.name}`
                    : activeStatus.unlockers.length > 0
                    ? `Unlocked by ${activeStatus.unlockers.length} ${
                        activeStatus.unlockers.length === 1 ? "runner" : "runners"
                      }`
                    : "Unclaimed so far"}
                </span>

                <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[11px] font-medium tabular-nums text-white">
                  {activeBountyLabel}
                </span>

                <span className="rounded-full border border-white/[0.07] bg-white/[0.02] px-2.5 py-0.5 text-[11px] text-[#8a8f98]">
                  {activeChallenge.cadenceLabel}
                </span>
              </div>

              <h2 className="mt-3 text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                {activeChallenge.title}
              </h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[#8a8f98] sm:text-sm">
                {activeChallenge.criteria}
              </p>

              {/* Selected Runner Personal Progress Meter */}
              {selectedRunner && (
                <div className="mx-auto mt-4 max-w-md rounded-2xl border border-white/[0.08] bg-black/40 px-4 py-3 text-left">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-white">
                      {selectedRunner.name}&apos;s Split 0{selectedSplitId} Status
                    </span>
                    <Link
                      href={`/runners/${encodeURIComponent(selectedRunner.name)}`}
                      className="text-[11px] font-medium text-[#8a8f98] transition-colors hover:text-white"
                    >
                      Open Dossier →
                    </Link>
                  </div>

                  {activeStatus.runnerEntryDetail ? (
                    <p className="mt-1 text-xs text-emerald-300">
                      ✓ {activeStatus.runnerEntryDetail}
                    </p>
                  ) : runnerProgress ? (
                    <div className="mt-2">
                      <div className="flex items-center justify-between text-[11px] tabular-nums text-[#8a8f98]">
                        <span>{runnerProgress.label}</span>
                        <span className="font-medium text-white">
                          {runnerProgress.current} / {runnerProgress.target} wks
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
                        <div
                          className="h-full rounded-full transition-[width] duration-300 ease-out"
                          style={{
                            width: `${Math.round(
                              (runnerProgress.current / runnerProgress.target) * 100
                            )}%`,
                            backgroundColor: activeTheme.auraHex,
                          }}
                        />
                      </div>
                      {runnerProgress.subNote && (
                        <p className="mt-1.5 text-[11px] text-[#8a8f98]">
                          {runnerProgress.subNote}
                        </p>
                      )}
                    </div>
                  ) : (
                    <p className="mt-1 text-xs text-[#8a8f98]">
                      Not yet unlocked in Split 0{selectedSplitId}.
                    </p>
                  )}
                </div>
              )}

              {/* Subtle Hint + Carousel Dots */}
              <p className="mt-4 text-[11px] text-[#62666d]">
                Tap medal to rotate 180° · Swipe left or right to browse
              </p>

              <div
                role="tablist"
                aria-label="Awards carousel dots"
                className="mt-3 flex items-center justify-center gap-1.5"
              >
                {deckChallenges.map((ch, idx) => {
                  const selected = idx === activeIdx;
                  const unlocked = getChallengeStatus(ch).isUnlockedForView;
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      aria-label={`Inspect ${ch.title}`}
                      aria-selected={selected}
                      onClick={() => {
                        setSlideDir(idx >= activeIdx ? 1 : -1);
                        setActiveChallengeId(ch.id);
                        setIsFlipped(false);
                      }}
                      className={`h-1.5 cursor-pointer rounded-full transition-[width,background-color] duration-200 ${
                        selected
                          ? "w-6 bg-white"
                          : unlocked
                          ? "w-1.5 bg-emerald-400/60 hover:bg-emerald-300"
                          : "w-1.5 bg-white/20 hover:bg-white/40"
                      }`}
                    />
                  );
                })}
              </div>
            </div>
          </div>
        </SpotlightSurface>

        {/* ── 4. APPLE FITNESS 3-SHELF TROPHY CASE ── */}
        <div className="mt-9 space-y-8">
          {/* Shelf 1: Split Streak Ladder */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2 px-0.5">
              <div>
                <h2 className="text-base font-semibold tracking-tight text-white">
                  Split 0{selectedSplitId} Streak Ladder
                </h2>
                <p className="text-xs text-[#8a8f98]">
                  Resets every split · Badges unlock at every rung, highest cash tier pays on Deadline Day
                </p>
              </div>
              <span className="font-mono text-[11px] tabular-nums text-[#8a8f98]">
                ₹150 → ₹200 → ₹300 → ₹400
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
              {streakShelf.map(renderShelfButton)}
            </div>
          </section>

          {/* Shelf 2: Calendar & Playoff Honours */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2 px-0.5">
              <div>
                <h2 className="text-base font-semibold tracking-tight text-white">
                  Special &amp; Playoff Honours
                </h2>
                <p className="text-xs text-[#8a8f98]">
                  Birthday runs, July monsoon grit, and Playoff Week upsets
                </p>
              </div>
              <span className="font-mono text-[11px] text-[#8a8f98]">
                {calendarShelf.length} awards in Split 0{selectedSplitId}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {calendarShelf.map(renderShelfButton)}
            </div>
          </section>

          {/* Shelf 3: 52-Week Season Honours & Milestone Races */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2 px-0.5">
              <div>
                <h2 className="text-base font-semibold tracking-tight text-white">
                  52-Week Season Honours &amp; Milestone Races
                </h2>
                <p className="text-xs text-[#8a8f98]">
                  First to 500 / 1,000 / 1,500 km YTD plus the ultra-rare 52-week zero-miss honour
                </p>
              </div>
              <span className="font-mono text-[11px] tabular-nums text-[#8a8f98]">
                ₹1,100 purse + Ultra-Rare 52/52
              </span>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {milestoneShelf.map(renderShelfButton)}
            </div>
          </section>
        </div>

        {/* ── 5. COLLAPSIBLE SPLIT SETTLEMENT & RUNNER WALLETS ── */}
        <section className="mt-10 overflow-hidden rounded-2xl border border-white/[0.08] bg-white/[0.02]">
          <button
            type="button"
            onClick={() => setWalletsOpen((o) => !o)}
            aria-expanded={walletsOpen}
            className="flex w-full cursor-pointer flex-wrap items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-white/[0.025]"
          >
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-semibold text-white">
                  Split 0{selectedSplitId} Settlement &amp; Runner Wallets
                </h2>
                <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10.5px] text-[#8a8f98]">
                  {isSettled ? "Settled" : "70/30 Split Reserve"}
                </span>
              </div>
              <p className="mt-0.5 text-xs tabular-nums text-[#8a8f98]">
                Bounties:{" "}
                <strong className="font-medium text-emerald-300">
                  ₹{splitEval.totalBountiesEarnedInr.toLocaleString("en-IN")}
                </strong>{" "}
                · Split fines:{" "}
                <strong className="font-medium text-rose-300">
                  ₹{splitEval.totalSplitFinesInr.toLocaleString("en-IN")}
                </strong>{" "}
                · Year-End Vault (30%+):{" "}
                <strong className="font-medium text-amber-200">
                  ₹{penaltyFund.toLocaleString("en-IN")}
                </strong>
                {splitReserve && splitReserve.isSettled && splitReserve.payoutScale < 1
                  ? ` · Pro-rated (${Math.round(splitReserve.payoutScale * 100)}%)`
                  : ""}
              </p>
            </div>

            <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-medium text-[#d0d6e0]">
              <span>{walletsOpen ? "Hide Wallets" : "View Wallets"}</span>
              <span
                aria-hidden="true"
                className={`transition-transform duration-200 ${
                  walletsOpen ? "rotate-180" : ""
                }`}
              >
                ↓
              </span>
            </span>
          </button>

          <AnimatePresence initial={false}>
            {walletsOpen && (
              <motion.div
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: motionTokens.duration.fast, ease: "easeOut" }}
                className="border-t border-white/[0.07]"
              >
                {/* Mobile Rows */}
                <div className="divide-y divide-white/[0.06] md:hidden">
                  {sortedSummaries.map((r) => (
                    <div
                      key={`mob-w-${r.runnerId}`}
                      onClick={() => setSelectedRunnerId(r.runnerId)}
                      className="cursor-pointer p-4 transition-colors active:bg-white/[0.04]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-white">{r.name}</span>
                        <span
                          className={`text-sm font-semibold tabular-nums ${
                            r.netWalletInr >= 0 ? "text-emerald-300" : "text-rose-300"
                          }`}
                        >
                          {r.netWalletInr >= 0 ? "+" : "−"}₹
                          {Math.abs(r.netWalletInr).toLocaleString("en-IN")}
                        </span>
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs tabular-nums text-[#8a8f98]">
                        <span>Target streak: {r.currentTargetStreak}w (best {r.bestTargetStreak}w)</span>
                        <span>·</span>
                        <span>Target wks: {r.targetWeeksHit}</span>
                        <span>·</span>
                        <span>{r.unlocked.length} medals</span>
                      </div>
                    </div>
                  ))}
                </div>

                {/* Desktop Table */}
                <div className="hidden overflow-x-auto md:block">
                  <table className="w-full min-w-[720px] border-collapse text-left">
                    <thead>
                      <tr className="border-b border-white/[0.07] bg-white/[0.015] text-[11px] font-medium text-[#8a8f98]">
                        <th className="py-3 pl-5 pr-3">Runner</th>
                        <th className="py-3 px-3 text-right">Target Streak</th>
                        <th className="py-3 px-3 text-right">Target Wks Hit</th>
                        <th className="py-3 px-3 text-right">Medals</th>
                        <th className="py-3 px-3 text-right">Streak Cash</th>
                        <th className="py-3 px-3 text-right">Split Fines</th>
                        <th className="py-3 pl-3 pr-5 text-right">Net</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.05] text-sm tabular-nums">
                      {sortedSummaries.map((r) => {
                        const selected = selectedRunnerId === r.runnerId;
                        return (
                          <tr
                            key={r.runnerId}
                            onClick={() =>
                              setSelectedRunnerId(selected ? "ALL" : r.runnerId)
                            }
                            className={`cursor-pointer transition-colors ${
                              selected ? "bg-white/[0.06]" : "hover:bg-white/[0.03]"
                            }`}
                          >
                            <td className="py-3 pl-5 pr-3 font-medium text-white">
                              {r.name}
                            </td>
                            <td className="py-3 px-3 text-right text-[#d0d6e0]">
                              {r.currentTargetStreak}w{" "}
                              <span className="text-xs text-[#62666d]">
                                (best {r.bestTargetStreak})
                              </span>
                            </td>
                            <td className="py-3 px-3 text-right text-[#d0d6e0]">
                              {r.targetWeeksHit}
                            </td>
                            <td className="py-3 px-3 text-right font-medium text-white">
                              {r.unlocked.length}
                            </td>
                            <td className="py-3 px-3 text-right font-medium text-emerald-300">
                              {r.totalCashEarnedInr > 0
                                ? `+₹${r.totalCashEarnedInr.toLocaleString("en-IN")}`
                                : "—"}
                            </td>
                            <td className="py-3 px-3 text-right text-rose-300">
                              {r.finesOwedInr > 0
                                ? `−₹${r.finesOwedInr.toLocaleString("en-IN")}`
                                : "—"}
                            </td>
                            <td
                              className={`py-3 pl-3 pr-5 text-right font-semibold ${
                                r.netWalletInr >= 0 ? "text-emerald-300" : "text-rose-300"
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
              </motion.div>
            )}
          </AnimatePresence>
        </section>
      </div>

      {/* Desktop-only Floating Music Pill (mobile uses AudioRoot's global pill) */}
      <div className="pointer-events-none fixed bottom-6 right-6 z-[90] hidden sm:block">
        <div className="pointer-events-auto rounded-full border border-white/10 bg-black/70 p-1 shadow-2xl backdrop-blur-xl transition-colors hover:border-white/20">
          <NowPlaying />
        </div>
      </div>
    </main>
  );
}
