"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import ShareButton from "@/components/ShareButton";
import { motionTokens } from "@/lib/motion-tokens";
import type { Season2026Snapshot } from "@/lib/snapshot2026";
import LiquidChromeBackdrop from "./LiquidChromeBackdrop";
import WrappedMusic from "./WrappedMusic";
import ParticleMorphStage from "./particles/ParticleMorphStage";
import { getRunnerAura } from "./runnerAura";
import { wrappedFontVariables } from "./wrappedFonts";
import Beat1Odometer, {
  type ParticleSceneDirective,
} from "./beats/Beat1Odometer";
import Beat2Quiz from "./beats/Beat2Quiz";
import Beat3Pedestal from "./beats/Beat3Pedestal";
import Beat4AwardsStory from "./beats/Beat4AwardsStory";
import Beat5HallOfShame from "./beats/Beat5HallOfShame";
import Beat5RaceReplay from "./beats/Beat5RaceReplay";
import Beat6TargetBlueprint from "./beats/Beat6TargetBlueprint";
import Beat6Standings from "./beats/Beat6Standings";

const BEAT_META: readonly {
  title: string;
  defaultAccent: [number, number, number];
  defaultScene: ParticleSceneDirective;
}[] = [
  {
    title: "Intro",
    defaultAccent: [0.18, 0.56, 1.0],
    defaultScene: { shape: "ambient_nebula", offsetY: 0.06, scale: 0.85, opacity: 0.72 },
  },
  {
    title: "July Quiz",
    defaultAccent: [0.95, 0.72, 0.16],
    defaultScene: { shape: "question_mark", offsetY: 0.45, scale: 0.34, opacity: 0.88 },
  },
  {
    title: "Podium",
    defaultAccent: [0.14, 0.56, 1.0],
    defaultScene: { shape: "podium_crown", offsetY: 0.46, scale: 0.34, opacity: 0.92 },
  },
  {
    title: "Hall of Fame",
    defaultAccent: [0.14, 0.56, 1.0],
    defaultScene: { shape: "trophy", offsetY: 0.36, scale: 0.40, opacity: 0.96 },
  },
  {
    title: "Hall of Shame",
    defaultAccent: [1.0, 0.76, 0.14],
    defaultScene: { shape: "rupee_coin", offsetY: 0.44, scale: 0.34, opacity: 0.90 },
  },
  {
    title: "52-Wk Race",
    defaultAccent: [0.14, 0.56, 1.0],
    defaultScene: { shape: "race_stream", offsetY: 0.0, scale: 0.95, opacity: 0.46 },
  },
  {
    title: "2027 Guide",
    defaultAccent: [0.18, 0.62, 0.96],
    defaultScene: { shape: "standings_dust", offsetY: 0.32, scale: 0.85, opacity: 0.0 },
  },
  {
    title: "Standings",
    defaultAccent: [0.14, 0.56, 1.0],
    defaultScene: { shape: "standings_dust", offsetY: 0.32, scale: 0.82, opacity: 0.38 },
  },
];

