"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { motionTokens, springs } from "@/lib/motion-tokens";
import type { Club2026Summary } from "@/lib/snapshot2026";
import { KineticWords, SlowRampCounter } from "../KineticWords";
import type { ParticleShapeId } from "../particles/particleShapes";
import type { SubStepController } from "../Season2026WrappedClient";
import { noteSwipe, useSwipeHint } from "../useSwipeHint";

type ScaleLens = "india" | "marathons" | "laps" | "hours";

export type ParticleSceneDirective = {
  shape: ParticleShapeId;
  offsetY?: number;
  scale?: number;
  opacity?: number;
};

const LENS_ORDER: readonly ScaleLens[] = ["india", "marathons", "laps", "hours"];

const LENS_SHAPES: Record<ScaleLens, ParticleShapeId> = {
  india: "india_map",
  marathons: "marathon_runner",
  laps: "track_oval",
  hours: "boat",
};

/**
 * Tab 4 Visualizer: High-craft 52-Day Calendar Strip (13 × 4 grid)
 * lighting up sequentially from Jan 01 to Feb 21 for 1,200+ hours on foot.
 */
function HoursCalendarVisualizer({
  totalClubKm,
  reduceMotion,
}: {
  totalClubKm: number;
  reduceMotion: boolean | null;
}) {
  // Estimated time on foot at a steady 7:30 min/km club average pace (~1,252 hrs -> 1,200+)
  const totalHours = Math.max(1, Math.round((totalClubKm * 7.5) / 60));
  const roundedHoursDisplay = Math.floor(totalHours / 100) * 100;
  const totalDays = Math.max(1, Math.round(totalHours / 24));

  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <span className="inline-flex items-baseline text-2xl font-bold tracking-tight text-white tabular-nums sm:text-3xl">
            <SlowRampCounter
              value={roundedHoursDisplay}
              startFrom={120}
              durationMs={1350}
            />
            <span>+</span>
          </span>
          <span className="mm-wrapped-serif italic text-lg text-white/85 sm:text-xl">
            Hours on Foot
          </span>
        </div>
        <span className="text-[11px] font-medium text-amber-200 tabular-nums">
          ~{totalDays} days non-stop
        </span>
      </div>

      {/* 52-Day Endurance Horizon Bar */}
      <div className="mt-3 rounded-[16px] border border-white/10 bg-black/30 px-3.5 py-3.5">
        <div className="mb-2 flex items-center justify-between text-[10px] font-medium tracking-[0.16em] text-white/50 uppercase">
          <span>Day 01</span>
          <span className="text-white/75 tabular-nums">7:30 / km avg</span>
          <span>Day {totalDays}</span>
        </div>

        <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
          <motion.div
            initial={reduceMotion ? { scaleX: 1 } : { scaleX: 0 }}
            animate={{ scaleX: 1 }}
            transition={{
              duration: 1.15,
              delay: reduceMotion ? 0 : 0.12,
              ease: motionTokens.easing.smooth,
            }}
            style={{ transformOrigin: "left center" }}
            className="h-full w-full rounded-full bg-gradient-to-r from-indigo-400 via-emerald-300 to-amber-200 shadow-[0_0_14px_rgba(253,230,138,0.55)]"
          />
        </div>

        <div className="mt-2.5 flex items-center justify-between text-[10px] font-medium text-white/45 tabular-nums">
          <span>0 hrs</span>
          <span>300</span>
          <span>600</span>
          <span>900</span>
          <span className="font-semibold text-amber-200">1,200+ hrs</span>
        </div>
      </div>

      <p className="mt-2.5 text-xs leading-relaxed text-white/70">
        {totalDays} straight days on foot. Turns out we really are the ones
        carrying the boats.{" "}
        <strong className="tracking-wider text-white uppercase">
          STAY HARD.
        </strong>
      </p>
    </div>
  );
}

/**
 * Tab 1 Visualizer: Multi-pass animated Kashmir -> Kanyakumari route bars
 * sequentially filling Run #1 (3,676 km), Run #2 (3,676 km), and Run #3 (72%...)!
 */
