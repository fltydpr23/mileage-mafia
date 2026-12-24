"use client";

import React, { useCallback, useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { motionTokens } from "@/lib/motion-tokens";
import type { Superlative2026Award } from "@/lib/snapshot2026";
import FlameBackdrop from "../FlameBackdrop";
import MonolithPlaque from "../MonolithPlaque";
import type { ParticleShapeId } from "../particles/particleShapes";
import { getRunnerAura } from "../runnerAura";
import type { SubStepController } from "../Season2026WrappedClient";
import { noteSwipe, useSwipeHint } from "../useSwipeHint";
import type { ParticleSceneDirective } from "./Beat1Odometer";

const AWARD_SHAPES: Record<string, ParticleShapeId> = {
  crown_champion: "trophy",
  volume_overlord: "locomotive",
  peak_week_monster: "mountain_peak",
  iron_metronome: "sun_metronome",
  quota_hitman: "bullseye",
  second_half_closer: "negative_split",
  fastest_5k: "bullseye",
  fastest_10k: "negative_split",
};

const BEAT_AWARD_ORDER = [
  "crown_champion",
  "volume_overlord",
  "fastest_5k",
  "fastest_10k",
  "peak_week_monster",
  "iron_metronome",
];

export default function Beat4AwardsStory({
  awards,
  onRunnerFocus,
  onParticleChange,
  registerSubStepper,
  onAdvance,
}: {
  awards: Superlative2026Award[];
  onRunnerFocus: (runnerId: string | null) => void;
  onParticleChange: (scene: ParticleSceneDirective) => void;
  registerSubStepper?: (ctrl: SubStepController | null) => void;
  onAdvance: () => void;
}) {
  const reduceMotion = useReducedMotion();
  const visibleAwards = React.useMemo(() => {
    return BEAT_AWARD_ORDER.map((id) => awards.find((a) => a.id === id)).filter(
      (a): a is Superlative2026Award => Boolean(a)
    );
  }, [awards]);
  const [index, setIndex] = useState(0);
  const [swipeDir, setSwipeDir] = useState<1 | -1>(1);
  const showHint = useSwipeHint();
  const [showTop3, setShowTop3] = useState(false);
  const [flamesIgnited, setFlamesIgnited] = useState(false);

  const activeAward = visibleAwards[index] ?? visibleAwards[0];
  const isFlameAward =
    activeAward?.id === "fastest_5k" || activeAward?.id === "fastest_10k";
  const winnerAura = getRunnerAura(activeAward?.winnerId);

  // Always land on Fastest 5K / 10K in the calm blackout state before ignition
  useEffect(() => {
    setFlamesIgnited(false);
  }, [activeAward?.id]);

  useEffect(() => {
    if (activeAward) {
      onRunnerFocus(activeAward.winnerId);
      onParticleChange({
        shape: AWARD_SHAPES[activeAward.id] ?? "trophy",
        offsetY: 0.34,
        scale: 0.42,
        opacity: isFlameAward ? (flamesIgnited ? 0.1 : 0) : 0.96,
      });
    }
  }, [activeAward, isFlameAward, flamesIgnited, onRunnerFocus, onParticleChange]);

  const stepAward = useCallback(
    (delta: 1 | -1): boolean => {
      if (isFlameAward) {
        if (delta === 1 && !flamesIgnited) {
          setFlamesIgnited(true);
          return true;
        }
        if (delta === -1 && flamesIgnited) {
          setFlamesIgnited(false);
          return true;
        }
      }
      const next = index + delta;
      if (next < 0) return false;
      if (next >= visibleAwards.length) return false;
      setSwipeDir(delta);
      setShowTop3(false);
      setIndex(next);
      return true;
    },
    [index, visibleAwards.length, isFlameAward, flamesIgnited]
  );

  useEffect(() => {
    if (!registerSubStepper) return;
    registerSubStepper({
      next: () => stepAward(1),
      prev: () => stepAward(-1),
    });
    return () => registerSubStepper(null);
  }, [registerSubStepper, stepAward]);

  void onAdvance;

  if (!activeAward) return null;

  const isLastAward = index >= visibleAwards.length - 1;

  const showPlaque = !isFlameAward || flamesIgnited;

  return (
    <div className="relative flex h-full w-full flex-col justify-between px-4 py-2.5 [@media(min-height:740px)]:py-3 sm:px-8 sm:py-5">
      {/* Full-bleed cinema blackout (slow fade on arrival) + 60fps canvas flames (on tap/swipe) */}
      <FlameBackdrop
        blackout={isFlameAward}
        flames={isFlameAward && flamesIgnited}
      />

      {/* Minimal Pill-Free Header Eyebrow */}
      <div className="relative z-10 flex shrink-0 items-center justify-between px-1 text-[11px] font-medium tracking-[0.18em] text-white/55 uppercase">
        <span>Hall of Fame</span>
        <span className="font-mono tabular-nums text-white/65">
          {String(index + 1).padStart(2, "0")} /{" "}
          {String(visibleAwards.length).padStart(2, "0")}
        </span>
      </div>

      {/* Upper 3D Particle Sculpture Zone (compact-safe on iPhone 12 mini / SE) */}
      <div
        aria-hidden="true"
        className="min-h-[44px] flex-1 [@media(min-height:740px)]:min-h-[120px] sm:min-h-[168px]"
      />

      {/* Center Stage: 3D Brushed Anodized Metal Monolith Plaque */}
      <div className="relative z-10 mx-auto flex w-full max-w-md shrink-0 flex-col items-center pb-1">
        <motion.div
          initial={false}
          animate={
            showPlaque
              ? reduceMotion
                ? { opacity: 1 }
                : { opacity: 1, y: 0, scale: 1 }
              : reduceMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 26, scale: 0.96 }
          }
          transition={{
            duration: isFlameAward && flamesIgnited ? 0.65 : 0.35,
            delay: isFlameAward && flamesIgnited && !reduceMotion ? 0.45 : 0,
            ease: [0.22, 1, 0.36, 1],
          }}
          className={`relative z-10 w-full ${!showPlaque ? "pointer-events-none" : ""}`}
        >
          <MonolithPlaque
            award={activeAward}
            variant="fame"
            recipientEyebrow="Awarded To"
            contendersToggleLabel="Runners-up"
            swipeDir={swipeDir}
            showContenders={showTop3}
            onToggleContenders={() => {
              const next = !showTop3;
              setShowTop3(next);
              if (!next) onRunnerFocus(activeAward.winnerId);
            }}
            onRunnerFocus={onRunnerFocus}
          />
        </motion.div>

        {/* Subtle Unboxed Progress Ticks + Gentle "Tap or swipe" Whisper */}
        <div className="mt-3.5 flex flex-col items-center gap-1.5 [@media(min-height:740px)]:mt-5 [@media(min-height:740px)]:gap-2">
          <div
            role="tablist"
            aria-label="Hall of Fame awards"
            className="flex items-center gap-2"
          >
            {visibleAwards.map((aw, idx) => {
              const active = idx === index;
              return (
                <button
                  key={aw.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  aria-label={aw.title}
                  onClick={() => {
                    if (idx === index) return;
                    setSwipeDir(idx > index ? 1 : -1);
                    noteSwipe();
                    setShowTop3(false);
                    setIndex(idx);
                  }}
                  className="flex h-5 cursor-pointer items-center px-0.5 focus-visible:outline-none"
                >
                  <span
                    style={{
                      backgroundColor: active
                        ? winnerAura.accentHex
                        : "rgba(255,255,255,0.24)",
                      transform: active ? "scaleX(1)" : "scaleX(0.35)",
                    }}
                    className="block h-[3px] w-4 rounded-full transition-[transform,background-color] duration-200"
                  />
                </button>
              );
            })}
          </div>

          {showHint && (
            <motion.div
              aria-hidden="true"
              animate={
                reduceMotion
                  ? { opacity: 0.55 }
                  : {
                      x: [0, 4, 0],
                      opacity: [0.45, 0.88, 0.45],
                    }
              }
              transition={
                reduceMotion
                  ? { duration: motionTokens.duration.fast }
                  : {
                      duration: motionTokens.duration.crawl * 2,
                      repeat: Infinity,
                      ease: motionTokens.easing.smooth,
                    }
              }
              className="flex items-center gap-2 text-[10px] font-medium tracking-[0.26em] text-white/60 uppercase"
            >
              <span>
                {isFlameAward && !flamesIgnited
                  ? "Tap to ignite"
                  : isLastAward
                    ? "Tap for Hall of Shame"
                    : "Tap or swipe"}
              </span>
              <span className="text-white/40">→</span>
            </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}
