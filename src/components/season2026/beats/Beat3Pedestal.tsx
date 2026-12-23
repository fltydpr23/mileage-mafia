"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { motionTokens, springs } from "@/lib/motion-tokens";
import type { Runner2026Record } from "@/lib/snapshot2026";
import { KineticWords } from "../KineticWords";
import WeeklyBars from "../WeeklyBars";
import type { ParticleSceneDirective } from "./Beat1Odometer";

function formatKm(km: number): string {
  const rounded = Number(km.toFixed(1));
  return Number.isInteger(rounded)
    ? Math.round(rounded).toLocaleString("en-IN")
    : rounded.toLocaleString("en-IN", {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      });
}

function GoldTrophyIcon({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <defs>
        <linearGradient id="podium-gold-trophy" x1="4" y1="3" x2="20" y2="21" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#fffbeb" />
          <stop offset="45%" stopColor="#f5d77a" />
          <stop offset="100%" stopColor="#ca8a04" />
        </linearGradient>
      </defs>
      <path
        d="M7 4H17V9C17 11.7614 14.7614 14 12 14C9.23858 14 7 11.7614 7 9V4Z"
        fill="url(#podium-gold-trophy)"
        fillOpacity="0.24"
        stroke="url(#podium-gold-trophy)"
        strokeWidth="1.75"
        strokeLinejoin="round"
      />
      <path
        d="M7 6H4.75C4.33579 6 4 6.33579 4 6.75V7.5C4 9.433 5.567 11 7.5 11M17 6H19.25C19.6642 6 20 6.33579 20 6.75V7.5C20 9.433 18.433 11 16.5 11"
        stroke="url(#podium-gold-trophy)"
        strokeWidth="1.65"
        strokeLinecap="round"
      />
      <path
        d="M12 14V18M8.5 20H15.5M9.5 18H14.5"
        stroke="url(#podium-gold-trophy)"
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

type PodiumMetalSpec = {
  runner: Runner2026Record;
  place: 1 | 2 | 3;
  delay: number;
  heightCls: string;
  label: string;
  metalTitle: string;
  accentHex: string;
  rimGradient: string;
  barBg: string;
  barSelectedBg: string;
  borderIdle: string;
  borderActive: string;
  glowShadow: string;
};

export default function Beat3Pedestal({
  runners,
  effectiveWeek,
  onRunnerFocus,
  onParticleChange,
  onAdvance,
}: {
  runners: Runner2026Record[];
  effectiveWeek: number;
  onRunnerFocus: (runnerId: string | null) => void;
  onParticleChange: (scene: ParticleSceneDirective) => void;
  onAdvance: () => void;
}) {
  const reduceMotion = useReducedMotion();
  const top3 = runners.slice(0, 3);
  const [selectedId, setSelectedId] = useState<string>(top3[0]?.id ?? "");

  useEffect(() => {
    onParticleChange({
      shape: "podium_crown",
      offsetY: 0.47,
      scale: 0.32,
      opacity: 0.92,
    });
  }, [onParticleChange]);

  useEffect(() => {
    if (selectedId) onRunnerFocus(selectedId);
  }, [selectedId, onRunnerFocus]);

  if (top3.length < 3) return null;

  // Left: #2 Loaf (Silver) | Center: #1 PCD (Gold + Trophy) | Right: #3 SD (Bronze)
  const columns: readonly PodiumMetalSpec[] = [
    {
      runner: top3[1],
      place: 2,
      delay: 0.52,
      heightCls: "h-[92px] [@media(min-height:740px)]:h-[112px] sm:h-[168px]",
      label: "2nd",
      metalTitle: "Runner-Up · Silver",
      accentHex: "#e2e8f0",
      rimGradient:
        "linear-gradient(90deg, rgba(255,255,255,0.15) 0%, #ffffff 50%, rgba(255,255,255,0.15) 100%)",
      barBg:
        "linear-gradient(180deg, rgba(226,232,240,0.26) 0%, rgba(148,163,184,0.11) 48%, rgba(15,23,42,0.45) 100%)",
      barSelectedBg:
        "linear-gradient(180deg, rgba(241,245,249,0.38) 0%, rgba(148,163,184,0.18) 52%, rgba(15,23,42,0.55) 100%)",
      borderIdle: "rgba(226, 232, 240, 0.34)",
      borderActive: "rgba(255, 255, 255, 0.82)",
      glowShadow:
        "0 -14px 36px -10px rgba(226, 232, 240, 0.38), inset 0 1px 1px rgba(255, 255, 255, 0.6)",
    },
    {
      runner: top3[0],
      place: 1,
      delay: 0.88,
      heightCls: "h-[126px] [@media(min-height:740px)]:h-[154px] sm:h-[222px]",
      label: "1st",
      metalTitle: "Champion · Gold",
      accentHex: "#f5d77a",
      rimGradient:
        "linear-gradient(90deg, rgba(245,215,122,0.2) 0%, #fffbeb 50%, rgba(245,215,122,0.2) 100%)",
      barBg:
        "linear-gradient(180deg, rgba(245,215,122,0.32) 0%, rgba(212,175,55,0.14) 50%, rgba(28,22,10,0.48) 100%)",
      barSelectedBg:
        "linear-gradient(180deg, rgba(254,240,138,0.44) 0%, rgba(212,175,55,0.22) 54%, rgba(28,22,10,0.58) 100%)",
      borderIdle: "rgba(245, 215, 122, 0.44)",
      borderActive: "rgba(254, 240, 138, 0.92)",
      glowShadow:
        "0 -18px 44px -8px rgba(245, 215, 122, 0.48), inset 0 1.5px 1px rgba(255, 251, 235, 0.75)",
    },
    {
      runner: top3[2],
      place: 3,
      delay: 0.18,
      heightCls: "h-[74px] [@media(min-height:740px)]:h-[90px] sm:h-[136px]",
      label: "3rd",
      metalTitle: "Third Place · Bronze",
      accentHex: "#eab07e",
      rimGradient:
        "linear-gradient(90deg, rgba(234,176,126,0.18) 0%, #ffedd5 50%, rgba(234,176,126,0.18) 100%)",
      barBg:
        "linear-gradient(180deg, rgba(217,130,75,0.30) 0%, rgba(161,82,36,0.14) 50%, rgba(28,16,10,0.48) 100%)",
      barSelectedBg:
        "linear-gradient(180deg, rgba(251,169,112,0.42) 0%, rgba(180,92,40,0.22) 54%, rgba(28,16,10,0.58) 100%)",
      borderIdle: "rgba(224, 145, 92, 0.38)",
      borderActive: "rgba(254, 215, 170, 0.86)",
      glowShadow:
        "0 -14px 36px -10px rgba(224, 145, 92, 0.42), inset 0 1px 1px rgba(255, 237, 213, 0.6)",
    },
  ];

  const activeCol =
    columns.find((c) => c.runner.id === selectedId) ?? columns[1];
  const activeRunner = activeCol.runner;


  return (
    <div className="flex h-full w-full flex-col justify-between px-4 py-2.5 [@media(min-height:740px)]:py-3 sm:px-8 sm:py-5">
      <div className="flex items-center justify-between px-1 text-[11px] font-medium tracking-[0.16em] text-white/55 uppercase">
        <span>2026 Podium</span>
        <span>Tap name to inspect · Tap card to continue</span>
      </div>

      <div className="mx-auto flex w-full max-w-lg flex-1 flex-col justify-end pb-1">
        {/* Open upper zone for the rotating 3D dotted Crown (compact-safe on 12 mini) */}
        <div
          aria-hidden="true"
          className="min-h-[18px] flex-1 [@media(min-height:740px)]:min-h-[56px] sm:min-h-[84px]"
        />

        <div className="mb-2.5 text-center [@media(min-height:740px)]:mb-3.5 sm:mb-5">
          <KineticWords
            as="h2"
            delay={0.05}
            stagger={0.08}
            className="mm-wrapped-serif text-[34px] leading-none text-white [@media(min-height:740px)]:text-4xl sm:text-6xl"
            segments={[
              { text: "The" },
              { text: "Podium.", italic: true },
            ]}
          />
          <motion.p
            initial={reduceMotion ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.28, duration: motionTokens.duration.normal }}
            className="mt-1 text-xs text-white/60 sm:text-sm"
          >
            Tap any pedestal to inspect their 2026 season
          </motion.p>
        </div>

        {/* 3-Across Metallic Liquid-Glass Pedestal Columns (#2 Silver | #1 Gold | #3 Bronze) */}
        <div className="relative">
          <div className="grid grid-cols-[1fr_1.16fr_1fr] items-end gap-2.5 px-1 sm:gap-4">
            {columns.map((col) => {
              const isSelected = activeRunner.id === col.runner.id;

              return (
                <button
                  key={col.runner.id}
                  type="button"
                  onClick={() => setSelectedId(col.runner.id)}
                  aria-pressed={isSelected}
                  aria-label={`Inspect ${col.runner.name}, ${col.metalTitle}`}
                  className="group flex min-w-0 cursor-pointer flex-col items-center focus-visible:outline-none"
                >
                  {/* Runner Name & % above pedestal */}
                  <motion.div
                    initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: motionTokens.duration.normal,
                      delay: reduceMotion ? 0 : col.delay + 0.08,
                      ease: motionTokens.easing.smooth,
                    }}
                    className={`mb-2 flex w-full min-w-0 flex-col items-center text-center transition-transform duration-200 ${
                      isSelected ? "-translate-y-1" : "opacity-85 group-hover:opacity-100"
                    }`}
                  >
                    <span className="w-full truncate text-base font-bold tracking-tight text-white sm:text-xl">
                      {col.runner.name}
                    </span>
                    <span
                      style={{ color: col.accentHex }}
                      className="mt-0.5 text-lg font-bold leading-none tabular-nums sm:text-2xl"
                    >
                      {col.runner.completion.toFixed(1)}%
                    </span>
                  </motion.div>

                  {/* Gold / Silver / Bronze Frosted Liquid-Glass Pedestal Bar */}
                  <motion.div
                    initial={reduceMotion ? { scaleY: 1 } : { scaleY: 0 }}
                    animate={{ scaleY: 1 }}
                    transition={{
                      ...springs.gentle,
                      delay: reduceMotion ? 0 : col.delay,
                    }}
                    style={{
                      transformOrigin: "bottom center",
                      background: isSelected ? col.barSelectedBg : col.barBg,
                      borderColor: isSelected
                        ? col.borderActive
                        : col.borderIdle,
                      boxShadow: isSelected
                        ? col.glowShadow
                        : "inset 0 1px 0.5px rgba(255,255,255,0.35), 0 14px 32px -12px rgba(0,0,0,0.65)",
                    }}
                    className={`relative flex w-full flex-col items-center justify-between overflow-hidden rounded-t-[20px] rounded-b-none border border-b-0 px-2 py-3 backdrop-blur-2xl transition-[border-color,box-shadow,transform] duration-200 group-active:scale-[0.98] sm:rounded-t-[24px] sm:px-4 sm:py-4 ${col.heightCls}`}
                  >
                    {/* Brushed Metallic Top Specular Rim */}
                    <span
                      aria-hidden="true"
                      style={{ background: col.rimGradient }}
                      className="pointer-events-none absolute inset-x-0 top-0 h-[2px]"
                    />

                    {/* Place Label (+ Gold Trophy Icon on #1 PCD!) */}
                    <div className="flex flex-col items-center gap-1">
                      <div className="flex items-center gap-1.5">
                        {col.place === 1 && (
                          <GoldTrophyIcon className="h-4 w-4 shrink-0 drop-shadow-[0_2px_8px_rgba(245,215,122,0.55)] sm:h-5 sm:w-5" />
                        )}
                        <span
                          style={{ color: col.accentHex }}
                          className="mm-wrapped-serif italic text-xl leading-none sm:text-2xl"
                        >
                          {col.label}
                        </span>
                      </div>
                    </div>

                    {/* KM + Active Selection Indicator Dot */}
                    <div className="flex flex-col items-center gap-1 tabular-nums">
                      <span className="text-xs font-semibold text-white/95 sm:text-sm">
                        {formatKm(col.runner.yearlyKm)} km
                      </span>
                      <span
                        aria-hidden="true"
                        style={{
                          backgroundColor: isSelected
                            ? col.accentHex
                            : "rgba(255,255,255,0.22)",
                        }}
                        className={`h-1 rounded-full transition-all duration-200 ${
                          isSelected ? "w-5" : "w-1.5"
                        }`}
                      />
                    </div>
                  </motion.div>
                </button>
              );
            })}
          </div>

          {/* Metallic Horizon Floor Line */}
          <div
            aria-hidden="true"
            className="h-[1.5px] w-full bg-gradient-to-r from-transparent via-[#f5d77a]/65 to-transparent"
          />
        </div>

        {/* Interactive Selected Runner Detail Box (driven directly by tapping Loaf, PCD, or SD above) */}
        <div
          style={{ borderColor: activeCol.borderIdle }}
          className="mm-liquid-glass mt-2.5 overflow-hidden rounded-[20px] p-3 transition-[border-color] duration-200 [@media(min-height:740px)]:mt-3.5 [@media(min-height:740px)]:rounded-[22px] [@media(min-height:740px)]:p-3.5 sm:p-4"
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={activeRunner.id}
              initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 5 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -5 }}
              transition={{ duration: motionTokens.duration.fast }}
            >
              <div className="flex items-baseline justify-between gap-2">
                <div className="flex items-baseline gap-2 min-w-0">
                  <span className="truncate text-base font-bold tracking-tight text-white sm:text-lg">
                    {activeRunner.name}
                  </span>
                  <span
                    style={{ color: activeCol.accentHex }}
                    className="shrink-0 text-xs font-medium"
                  >
                    {activeCol.metalTitle}
                  </span>
                </div>
                <span className="shrink-0 text-[11px] font-medium text-white/65">
                  &apos;27 Seed #{activeRunner.rank}
                </span>
              </div>

              {/* Mini 52-Week Tape tinted in Gold / Silver / Bronze */}
              <div className="mt-2.5 rounded-[8px] bg-black/25 px-2 py-1.5">
                <WeeklyBars
                  weeklyKms={activeRunner.weeklyKms}
                  weeks={effectiveWeek}
                  weeklyTarget={activeRunner.weeklyTarget}
                  accentHex={activeCol.accentHex}
                  height={28}
                />
              </div>

              <div className="mt-2.5 grid grid-cols-3 gap-2 text-center tabular-nums">
                <div className="rounded-[12px] bg-black/25 px-2 py-1.5">
                  <div className="text-[10px] text-white/50">Logged / Goal</div>
                  <div className="mt-0.5 text-xs font-semibold text-white">
                    {formatKm(activeRunner.yearlyKm)} / {activeRunner.annualTarget}k
                  </div>
                </div>
                <div className="rounded-[12px] bg-black/25 px-2 py-1.5">
                  <div className="text-[10px] text-white/50">Peak Week</div>
                  <div className="mt-0.5 text-xs font-semibold text-white">
                    {activeRunner.bestWeekKm.toFixed(1)} km (W{activeRunner.bestWeekNum})
                  </div>
                </div>
                <div className="rounded-[12px] bg-black/25 px-2 py-1.5">
                  <div className="text-[10px] text-white/50">Active / Streak</div>
                  <div className="mt-0.5 text-xs font-semibold text-white">
                    {activeRunner.activeWeeksCount}w · {activeRunner.longestActiveStreak}w
                  </div>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>

      <div className="mt-2 flex shrink-0 justify-center">
        <button
          type="button"
          onClick={onAdvance}
          className="mm-liquid-pill inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-full px-6 py-2 text-xs font-semibold tracking-wide text-white transition-transform duration-150 active:scale-[0.96]"
        >
          <span>Hall of Fame</span>
          <span aria-hidden="true">→</span>
        </button>
      </div>
    </div>
  );
}