function IndiaCrossingsVisualizer({
  crossings,
  remainderPct,
  reduceMotion,
}: {
  crossings: number;
  remainderPct: number;
  reduceMotion: boolean | null;
}) {
  const fullRuns = Math.max(0, Math.floor(crossings));
  const totalBars = Math.min(4, fullRuns + (remainderPct > 0 ? 1 : 0));
  const bars = Array.from({ length: Math.max(1, totalBars) }, (_, idx) => {
    const isComplete = idx < fullRuns;
    const pct = isComplete ? 100 : Math.max(8, remainderPct);
    return { idx, isComplete, pct };
  });

  const humanStory =
    fullRuns >= 2
      ? `That’s running the entire length of India ${
          fullRuns === 2 ? "twice" : `${fullRuns} times`
        }${
          remainderPct >= 15
            ? `—and already ${remainderPct}% down the road on trip #${fullRuns + 1}.`
            : " top to bottom."
        }`
      : fullRuns === 1
      ? `That’s running the full length of India top to bottom—plus ${remainderPct}% of the way back.`
      : `${remainderPct}% of the entire 3,676 km road from Kashmir down to Kanyakumari.`;

  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <span className="text-2xl font-bold tracking-tight text-white tabular-nums sm:text-3xl">
            {crossings}×
          </span>
          <span className="mm-wrapped-serif italic text-lg text-white/85 sm:text-xl">
            Kashmir to Kanyakumari
          </span>
        </div>
        <span className="text-[11px] font-medium text-sky-300 tabular-nums">
          3,676 km / run
        </span>
      </div>

      {/* Sequential Animated Expedition Tracks */}
      <div className="mt-3 space-y-2 rounded-[16px] border border-white/10 bg-black/30 p-3">
        <div className="flex items-center justify-between text-[10px] font-medium tracking-[0.14em] text-white/50 uppercase">
          <span>Srinagar</span>
          <span>Kanyakumari</span>
        </div>

        {bars.map((b) => (
          <div key={`k2k-${b.idx}`} className="flex items-center gap-2.5">
            <span className="w-11 shrink-0 text-[10.5px] font-semibold text-white/65 tabular-nums">
              Run #{b.idx + 1}
            </span>
            <div className="relative h-2 flex-1 overflow-hidden rounded-full bg-white/[0.08]">
              <motion.div
                initial={
                  reduceMotion ? { scaleX: b.pct / 100 } : { scaleX: 0 }
                }
                animate={{ scaleX: b.pct / 100 }}
                transition={{
                  duration: 0.65,
                  delay: reduceMotion ? 0 : 0.1 + b.idx * 0.42,
                  ease: motionTokens.easing.smooth,
                }}
                style={{ transformOrigin: "left center" }}
                className={`h-full w-full rounded-full ${
                  b.isComplete
                    ? "bg-gradient-to-r from-sky-400 to-cyan-200 shadow-[0_0_10px_rgba(96,165,250,0.65)]"
                    : "bg-gradient-to-r from-amber-300 to-yellow-200 shadow-[0_0_10px_rgba(250,204,21,0.65)]"
                }`}
              />
            </div>
            <span className="w-9 shrink-0 text-right text-[10.5px] font-semibold text-white/80 tabular-nums">
              {b.isComplete ? "100%" : `${b.pct}%`}
            </span>
          </div>
        ))}
      </div>

      <p className="mt-2.5 text-xs leading-relaxed text-white/70">
        {humanStory}
      </p>
    </div>
  );
}

/**
 * Tab 2 Visualizer: Kinetic 48-Node Marathon Finisher Matrix lighting up wave-by-wave!
 */
function MarathonsMatrixVisualizer({
  marathons,
  reduceMotion,
}: {
  marathons: number;
  reduceMotion: boolean | null;
}) {
  const roundedCount = Math.round(marathons);
  const hoursPerMarathon = Math.max(
    1,
    Math.round((365 * 24) / Math.max(1, marathons))
  );
  const cells = useMemo(() => Array.from({ length: 48 }, (_, i) => i), []);

  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <SlowRampCounter
            value={roundedCount}
            startFrom={12}
            durationMs={1250}
            className="text-2xl font-bold tracking-tight text-white tabular-nums sm:text-3xl"
          />
          <span className="mm-wrapped-serif italic text-lg text-white/85 sm:text-xl">
            Full Marathons
          </span>
        </div>
        <span className="text-[11px] font-medium text-emerald-300 tabular-nums">
          42.2 km each
        </span>
      </div>

      {/* Wave-Lit 16×3 Finisher Matrix */}
      <div
        aria-hidden="true"
        className="mt-3 grid grid-cols-16 gap-1.5 rounded-[16px] border border-white/10 bg-black/30 p-3"
        style={{ gridTemplateColumns: "repeat(16, minmax(0, 1fr))" }}
      >
        {cells.map((idx) => {
          const col = idx % 16;
          const row = Math.floor(idx / 16);
          return (
            <motion.span
              key={`m-dot-${idx}`}
              initial={
                reduceMotion
                  ? { opacity: 0.9, scale: 1 }
                  : { opacity: 0.12, scale: 0.4 }
              }
              animate={{ opacity: 0.95, scale: 1 }}
              transition={{
                duration: 0.35,
                delay: reduceMotion ? 0 : (col + row * 1.5) * 0.035,
                ease: motionTokens.easing.smooth,
              }}
              className="aspect-square w-full rounded-full bg-gradient-to-br from-sky-300 to-emerald-300 shadow-[0_0_6px_rgba(110,231,183,0.45)]"
            />
          );
        })}
      </div>

      <p className="mt-2.5 text-xs leading-relaxed text-white/70">
        Like knocking out a full 42.2 km marathon every{" "}
        <strong className="text-white">{hoursPerMarathon} hours</strong>{" "}
        straight from January to December.
      </p>
    </div>
  );
}

/**
 * Tab 3 Visualizer: Live Animated 400m School Athletics Track with Orbiting Lane Runners!
 */
function TrackLapsVisualizer({
  laps,
  effectiveWeek,
  reduceMotion,
}: {
  laps: number;
  effectiveWeek: number;
  reduceMotion: boolean | null;
}) {
  const lapsPerDay = Math.max(
    1,
    Math.round(laps / Math.max(1, effectiveWeek * 7))
  );

  return (
    <div>
      <div className="flex items-baseline justify-between gap-2">
        <div className="flex items-baseline gap-2">
          <SlowRampCounter
            value={laps}
            startFrom={1000}
            durationMs={1350}
            className="text-2xl font-bold tracking-tight text-white tabular-nums sm:text-3xl"
          />
          <span className="mm-wrapped-serif italic text-lg text-white/85 sm:text-xl">
            Track Laps
          </span>
        </div>
      </div>

      {/* Animated SVG 4-Lane 400m Athletic Track & Field */}
      <div className="mt-3 flex items-center justify-center rounded-[16px] border border-white/10 bg-black/30 px-3 py-2.5">
        <svg
          viewBox="0 0 280 96"
          fill="none"
          aria-hidden="true"
          className="h-20 w-full max-w-[280px]"
        >
          {/* Outer track surface (terracotta) */}
          <rect
            x="6"
            y="6"
            width="268"
            height="84"
            rx="42"
            fill="rgba(154, 52, 18, 0.32)"
            stroke="rgba(255,255,255,0.28)"
            strokeWidth="1.2"
          />
          {/* Lane 1 / 2 divider */}
          <rect
            x="12"
            y="12"
            width="256"
            height="72"
            rx="36"
            stroke="rgba(255,255,255,0.18)"
            strokeWidth="0.9"
          />
          {/* Lane 2 / 3 divider */}
          <rect
            x="18"
            y="18"
            width="244"
            height="60"
            rx="30"
            stroke="rgba(255,255,255,0.18)"
            strokeWidth="0.9"
          />
          {/* Lane 3 / 4 divider */}
          <rect
            x="24"
            y="24"
            width="232"
            height="48"
            rx="24"
            stroke="rgba(255,255,255,0.18)"
            strokeWidth="0.9"
          />
          {/* Innermost track curb & green athletic field infield */}
          <rect
            x="30"
            y="30"
            width="220"
            height="36"
            rx="18"
            fill="rgba(22, 101, 52, 0.42)"
            stroke="rgba(255,255,255,0.3)"
            strokeWidth="1.1"
          />
          {/* Subtle midfield & yardage lines on the turf */}
          <line
            x1="140"
            y1="30"
            x2="140"
            y2="66"
            stroke="rgba(255,255,255,0.14)"
            strokeWidth="1"
          />
          <circle
            cx="140"
            cy="48"
            r="8"
            stroke="rgba(255,255,255,0.14)"
            strokeWidth="1"
          />
          <line
            x1="92"
            y1="30"
            x2="92"
            y2="66"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="0.8"
          />
          <line
            x1="188"
            y1="30"
            x2="188"
            y2="66"
            stroke="rgba(255,255,255,0.08)"
            strokeWidth="0.8"
          />

          {/* Start / Finish line across all 4 lanes */}
          <line
            x1="140"
            y1="5"
            x2="140"
            y2="30"
            stroke="rgba(255,255,255,0.65)"
            strokeWidth="1.6"
          />

          {/* 4 distinct lane centerlines for runner orbits */}
          <path
            id="lane-1"
            d="M 48 9 H 232 A 39 39 0 0 1 232 87 H 48 A 39 39 0 0 1 48 9 Z"
          />
          <path
            id="lane-2"
            d="M 48 15 H 232 A 33 33 0 0 1 232 81 H 48 A 33 33 0 0 1 48 15 Z"
          />
          <path
            id="lane-3"
            d="M 48 21 H 232 A 27 27 0 0 1 232 75 H 48 A 27 27 0 0 1 48 21 Z"
          />
          <path
            id="lane-4"
            d="M 48 27 H 232 A 21 21 0 0 1 232 69 H 48 A 21 21 0 0 1 48 27 Z"
          />

          {!reduceMotion ? (
            <>
              <circle r="2.6" fill="#60a5fa">
                <animateMotion dur="3.6s" repeatCount="indefinite">
                  <mpath href="#lane-1" />
                </animateMotion>
              </circle>
              <circle r="2.6" fill="#34d399">
                <animateMotion dur="3.1s" begin="-0.9s" repeatCount="indefinite">
                  <mpath href="#lane-2" />
                </animateMotion>
              </circle>
              <circle r="2.6" fill="#facc15">
                <animateMotion dur="2.8s" begin="-1.8s" repeatCount="indefinite">
                  <mpath href="#lane-3" />
                </animateMotion>
              </circle>
              <circle r="2.6" fill="#f472b6">
                <animateMotion dur="2.5s" begin="-2.4s" repeatCount="indefinite">
                  <mpath href="#lane-4" />
                </animateMotion>
              </circle>
            </>
          ) : (
            <>
              <circle cx="195" cy="9" r="2.6" fill="#60a5fa" />
              <circle cx="110" cy="15" r="2.6" fill="#34d399" />
              <circle cx="215" cy="75" r="2.6" fill="#facc15" />
              <circle cx="85" cy="69" r="2.6" fill="#f472b6" />
            </>
          )}
        </svg>
      </div>

      <p className="mt-2.5 text-xs leading-relaxed text-white/70">
        That’s <strong className="text-white">{lapsPerDay} laps every single day</strong>{" "}
        around Top Flats for an entire year.
      </p>
    </div>
  );
}

export default function Beat1Odometer({
  summary,
  onParticleChange,
  registerSubStepper,
  onAdvance,
}: {
  summary: Club2026Summary;
  onParticleChange: (scene: ParticleSceneDirective) => void;
  registerSubStepper?: (ctrl: SubStepController | null) => void;
  onAdvance: () => void;
}) {
  const reduceMotion = useReducedMotion();
  const [entered, setEntered] = useState(false);
  const [lens, setLens] = useState<ScaleLens>("india");
  const [lensDir, setLensDir] = useState<1 | -1>(1);
  const showLensHint = useSwipeHint();
  const lensIdx = LENS_ORDER.indexOf(lens);

  useEffect(() => {
    if (!registerSubStepper) return;
    registerSubStepper({
      next: () => {
        if (!entered) {
          setEntered(true);
          return true;
        }
        if (lensIdx < LENS_ORDER.length - 1) {
          setLensDir(1);
          setLens(LENS_ORDER[lensIdx + 1]);
          return true;
        }
        return false;
      },
      prev: () => {
        if (!entered) return false;
        if (lensIdx > 0) {
          setLensDir(-1);
          setLens(LENS_ORDER[lensIdx - 1]);
          return true;
        }
        return false;
      },
    });
    return () => registerSubStepper(null);
  }, [entered, lensIdx, registerSubStepper]);

  useEffect(() => {
    if (!entered) {
      onParticleChange({
        shape: "ambient_nebula",
        offsetY: 0.06,
        scale: 0.82,
        opacity: 0.72,
      });
    } else {
      onParticleChange({
        shape: LENS_SHAPES[lens],
        offsetY: 0.36,
        scale: 0.48,
        opacity: 0.96,
      });
    }
  }, [entered, lens, onParticleChange]);

  return (
    <div className="flex h-full w-full flex-col justify-between px-5 py-2.5 [@media(min-height:740px)]:py-3 sm:px-8 sm:py-5">
      {/* Top Batch 0615 Editorial Metadata */}
      <div className="flex items-center justify-between text-[11px] font-medium tracking-[0.14em] text-white/55 uppercase">
        <span>Mileage Mafia · 2026</span>
        <span className="tabular-nums">
          {summary.totalRunners} Runners · {summary.effectiveWeek} Wks
        </span>
      </div>

      {/* Center / Lower Stage */}
      <div className="flex flex-1 flex-col justify-center">
        <AnimatePresence mode="wait" initial={false}>
          {!entered ? (
            <motion.div
              key="cover"
              initial={reduceMotion ? { opacity: 1 } : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -14 }}
              transition={{
                duration: motionTokens.duration.normal,
                ease: motionTokens.easing.smooth,
              }}
              className="mx-auto flex max-w-md flex-col items-center text-center"
            >
              <motion.span
                initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: motionTokens.duration.normal,
                  delay: 0.05,
                }}
                className="text-xs font-medium tracking-[0.26em] text-white/60 uppercase"
              >
                Season Two · 2026
              </motion.span>

              <KineticWords
                as="h1"
                delay={0.14}
                stagger={0.08}
                className="mm-wrapped-serif mt-4 text-6xl leading-[0.94] text-white sm:text-8xl"
                segments={[
                  { text: "The Year" },
                  {
                    text: "in Miles.",
                    italic: true,
                    className: "text-white/90",
                  },
                ]}
              />

              <motion.p
                initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: motionTokens.duration.slow,
                  delay: 0.48,
                  ease: motionTokens.easing.smooth,
                }}
                className="mt-4 max-w-xs text-sm leading-relaxed text-white/65 sm:text-base"
              >
                A whole year of showing up. Here&apos;s what we did.
              </motion.p>

              <motion.button
                type="button"
                initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: motionTokens.duration.slow,
                  delay: 0.65,
                  ease: motionTokens.easing.smooth,
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  setEntered(true);
                }}
                className="mm-liquid-pill mt-10 inline-flex min-h-[48px] cursor-pointer items-center gap-2.5 rounded-full px-7 py-2.5 text-sm font-semibold tracking-wide text-white transition-transform duration-150 active:scale-[0.96]"
              >
                <span>Tap to enter</span>
                <span aria-hidden="true" className="text-white/70">
                  →
                </span>
              </motion.button>
            </motion.div>
          ) : (
            <motion.div
              key="distance-reveal"
              initial={reduceMotion ? { opacity: 1 } : { opacity: 0 }}
              animate={{ opacity: 1 }}
              className="mx-auto flex h-full w-full max-w-md flex-col justify-end pb-1"
            >
              {/* Open Upper 3D Viewport Window (compact-safe on iPhone 12 mini / SE) */}
              <div
                aria-hidden="true"
                className="min-h-[36px] flex-1 [@media(min-height:740px)]:min-h-[112px] sm:min-h-[155px]"
              />

              {/* Act 1: "Together, the Mileage Mafia ran" */}
              <div className="text-center">
                <KineticWords
                  as="p"
                  delay={0.06}
                  stagger={0.075}
                  className="mm-wrapped-serif text-xl text-white/85 [@media(min-height:740px)]:text-2xl sm:text-3xl"
                  segments={[
                    { text: "Together," },
                    {
                      text: "the Mileage Mafia",
                      italic: true,
                      className: "text-white",
                    },
                    { text: "ran" },
                  ]}
                />

                {/* Act 2: 2.15s Slow-Ramp Counter */}
                <motion.div
                  initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: motionTokens.duration.slow,
                    delay: 0.24,
                    ease: motionTokens.easing.smooth,
                  }}
                  className="mt-0.5 flex items-baseline justify-center gap-2.5"
                >
                  <SlowRampCounter
                    value={summary.totalClubKm}
                    startFrom={500}
                    durationMs={2150}
                    className="text-[48px] font-bold leading-none tracking-[-0.04em] text-white tabular-nums drop-shadow-[0_14px_34px_rgba(0,0,0,0.75)] [@media(min-height:740px)]:text-[58px] sm:text-[82px]"
                  />
                  <span className="mm-wrapped-serif italic text-2xl text-white/75 sm:text-3xl">
                    km
                  </span>
                </motion.div>
              </div>

              {/* Act 3: Animated Liquid Glass Distance Visualizer Stage */}
              <motion.div
                initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...springs.gentle, delay: reduceMotion ? 0 : 0.68 }}
                className="mm-liquid-glass mt-2.5 w-full rounded-[24px] p-3.5 text-left [@media(min-height:740px)]:mt-3.5 [@media(min-height:740px)]:p-4 sm:p-5"
              >
                <AnimatePresence mode="wait" initial={false} custom={lensDir}>
                  <motion.div
                    key={lens}
                    initial={
                      reduceMotion
                        ? { opacity: 1 }
                        : { opacity: 0, x: lensDir * motionTokens.distance.xl }
                    }
                    animate={{ opacity: 1, x: 0 }}
                    exit={
                      reduceMotion
                        ? { opacity: 0 }
                        : { opacity: 0, x: lensDir * -motionTokens.distance.xl }
                    }
                    transition={{
                      duration: motionTokens.duration.normal,
                      ease: motionTokens.easing.smooth,
                    }}
                  >
                    {lens === "india" && (
                      <IndiaCrossingsVisualizer
                        crossings={summary.indiaCrossings}
                        remainderPct={summary.indiaCrossingRemainderPct}
                        reduceMotion={reduceMotion}
                      />
                    )}
                    {lens === "marathons" && (
                      <MarathonsMatrixVisualizer
                        marathons={summary.marathonsEquivalent}
                        reduceMotion={reduceMotion}
                      />
                    )}
                    {lens === "laps" && (
                      <TrackLapsVisualizer
                        laps={summary.trackLaps400m}
                        effectiveWeek={summary.effectiveWeek}
                        reduceMotion={reduceMotion}
                      />
                    )}
                    {lens === "hours" && (
                      <HoursCalendarVisualizer
                        totalClubKm={summary.totalClubKm}
                        reduceMotion={reduceMotion}
                      />
                    )}
                  </motion.div>
                </AnimatePresence>

                {/* Swipe progress ticks (no pills) */}
                <div className="mt-3 flex flex-col items-center gap-1.5">
                  <div
                    role="tablist"
                    aria-label="Distance comparisons"
                    className="flex items-center gap-2"
                  >
                    {LENS_ORDER.map((id, i) => {
                      const active = i === lensIdx;
                      return (
                        <button
                          key={id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          aria-label={
                            id === "india"
                              ? "India crossings"
                              : id === "marathons"
                              ? "Marathons"
                              : id === "laps"
                              ? "Track laps"
                              : "Hours on foot"
                          }
                          onClick={() => {
                            if (i === lensIdx) return;
                            noteSwipe();
                            setLensDir(i > lensIdx ? 1 : -1);
                            setLens(id);
                          }}
                          className="flex h-5 cursor-pointer items-center px-0.5 focus-visible:outline-none"
                        >
                          <span
                            style={{
                              backgroundColor: active
                                ? "rgba(255,255,255,0.95)"
                                : "rgba(255,255,255,0.24)",
                              transform: active ? "scaleX(1)" : "scaleX(0.35)",
                            }}
                            className="block h-[3px] w-4 rounded-full transition-[transform,background-color] duration-200"
                          />
                        </button>
                      );
                    })}
                  </div>
                  {showLensHint && (
                    <span className="text-[10px] font-medium tracking-[0.26em] text-white/45 uppercase">
                      Tap or swipe →
                    </span>
                  )}
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom Advance */}
      <div className="mt-2 flex shrink-0 justify-center">
        {entered ? (
          <motion.button
            type="button"
            initial={reduceMotion ? { opacity: 1 } : { opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.95, duration: motionTokens.duration.normal }}
            onClick={() => {
              onAdvance();
            }}
            className="mm-liquid-pill inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-full px-6 py-2 text-xs font-semibold tracking-wide text-white transition-transform duration-150 active:scale-[0.96]"
          >
            <span>Continue</span>
            <span aria-hidden="true">→</span>
          </motion.button>
        ) : (
          <span className="text-[11px] tracking-[0.16em] text-white/40 uppercase">
            Swipe or tap anywhere
          </span>
        )}
      </div>
    </div>
  );
}
