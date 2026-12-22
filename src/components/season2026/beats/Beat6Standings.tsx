"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { motionTokens } from "@/lib/motion-tokens";
import type { Runner2026Record } from "@/lib/snapshot2026";
import { KineticWords } from "../KineticWords";
import WeeklyBars from "../WeeklyBars";
import { getRunnerAura } from "../runnerAura";

type SortMode = "official" | "volume" | "peak" | "streak";

function formatKm(km: number): string {
  const rounded = Number(km.toFixed(1));
  return Number.isInteger(rounded)
    ? Math.round(rounded).toLocaleString("en-IN")
    : rounded.toLocaleString("en-IN", {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      });
}

function LiquidSparkBars({
  runner,
  effectiveWeek,
  accentHex,
}: {
  runner: Runner2026Record;
  effectiveWeek: number;
  accentHex: string;
}) {
  return (
    <div className="rounded-[16px] border border-white/10 bg-black/30 p-3">
      <div className="mb-2 flex items-center justify-between text-[11px] font-medium text-white/60">
        <span>52-Week Activity</span>
        <span className="text-white/90 tabular-nums">
          Peak W{String(runner.bestWeekNum).padStart(2, "0")} ·{" "}
          {runner.bestWeekKm.toFixed(1)} km
        </span>
      </div>

      <WeeklyBars
        weeklyKms={runner.weeklyKms}
        weeks={effectiveWeek}
        weeklyTarget={runner.weeklyTarget}
        accentHex={accentHex}
        height={48}
        highlightTarget
      />
    </div>
  );
}