export default function Season2026WrappedClient({
  snapshot,
  registrationOpen,
}: {
  snapshot: Season2026Snapshot;
  registrationOpen: boolean;
}) {
  const { runners, summary, awards, shameAwards, fineReceipts } = snapshot;
  const reduceMotion = useReducedMotion();

  const [muted, setMuted] = useState(false);
  const [beatIdx, setBeatIdx] = useState(0);
  const [direction, setDirection] = useState<1 | -1>(1);
  const [focusedRunnerId, setFocusedRunnerId] = useState<string | null>(null);
  const [particleScene, setParticleScene] = useState<ParticleSceneDirective>(
    BEAT_META[0].defaultScene
  );

  const touchStartRef = useRef<{
    y: number;
    x: number;
    inScrollable: boolean;
  } | null>(null);
  const wheelLockRef = useRef<number>(0);

  const totalBeats = BEAT_META.length;
  const standingsIdx = totalBeats - 1;

  const goToBeat = useCallback(
    (next: number) => {
      const clamped = Math.max(0, Math.min(totalBeats - 1, next));
      if (clamped === beatIdx) return;
      setDirection(clamped > beatIdx ? 1 : -1);
      if (clamped <= 1) setFocusedRunnerId(null);
      setParticleScene(BEAT_META[clamped]?.defaultScene ?? BEAT_META[0].defaultScene);
      setBeatIdx(clamped);
    },
    [beatIdx, totalBeats]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowDown" || e.key === "PageDown") {
        if (beatIdx < totalBeats - 1) {
          e.preventDefault();
          goToBeat(beatIdx + 1);
        }
      } else if (e.key === "ArrowUp" || e.key === "PageUp") {
        if (beatIdx > 0) {
          e.preventDefault();
          goToBeat(beatIdx - 1);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [beatIdx, totalBeats, goToBeat]);

  const activeAccent: [number, number, number] = focusedRunnerId
    ? getRunnerAura(focusedRunnerId).shaderRgb
    : BEAT_META[beatIdx]?.defaultAccent ?? BEAT_META[0].defaultAccent;

  const backHref = registrationOpen ? "/registrations-2027" : "/waiting-room";

  if (runners.length === 0) {
    return (
      <div
        className={`mm-wrapped-root relative flex h-[100dvh] w-full flex-col items-center justify-center overflow-hidden bg-[#040507] px-6 text-center text-white ${wrappedFontVariables}`}
      >
        <LiquidChromeBackdrop accentRgb={[0.16, 0.56, 1.0]} />
        <div className="mm-liquid-glass relative z-10 max-w-sm space-y-3 rounded-[26px] p-7">
          <h1 className="mm-wrapped-serif text-3xl text-white">
            2026 <span className="italic">Wrapped</span>
          </h1>
          <p className="text-xs leading-relaxed text-white/65">
            Unable to reach the 2026 sheet right now. Refresh in a moment.
          </p>
          <div className="pt-2">
            <Link
              href={backHref}
              className="mm-liquid-pill inline-flex min-h-[40px] items-center rounded-full px-5 py-2 text-xs font-semibold text-white"
            >
              ← Back
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      onTouchStart={(e) => {
        const target = e.target as HTMLElement | null;
        const inScrollable = Boolean(
          target?.closest('[data-scrollable="true"]') ||
            target?.closest('input[type="range"]')
        );
        touchStartRef.current = {
          y: e.touches[0]?.clientY ?? 0,
          x: e.touches[0]?.clientX ?? 0,
          inScrollable,
        };
      }}
      onTouchEnd={(e) => {
        const start = touchStartRef.current;
        touchStartRef.current = null;
        if (!start || start.inScrollable) return;
        const dy = (e.changedTouches[0]?.clientY ?? start.y) - start.y;
        const dx = (e.changedTouches[0]?.clientX ?? start.x) - start.x;
        if (Math.abs(dy) > 54 && Math.abs(dy) > Math.abs(dx) * 1.25) {
          if (dy < 0 && beatIdx < totalBeats - 1) goToBeat(beatIdx + 1);
          else if (dy > 0 && beatIdx > 0) goToBeat(beatIdx - 1);
        }
      }}
      onWheel={(e) => {
        if (beatIdx === standingsIdx) return;
        const target = e.target as HTMLElement | null;
        if (target?.closest('[data-scrollable="true"]')) return;
        const now = performance.now();
        if (now - wheelLockRef.current < 650) return;
        if (Math.abs(e.deltaY) > 38) {
          wheelLockRef.current = now;
          if (e.deltaY > 0 && beatIdx < totalBeats - 1) goToBeat(beatIdx + 1);
          else if (e.deltaY < 0 && beatIdx > 0) goToBeat(beatIdx - 1);
        }
      }}
      className={`mm-wrapped-root fixed inset-0 flex h-[100dvh] w-full flex-col overflow-hidden bg-[#040507] text-white select-none ${wrappedFontVariables}`}
      style={{
        paddingTop: "max(10px, env(safe-area-inset-top))",
        paddingBottom: "max(12px, env(safe-area-inset-bottom))",
      }}
    >
      <WrappedMusic muted={muted} />
      {/* Layer 0: Vivid Runner-Synced Liquid Dark Chrome Waves */}
      <LiquidChromeBackdrop accentRgb={activeAccent} />

      {/* Layer 1: Persistent 3D GPU Dotted-Particle Morph Sculpture Canvas */}
      <ParticleMorphStage
        shape={particleScene.shape}
        accentRgb={activeAccent}
        offsetY={particleScene.offsetY}
        scale={particleScene.scale}
        opacity={particleScene.opacity}
      />

      {/* ── TOP 7-SEGMENT STORY PROGRESS BARS & LIQUID GLASS CHROME ── */}
      <header className="relative z-20 mx-auto w-full max-w-xl shrink-0 px-4 pt-1 sm:px-8">
        <nav
          aria-label="2026 Wrapped chapters"
          className="grid grid-cols-8 gap-1.5"
        >
          {BEAT_META.map((meta, idx) => {
            const done = idx < beatIdx;
            const current = idx === beatIdx;
            return (
              <button
                key={meta.title}
                type="button"
                aria-label={`Chapter ${idx + 1}: ${meta.title}`}
                aria-current={current ? "step" : undefined}
                onClick={() => goToBeat(idx)}
                className="group relative flex h-5 cursor-pointer items-center focus-visible:outline-none"
              >
                <span className="relative h-[3px] w-full overflow-hidden rounded-full bg-white/20">
                  <span
                    style={{
                      transform: done || current ? "scaleX(1)" : "scaleX(0)",
                      transformOrigin: "left center",
                    }}
                    className={`block h-full w-full rounded-full transition-transform duration-300 ease-out ${
                      current
                        ? "bg-white shadow-[0_0_8px_rgba(255,255,255,0.9)]"
                        : "bg-white/80"
                    }`}
                  />
                </span>
              </button>
            );
          })}
        </nav>

        <div className="mt-1 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Link
              href={backHref}
              className="mm-liquid-pill inline-flex min-h-[34px] items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-medium text-white/90 transition-transform duration-150 active:scale-[0.96]"
            >
              <span aria-hidden="true">✕</span>
              <span>Close</span>
            </Link>

            {beatIdx > 0 && (
              <button
                type="button"
                onClick={() => goToBeat(beatIdx - 1)}
                aria-label="Previous chapter"
                className="mm-liquid-pill inline-flex min-h-[34px] cursor-pointer items-center rounded-full px-3 py-1 text-xs font-medium text-white/80 transition-transform duration-150 hover:text-white active:scale-[0.96]"
              >
                ← Back
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              aria-label={muted ? "Unmute music" : "Mute music"}
              aria-pressed={muted}
              className="flex h-9 w-9 cursor-pointer items-center justify-center text-white/80 transition-[color,transform] duration-150 hover:text-white active:scale-[0.96]"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
                className="h-[18px] w-[18px]"
              >
                <path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5H4Z" />
                {muted ? (
                  <path d="m16 9.5 5 5m0-5-5 5" />
                ) : (
                  <>
                    <path d="M15.5 9a4.2 4.2 0 0 1 0 6" />
                    <path d="M18 6.5a8 8 0 0 1 0 11" />
                  </>
                )}
              </svg>
            </button>
            {beatIdx < standingsIdx ? (
              <button
                type="button"
                onClick={() => goToBeat(standingsIdx)}
                className="mm-liquid-pill inline-flex min-h-[34px] cursor-pointer items-center gap-1 rounded-full px-3.5 py-1 text-xs font-medium text-white/85 transition-transform duration-150 hover:text-white active:scale-[0.96]"
              >
                <span>Standings</span>
                <span aria-hidden="true">⇥</span>
              </button>
            ) : (
              <ShareButton
                title="Mileage Mafia · 2026 Wrapped"
                text={`The Mileage Mafia logged ${summary.totalClubKm.toLocaleString("en-IN")} km in 2026.`}
                label="Share"
                className="!min-h-[34px] !px-3.5 !py-1 !text-[11px]"
              />
            )}
          </div>
        </div>
      </header>

      {/* ── ACTIVE FULL-VIEWPORT BEAT STAGE ── */}
      <main className="relative z-10 mx-auto flex min-h-0 w-full max-w-xl flex-1 flex-col overflow-hidden">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={`beat-${beatIdx}`}
            initial={
              reduceMotion ? { opacity: 1 } : { opacity: 0, y: direction * 18 }
            }
            animate={{ opacity: 1, y: 0 }}
            exit={
              reduceMotion ? { opacity: 0 } : { opacity: 0, y: direction * -14 }
            }
            transition={{
              duration: motionTokens.duration.normal,
              ease: motionTokens.easing.smooth,
            }}
            className="flex h-full min-h-0 w-full flex-1 flex-col"
          >
            {beatIdx === 0 && (
              <Beat1Odometer
                summary={summary}
                onParticleChange={setParticleScene}
                onAdvance={() => goToBeat(1)}
              />
            )}
            {beatIdx === 1 && (
              <Beat2Quiz
                runners={runners}
                onRunnerFocus={setFocusedRunnerId}
                onParticleChange={setParticleScene}
                onAdvance={() => goToBeat(2)}
              />
            )}
            {beatIdx === 2 && (
              <Beat3Pedestal
                runners={runners}
                effectiveWeek={summary.effectiveWeek}
                onRunnerFocus={setFocusedRunnerId}
                onParticleChange={setParticleScene}
                onAdvance={() => goToBeat(3)}
              />
            )}
            {beatIdx === 3 && (
              <Beat4AwardsStory
                awards={awards}
                onRunnerFocus={setFocusedRunnerId}
                onParticleChange={setParticleScene}
                onAdvance={() => goToBeat(4)}
              />
            )}
            {beatIdx === 4 && (
              <Beat5HallOfShame
                shameAwards={shameAwards}
                fineReceipts={fineReceipts}
                summary={summary}
                onRunnerFocus={setFocusedRunnerId}
                onParticleChange={setParticleScene}
                onAdvance={() => goToBeat(5)}
              />
            )}
            {beatIdx === 5 && (
              <Beat5RaceReplay
                runners={runners}
                effectiveWeek={summary.effectiveWeek}
                onRunnerFocus={setFocusedRunnerId}
                onAdvance={() => goToBeat(6)}
              />
            )}
            {beatIdx === 6 && (
              <Beat6TargetBlueprint
                runners={runners}
                summary={summary}
                registrationOpen={registrationOpen}
                onRunnerFocus={setFocusedRunnerId}
                onParticleChange={setParticleScene}
                onAdvance={() => goToBeat(7)}
              />
            )}
            {beatIdx === 7 && (
              <Beat6Standings
                runners={runners}
                effectiveWeek={summary.effectiveWeek}
                registrationOpen={registrationOpen}
                onRunnerFocus={setFocusedRunnerId}
                onRestart={() => goToBeat(0)}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}
