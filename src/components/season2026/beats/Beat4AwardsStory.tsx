"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { motion, useReducedMotion, type PanInfo } from "motion/react";
import { motionTokens } from "@/lib/motion-tokens";
import type { Superlative2026Award } from "@/lib/snapshot2026";
import MonolithPlaque from "../MonolithPlaque";
import { noteSwipe, useSwipeHint } from "../useSwipeHint";
import type { ParticleShapeId } from "../particles/particleShapes";
import { getRunnerAura } from "../runnerAura";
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

const SWIPE_OFFSET_PX = 46;
const SWIPE_VELOCITY_PX = 340;

export default function Beat4AwardsStory({
  awards,
  onRunnerFocus,
  onParticleChange,
  onAdvance,
}: {
  awards: Superlative2026Award[];
  onRunnerFocus: (runnerId: string | null) => void;
  onParticleChange: (scene: ParticleSceneDirective) => void;
  onAdvance: () => void;
}) {
  const reduceMotion = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [swipeDir, setSwipeDir] = useState<1 | -1>(1);
  const showHint = useSwipeHint();
  const [showTop3, setShowTop3] = useState(false);

  const bgTouchStartRef = useRef<{ x: number; y: number } | null>(null);
  const horizWheelLockRef = useRef<number>(0);

  const activeAward = awards[index] ?? awards[0];
  const winnerAura = getRunnerAura(activeAward?.winnerId);

  useEffect(() => {
    if (activeAward) {
      onRunnerFocus(activeAward.winnerId);
      onParticleChange({
        shape: AWARD_SHAPES[activeAward.id] ?? "trophy",
        offsetY: 0.34,
        scale: 0.42,
        opacity: 0.96,
      });
    }
  }, [activeAward, onRunnerFocus, onParticleChange]);

  const stepAward = useCallback(
    (delta: 1 | -1) => {
      const next = index + delta;
      if (next < 0) return;
      noteSwipe();
      if (next >= awards.length) {
        onAdvance();
        return;
      }
      setSwipeDir(delta);
      setShowTop3(false);
      setIndex(next);
    },
    [index, awards.length, onAdvance]
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        stepAward(1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        stepAward(-1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [stepAward]);

  const handleDragEnd = useCallback(
    (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
      const { offset, velocity } = info;
      if (offset.x < -SWIPE_OFFSET_PX || velocity.x < -SWIPE_VELOCITY_PX) {
        stepAward(1);
      } else if (offset.x > SWIPE_OFFSET_PX || velocity.x > SWIPE_VELOCITY_PX) {
        stepAward(-1);
      }
    },
    [stepAward]
  );

  if (!activeAward) return null;

  const isLastAward = index >= awards.length - 1;

  return (
    <div
      onWheel={(e) => {
        if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 28) {
          const now = performance.now();
          if (now - horizWheelLockRef.current < 480) return;
          horizWheelLockRef.current = now;
          if (e.deltaX > 0) stepAward(1);
          else stepAward(-1);
        }
      }}
      className="flex h-full w-full flex-col justify-between px-4 py-3 sm:px-8 sm:py-5"
    >
      {/* Minimal Pill-Free Header Eyebrow */}
      <div className="flex shrink-0 items-center justify-between px-1 text-[11px] font-medium tracking-[0.18em] text-white/55 uppercase">
        <span>Hall of Fame</span>
        <span className="font-mono tabular-nums text-white/65">
          {String(index + 1).padStart(2, "0")} /{" "}
          {String(awards.length).padStart(2, "0")}
        </span>
      </div>

      {/* Upper 3D Particle Sculpture Zone (also accepts horizontal swipe gestures on mobile) */}
      <div
        aria-hidden="true"
        onTouchStart={(e) => {
          bgTouchStartRef.current = {
            x: e.touches[0]?.clientX ?? 0,
            y: e.touches[0]?.clientY ?? 0,
          };
        }}
        onTouchEnd={(e) => {
          const start = bgTouchStartRef.current;
          bgTouchStartRef.current = null;
          if (!start) return;
          const dx = (e.changedTouches[0]?.clientX ?? start.x) - start.x;
          const dy = (e.changedTouches[0]?.clientY ?? start.y) - start.y;
          if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.15) {
            if (dx < 0) stepAward(1);
            else stepAward(-1);
          }
        }}
        className="min-h-[120px] flex-1 sm:min-h-[168px]"
      />

      {/* Center Stage: 3D Brushed Anodized Metal Monolith Plaque + Subtle Borderless Swipe Whisper */}
      <div className="mx-auto flex w-full max-w-md shrink-0 flex-col items-center pb-1">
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
          onDragEnd={handleDragEnd}
        />

        {/* Subtle Unboxed Progress Ticks + Gentle "Swipe" Whisper Under Plaque */}
        <div className="mt-5 flex flex-col items-center gap-2">
          <div
            role="tablist"
            aria-label="Hall of Fame awards"
            className="flex items-center gap-2"
          >
            {awards.map((aw, idx) => {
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
                    x: [0, -4, 0],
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
            className="flex items-center gap-2 text-[10px] font-medium tracking-[0.28em] text-white/60 uppercase"
          >
            <span className="text-white/40">←</span>
            <span>{isLastAward ? "Swipe for Hall of Shame" : "Swipe"}</span>
          </motion.div>
          )}
        </div>
      </div>
    </div>
  );
}
