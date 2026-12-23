"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { motionTokens, springs } from "@/lib/motion-tokens";
import { MIN_PLEDGE_KM } from "@/lib/registration";
import type { Club2026Summary, Runner2026Record } from "@/lib/snapshot2026";
import { KineticWords } from "../KineticWords";
import { getRunnerAura } from "../runnerAura";
import type { ParticleSceneDirective } from "./Beat1Odometer";

const SLIDER_MIN = MIN_PLEDGE_KM; // 800 km
const SLIDER_MAX = 2050;
const SLIDER_STEP = 25;

type LadderEntry =
  | {
      id: "__you__";
      isYou: true;
      name: string;
      km: number;
      accentHex: string;
      subLabel: string;
    }
  | {
      id: string;
      isYou: false;
      name: string;
      km: number;
      accentHex: string;
      subLabel: string;
    };

export default function Beat6TargetBlueprint({
  runners,
  summary,
  registrationOpen,
  onRunnerFocus,
  onParticleChange,
  onAdvance,
}: {
  runners: Runner2026Record[];
  summary: Club2026Summary;
  registrationOpen: boolean;
  onRunnerFocus: (runnerId: string | null) => void;
  onParticleChange: (scene: ParticleSceneDirective) => void;
  onAdvance: () => void;
}) {
  const reduceMotion = useReducedMotion();
  const [targetKm, setTargetKm] = useState<number>(1150);

  // Clean background: zero wireframe clutter behind the headline
  useEffect(() => {
    onRunnerFocus(null);
    onParticleChange({
      shape: "standings_dust",
      offsetY: 0.32,
      scale: 0.85,
      opacity: 0.0,
    });
  }, [onRunnerFocus, onParticleChange]);

  const benchmarks = useMemo(() => {
    const top6 = runners.slice(0, 6);
    const top3 = runners.slice(0, 3);
    const avg = (arr: number[]) =>
      arr.length > 0 ? arr.reduce((s, v) => s + v, 0) / arr.length : 0;

    const top6AvgPct = Number(avg(top6.map((r) => r.completion)).toFixed(1));
    const top6AvgKm = Math.round(avg(top6.map((r) => r.yearlyKm)));
    const top6Wk = Number(
      (top6AvgKm / Math.max(1, summary.effectiveWeek)).toFixed(1)
    );

    const podiumAvgKm = Math.round(avg(top3.map((r) => r.yearlyKm)));
    const podiumAvgPct = Number(avg(top3.map((r) => r.completion)).toFixed(1));
    const podiumWk = Number(
      (podiumAvgKm / Math.max(1, summary.effectiveWeek)).toFixed(1)
    );

    return {
      top6AvgPct,
      top6CutPct: summary.top6CutoffCompletion,
      top6AvgKm,
      top6Wk,
      podiumAvgKm,
      podiumAvgPct,
      podiumWk,
    };
  }, [runners, summary]);

  const weeklyKm = Number((targetKm / 52).toFixed(1));

  // Top 6 2026 volume benchmarks span ~647 km -> 1,860 km, covering every possible >=800 km 2027 target overtake!
  const topVolume6 = useMemo(
    () =>
      [...runners]
        .sort((a, b) => b.yearlyKm - a.yearlyKm)
        .slice(0, 6),
    [runners]
  );

  const podiumFloorKm = topVolume6[2]?.yearlyKm ?? 1649;
  const youAccentHex =
    targetKm >= podiumFloorKm
      ? "#f5d77a"
      : targetKm >= benchmarks.top6AvgKm
      ? "#34d399"
      : "#38bdf8";

  const ladder = useMemo<LadderEntry[]>(() => {
    const entries: LadderEntry[] = topVolume6.map((r) => ({
      id: r.id,
      isYou: false,
      name: r.name,
      km: r.yearlyKm,
      accentHex: getRunnerAura(r.id).accentHex,
      subLabel: `${r.completion.toFixed(0)}%`,
    }));

    entries.push({
      id: "__you__",
      isYou: true,
      name: "YOU · 2027",
      km: targetKm,
      accentHex: youAccentHex,
      subLabel: `${weeklyKm} km/wk`,
    });

    entries.sort((a, b) => {
      if (b.km !== a.km) return b.km - a.km;
      return a.isYou ? -1 : 1;
    });

    return entries;
  }, [topVolume6, targetKm, weeklyKm, youAccentHex]);

  const maxLadderKm = Math.max(
    SLIDER_MAX,
    ...ladder.map((entry) => entry.km)
  );
  const yourRank =
    ladder.findIndex((entry) => entry.isYou) + 1;

  return (
    <div className="flex h-full w-full flex-col justify-between px-4 py-2.5 [@media(min-height:740px)]:py-3 sm:px-8 sm:py-5">
      {/* Minimal Header */}
      <div className="flex shrink-0 items-center justify-between px-1 text-[11px] font-medium tracking-[0.18em] text-white/55 uppercase">
        <span>2027 Target Guide</span>
        <span className="tabular-nums">Min {MIN_PLEDGE_KM} km</span>
      </div>

      {/* Main Interactive Stage */}
      <div className="mx-auto my-auto flex w-full max-w-lg flex-col">
        <div>
          <KineticWords
            as="h2"
            delay={0.04}
            stagger={0.07}
            className="mm-wrapped-serif text-3xl leading-none text-white sm:text-5xl"
            segments={[
              { text: "Where would" },
              { text: "you land?", italic: true },
            ]}
          />
          <p className="mt-1 text-xs text-white/60">
            2026 benchmarks &amp; how your 2027 target stacks up against the pack
          </p>
        </div>

        {/* ── 3 ELEVATED METALLIC-RIMMED 2026 BENCHMARK PLINTHS ── */}
        <motion.div
          initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: motionTokens.duration.normal,
            delay: 0.12,
            ease: motionTokens.easing.smooth,
          }}
          className="mt-3 grid grid-cols-3 gap-2 sm:gap-2.5"
        >
          {/* Card 1: Top-6 Avg Completion % */}
          <div
            style={{
              background:
                "radial-gradient(120% 100% at 50% 0%, rgba(56, 189, 248, 0.24) 0%, rgba(255, 255, 255, 0.05) 75%)",
              borderColor: "rgba(125, 211, 252, 0.36)",
              boxShadow:
                "inset 0 1px 0 rgba(224, 242, 254, 0.55), 0 16px 34px -14px rgba(14, 165, 233, 0.35)",
            }}
            className="relative overflow-hidden rounded-[18px] border px-3 py-2.5 backdrop-blur-2xl sm:px-3.5 sm:py-3"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-sky-300 to-transparent"
            />
            <div className="text-[9.5px] font-bold tracking-[0.16em] text-sky-300 uppercase">
              Top-6 Avg
            </div>
            <div className="mt-1 flex items-baseline gap-0.5 tabular-nums">
              <span className="text-xl font-bold leading-none tracking-tight text-white drop-shadow-[0_2px_10px_rgba(56,189,248,0.35)] sm:text-2xl">
                {benchmarks.top6AvgPct}
              </span>
              <span className="mm-wrapped-serif italic text-base text-sky-200">
                %
              </span>
            </div>
            <div className="mt-1 text-[10px] font-medium text-white/60 tabular-nums">
              #6 cut: {benchmarks.top6CutPct.toFixed(0)}%
            </div>
          </div>

          {/* Card 2: Top-6 Avg Distance */}
          <div
            style={{
              background:
                "radial-gradient(120% 100% at 50% 0%, rgba(52, 211, 153, 0.24) 0%, rgba(255, 255, 255, 0.05) 75%)",
              borderColor: "rgba(110, 231, 183, 0.36)",
              boxShadow:
                "inset 0 1px 0 rgba(209, 250, 229, 0.55), 0 16px 34px -14px rgba(16, 185, 129, 0.35)",
            }}
            className="relative overflow-hidden rounded-[18px] border px-3 py-2.5 backdrop-blur-2xl sm:px-3.5 sm:py-3"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-emerald-300 to-transparent"
            />
            <div className="text-[9.5px] font-bold tracking-[0.16em] text-emerald-300 uppercase">
              Top-6 Dist
            </div>
            <div className="mt-1 flex items-baseline gap-1 tabular-nums">
              <span className="text-xl font-bold leading-none tracking-tight text-white drop-shadow-[0_2px_10px_rgba(52,211,153,0.35)] sm:text-2xl">
                {benchmarks.top6AvgKm.toLocaleString("en-IN")}
              </span>
              <span className="mm-wrapped-serif italic text-sm text-emerald-200">
                km
              </span>
            </div>
            <div className="mt-1 text-[10px] font-medium text-white/60 tabular-nums">
              {benchmarks.top6Wk} km/wk
            </div>
          </div>

          {/* Card 3: Podium Avg Distance */}
          <div
            style={{
              background:
                "radial-gradient(120% 100% at 50% 0%, rgba(245, 215, 122, 0.28) 0%, rgba(255, 255, 255, 0.05) 75%)",
              borderColor: "rgba(253, 230, 138, 0.44)",
              boxShadow:
                "inset 0 1px 0 rgba(255, 251, 235, 0.65), 0 16px 36px -14px rgba(234, 179, 8, 0.38)",
            }}
            className="relative overflow-hidden rounded-[18px] border px-3 py-2.5 backdrop-blur-2xl sm:px-3.5 sm:py-3"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#fde68a] to-transparent"
            />
            <div className="text-[9.5px] font-bold tracking-[0.16em] text-[#f5d77a] uppercase">
              Podium Avg
            </div>
            <div className="mt-1 flex items-baseline gap-1 tabular-nums">
              <span className="text-xl font-bold leading-none tracking-tight text-[#fef9c3] drop-shadow-[0_2px_12px_rgba(245,215,122,0.45)] sm:text-2xl">
                {benchmarks.podiumAvgKm.toLocaleString("en-IN")}
              </span>
              <span className="mm-wrapped-serif italic text-sm text-[#fde68a]">
                km
              </span>
            </div>
            <div className="mt-1 text-[10px] font-medium text-white/65 tabular-nums">
              {benchmarks.podiumWk} km/wk
            </div>
          </div>
        </motion.div>

        {/* ── INTERACTIVE LIVE CLIMBING LADDER CARD ── */}
        <motion.div
          initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ ...springs.gentle, delay: reduceMotion ? 0 : 0.22 }}
          className="mm-liquid-glass mt-3 rounded-[24px] p-3.5 sm:p-4"
        >
          {/* Slider Control Header */}
          <div className="flex items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-2 tabular-nums">
              <span
                style={{ color: youAccentHex }}
                className="text-2xl font-bold leading-none tracking-tight sm:text-3xl"
              >
                {targetKm.toLocaleString("en-IN")}{" "}
                <span className="mm-wrapped-serif italic text-lg font-normal text-white/80">
                  km
                </span>
              </span>
              <span className="text-xs font-medium text-white/65">
                · {weeklyKm} km/wk
              </span>
            </div>

            <span className="text-[11px] font-semibold text-white/75 tabular-nums">
              #{yourRank} in 2026 dist
            </span>
          </div>

          <input
            type="range"
            min={SLIDER_MIN}
            max={SLIDER_MAX}
            step={SLIDER_STEP}
            value={targetKm}
            aria-label="Slide to test your 2027 distance against the 2026 leaderboard"
            onChange={(e) => setTargetKm(Number(e.target.value))}
            className="mt-1.5 h-6 w-full cursor-pointer accent-white"
          />

          {/* Live Overtaking Rows (Top 6 2026 Distance Leaders + YOU) */}
          <div className="mt-1.5 space-y-1">
            {ladder.map((entry, idx) => {
              const ratio = Math.max(
                0.08,
                Math.min(1, entry.km / Math.max(1, maxLadderKm))
              );

              return (
                <motion.div
                  key={entry.id}
                  layout={reduceMotion ? false : "position"}
                  transition={springs.snappy}
                  style={
                    entry.isYou
                      ? {
                          borderColor: youAccentHex,
                          background: `linear-gradient(90deg, rgba(255,255,255,0.16) 0%, rgba(255,255,255,0.06) 100%)`,
                          boxShadow: `0 6px 20px -8px ${youAccentHex}88`,
                        }
                      : undefined
                  }
                  className={`relative flex h-[28px] items-center justify-between overflow-hidden rounded-[10px] px-2.5 text-xs tabular-nums [@media(min-height:740px)]:h-[31px] sm:h-[33px] sm:px-3 ${
                    entry.isYou
                      ? "border font-bold text-white"
                      : "bg-black/25 text-white/80"
                  }`}
                >
                  {/* Proportional horizontal distance bar */}
                  <div
                    aria-hidden="true"
                    style={{
                      transform: `scaleX(${ratio})`,
                      transformOrigin: "left center",
                      backgroundColor: entry.accentHex,
                      opacity: entry.isYou ? 0.28 : 0.14,
                    }}
                    className="pointer-events-none absolute inset-y-0 left-0 w-full transition-transform duration-100"
                  />

                  <div className="relative z-10 flex min-w-0 items-center gap-2">
                    <span
                      style={{
                        color: entry.isYou
                          ? youAccentHex
                          : "rgba(255,255,255,0.5)",
                      }}
                      className="mm-wrapped-serif italic w-4 shrink-0 text-sm leading-none"
                    >
                      {idx + 1}
                    </span>

                    <span
                      aria-hidden="true"
                      style={{
                        backgroundColor: entry.accentHex,
                        boxShadow: entry.isYou
                          ? `0 0 8px ${entry.accentHex}`
                          : "none",
                      }}
                      className="h-2 w-2 shrink-0 rounded-full"
                    />

                    <span
                      className={`truncate ${
                        entry.isYou
                          ? "font-bold tracking-wide text-white"
                          : "font-medium text-white/90"
                      }`}
                    >
                      {entry.name}
                    </span>

                    <span className="shrink-0 text-[10.5px] font-normal text-white/50">
                      {entry.subLabel}
                    </span>
                  </div>

                  <span
                    style={entry.isYou ? { color: youAccentHex } : undefined}
                    className={`relative z-10 shrink-0 ${
                      entry.isYou ? "font-bold" : "font-semibold text-white/85"
                    }`}
                  >
                    {Math.round(entry.km).toLocaleString("en-IN")}{" "}
                    <span className="text-[10px] font-normal opacity-65">
                      km
                    </span>
                  </span>
                </motion.div>
              );
            })}
          </div>

          {registrationOpen && (
            <div className="mt-3 border-t border-white/10 pt-2.5 text-center">
              <Link
                href={`/registrations-2027?pledge=${targetKm}`}
                style={{ color: youAccentHex }}
                className="inline-flex items-center gap-1.5 text-xs font-semibold transition-opacity duration-150 hover:opacity-85"
              >
                <span>
                  Lock in {targetKm.toLocaleString("en-IN")} km for 2027
                </span>
                <span aria-hidden="true">↗</span>
              </Link>
            </div>
          )}
        </motion.div>
      </div>

      {/* Bottom Advance */}
      <div className="flex shrink-0 justify-center">
        <button
          type="button"
          onClick={onAdvance}
          className="mm-liquid-pill inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-full px-6 py-1.5 text-xs font-semibold tracking-wide text-white transition-transform duration-150 active:scale-[0.96]"
        >
          <span>2026 Standings</span>
          <span aria-hidden="true">→</span>
        </button>
      </div>
    </div>
  );
}