export default function Beat6Standings({
  runners,
  effectiveWeek,
  registrationOpen,
  onRunnerFocus,
  onRestart,
}: {
  runners: Runner2026Record[];
  effectiveWeek: number;
  registrationOpen: boolean;
  onRunnerFocus: (runnerId: string | null) => void;
  onRestart: () => void;
}) {
  const reduceMotion = useReducedMotion();
  const [sortMode, setSortMode] = useState<SortMode>("official");
  const [expandedId, setExpandedId] = useState<string | null>(
    runners[0]?.id ?? null
  );

  useEffect(() => {
    onRunnerFocus(expandedId ?? runners[0]?.id ?? null);
  }, [expandedId, runners, onRunnerFocus]);

  const sorted = useMemo(() => {
    const copy = [...runners];
    if (sortMode === "volume") copy.sort((a, b) => b.yearlyKm - a.yearlyKm);
    else if (sortMode === "peak")
      copy.sort((a, b) => b.bestWeekKm - a.bestWeekKm);
    else if (sortMode === "streak")
      copy.sort(
        (a, b) =>
          b.longestActiveStreak - a.longestActiveStreak ||
          b.activeWeeksCount - a.activeWeeksCount
      );
    else copy.sort((a, b) => a.rank - b.rank);
    return copy;
  }, [runners, sortMode]);

  return (
    <div
      data-scrollable="true"
      className="flex h-full w-full min-h-0 flex-col px-4 py-3 sm:px-8 sm:py-5"
    >
      {/* Editorial Title + Apple iOS Segmented Glass Control */}
      <div className="shrink-0 pb-3">
        <div className="flex items-baseline justify-between gap-2">
          <KineticWords
            as="h2"
            delay={0.04}
            stagger={0.08}
            className="mm-wrapped-serif text-4xl leading-none text-white sm:text-5xl"
            segments={[
              { text: "2026" },
              { text: "Standings.", italic: true },
            ]}
          />
          <span className="text-xs font-medium text-white/55 tabular-nums">
            {runners.length} Runners
          </span>
        </div>

        {/* iOS Segmented Liquid Glass Control */}
        <div
          role="group"
          aria-label="Sort 2026 standings"
          className="mm-liquid-glass mt-3 grid grid-cols-4 gap-1 rounded-full p-1"
        >
          {(
            [
              { id: "official", label: "Target %" },
              { id: "volume", label: "Distance" },
              { id: "peak", label: "Peak Wk" },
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
                className={`min-h-[34px] cursor-pointer rounded-full px-2 text-xs font-medium transition-[background-color,color,transform] duration-150 active:scale-[0.96] ${
                  active
                    ? "bg-white text-neutral-950 font-semibold shadow-sm"
                    : "text-white/70 hover:text-white"
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Apple iOS Floating Liquid-Glass Capsules Stack */}
      <div
        data-scrollable="true"
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain pr-0.5 [-webkit-overflow-scrolling:touch] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        <ul className="space-y-2 pb-2">
          {sorted.map((r, idx) => {
            const isExpanded = expandedId === r.id;
            const isPremier = r.qualifiesPremier2027;
            const aura = getRunnerAura(r.id);
            const fillRatio = Math.max(
              0.04,
              Math.min(1, r.completion / 100)
            );
            const showCutline =
              sortMode === "official" &&
              r.rank === 6 &&
              idx < sorted.length - 1;

            return (
              <React.Fragment key={r.id}>
                <li>
                  <div
                    style={
                      isExpanded
                        ? {
                            borderColor: aura.borderTintCss,
                            background: `linear-gradient(135deg, ${aura.glassTintCss} 0%, rgba(255,255,255,0.09) 55%, rgba(255,255,255,0.05) 100%)`,
                          }
                        : undefined
                    }
                    className="mm-liquid-glass relative overflow-hidden rounded-[22px] transition-[border-color,background-color] duration-200"
                  >
                    {/* Subtle Liquid Progress Sheen inside the glass capsule */}
                    <div
                      aria-hidden="true"
                      style={{
                        transform: `scaleX(${fillRatio})`,
                        transformOrigin: "left center",
                        background:
                          "linear-gradient(90deg, rgba(255,255,255,0.07) 0%, rgba(255,255,255,0.02) 100%)",
                      }}
                      className="pointer-events-none absolute inset-y-0 left-0 w-full"
                    />

                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={() =>
                        setExpandedId(isExpanded ? null : r.id)
                      }
                      className="relative z-10 grid min-h-[60px] w-full cursor-pointer grid-cols-[34px_minmax(0,1fr)_88px_64px] items-center gap-2.5 px-4 py-3 text-left sm:grid-cols-[44px_minmax(0,1fr)_120px_78px] sm:gap-4 sm:px-5"
                    >
                      {/* Editorial Serif Rank */}
                      <span
                        style={
                          isExpanded
                            ? { color: aura.accentHex }
                            : undefined
                        }
                        className={`mm-wrapped-serif italic text-2xl leading-none tabular-nums ${
                          isPremier ? "text-white" : "text-white/55"
                        }`}
                      >
                        {r.rank}
                      </span>

                      {/* Runner Name & Meta */}
                      <div className="min-w-0">
                        <div className="truncate text-base font-semibold tracking-tight text-white">
                          {r.name}
                        </div>
                        <div className="truncate text-[11px] text-white/55 tabular-nums">
                          {r.activeWeeksCount}/{effectiveWeek} active wks ·{" "}
                          {r.longestActiveStreak}w streak
                        </div>
                      </div>

                      {/* Distance / Target */}
                      <div className="text-right tabular-nums">
                        <div className="text-xs font-semibold text-white sm:text-sm">
                          {formatKm(r.yearlyKm)}{" "}
                          <span className="font-normal text-white/55">km</span>
                        </div>
                        <div className="text-[10.5px] text-white/45">
                          of {r.annualTarget.toLocaleString("en-IN")}
                        </div>
                      </div>

                      {/* Completion % */}
                      <div className="text-right tabular-nums">
                        <span
                          style={
                            isExpanded
                              ? { color: aura.accentHex }
                              : undefined
                          }
                          className={`text-sm font-bold sm:text-base ${
                            r.completion >= 100
                              ? "text-emerald-300"
                              : "text-white"
                          }`}
                        >
                          {r.completion.toFixed(1)}%
                        </span>
                      </div>
                    </button>

                    {/* Expandable Frosted Detail Chamber */}
                    <AnimatePresence initial={false}>
                      {isExpanded && (
                        <motion.div
                          initial={
                            reduceMotion ? { opacity: 1 } : { opacity: 0, y: -4 }
                          }
                          animate={{ opacity: 1, y: 0 }}
                          exit={{ opacity: 0 }}
                          transition={{
                            duration: motionTokens.duration.fast,
                            ease: motionTokens.easing.smooth,
                          }}
                          className="relative z-10 space-y-2.5 border-t border-white/10 px-4 pb-4 pt-3 sm:px-5"
                        >
                          <LiquidSparkBars
                            runner={r}
                            effectiveWeek={effectiveWeek}
                            accentHex={aura.accentHex}
                          />

                          <div className="grid grid-cols-3 gap-2 text-center tabular-nums">
                            <div className="rounded-[14px] bg-black/25 px-2 py-2">
                              <div className="text-[10px] text-white/50">
                                Weekly Avg
                              </div>
                              <div className="mt-0.5 text-xs font-semibold text-white">
                                {r.avgActiveWeekKm} km
                              </div>
                            </div>
                            <div className="rounded-[14px] bg-black/25 px-2 py-2">
                              <div className="text-[10px] text-white/50">
                                H1 / H2
                              </div>
                              <div className="mt-0.5 text-xs font-semibold text-white">
                                {Math.round(r.firstHalfKm)} /{" "}
                                {Math.round(r.secondHalfKm)}k
                              </div>
                            </div>
                            <div className="rounded-[14px] bg-black/25 px-2 py-2">
                              <div className="text-[10px] text-white/50">
                                2027 Division
                              </div>
                              <div
                                style={{ color: aura.accentHex }}
                                className="mt-0.5 text-xs font-semibold"
                              >
                                {isPremier
                                  ? `Premier #${r.rank}`
                                  : "Challengers"}
                              </div>
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                </li>

                {/* Sleek Floating iOS Glass Cutline Marker between #6 and #7 */}
                {showCutline && (
                  <li className="py-1.5">
                    <div className="flex items-center gap-3 px-2">
                      <span className="h-px flex-1 bg-gradient-to-r from-transparent to-white/25" />
                      <span className="mm-liquid-pill rounded-full px-3.5 py-1 text-[10.5px] font-medium tracking-wide text-white/85">
                        Top 6 · 2027 Premier League Cutline
                      </span>
                      <span className="h-px flex-1 bg-gradient-to-l from-transparent to-white/25" />
                    </div>
                  </li>
                )}
              </React.Fragment>
            );
          })}
        </ul>
      </div>

      {/* Bottom Glass Action Capsules */}
      <div className="mt-3 flex shrink-0 flex-wrap items-center justify-center gap-2.5">
        <button
          type="button"
          onClick={onRestart}
          className="mm-liquid-pill inline-flex min-h-[42px] cursor-pointer items-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium text-white/90 transition-transform duration-150 active:scale-[0.96]"
        >
          <span>↺ Replay</span>
        </button>

        {registrationOpen ? (
          <Link
            href="/registrations-2027"
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-white px-5 py-2 text-xs font-semibold text-neutral-950 shadow-[0_8px_24px_rgba(255,255,255,0.22)] transition-[background-color,transform] duration-150 hover:bg-neutral-100 active:scale-[0.96]"
          >
            <span>2027 Registration</span>
            <span aria-hidden="true">→</span>
          </Link>
        ) : (
          <Link
            href="/waiting-room"
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-full bg-white px-5 py-2 text-xs font-semibold text-neutral-950 transition-[background-color,transform] duration-150 hover:bg-neutral-100 active:scale-[0.96]"
          >
            <span>Waiting Room</span>
            <span aria-hidden="true">→</span>
          </Link>
        )}
      </div>
    </div>
  );
}
