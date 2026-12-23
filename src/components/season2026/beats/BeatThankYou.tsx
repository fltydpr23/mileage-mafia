"use client";

import React, { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { motionTokens } from "@/lib/motion-tokens";
import type { Runner2026Record } from "@/lib/snapshot2026";
import { getRunnerAura } from "../runnerAura";
import type { ParticleSceneDirective } from "./Beat1Odometer";

const TOTAL_STEPS = 4;

const OPENING_LINES = [
  "On our own, half these runs would never have happened.",
  "Together, we averaged over a km every single day in 2026",
  "and hopefully built a habit that actually stuck.",
];

const CLOSING_LINES = [
  "For every early alarm,",
  "every run you didn\u2019t feel like doing,",
  "and for every week you showed up anyway.",
  "That\u2019s what made this year.",
];

export default function BeatThankYou({
  runners,
  onRunnerFocus,
  onParticleChange,
  onAdvance,
}: {
  runners: Runner2026Record[];
  onRunnerFocus: (runnerId: string | null) => void;
  onParticleChange: (scene: ParticleSceneDirective) => void;
  onAdvance: () => void;
}) {
  const reduceMotion = useReducedMotion();
  const [step, setStep] = useState(0);

  useEffect(() => {
    onRunnerFocus(null);
    onParticleChange({
      shape: "ambient_nebula",
      offsetY: 0.06,
      scale: 0.85,
      opacity: 0.55,
    });
  }, [onRunnerFocus, onParticleChange]);

  const isDone = step >= TOTAL_STEPS - 1;

  const handleAdvanceStep = (e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (step < TOTAL_STEPS - 1) {
      setStep((s) => s + 1);
    }
  };

  const ease = motionTokens.easing.smooth;

  const lineAnim = (visible: boolean, delay: number, dimmed = false) => ({
    initial: reduceMotion
      ? { opacity: 0 }
      : { opacity: 0, y: 10, filter: "blur(5px)" },
    animate: visible
      ? reduceMotion
        ? { opacity: dimmed ? 0.45 : 1 }
        : { opacity: dimmed ? 0.45 : 1, y: 0, filter: "blur(0px)" }
      : reduceMotion
        ? { opacity: 0 }
        : { opacity: 0, y: 10, filter: "blur(5px)" },
    transition: {
      duration: 0.85,
      delay: visible && !reduceMotion ? delay : 0,
      ease,
    },
  });

  return (
    <div
      onClick={!isDone ? handleAdvanceStep : undefined}
      className={`flex h-full w-full flex-col justify-between px-6 py-3 sm:px-8 sm:py-5 ${
        !isDone ? "cursor-pointer select-none" : ""
      }`}
    >
      {/* Top minimal chrome */}
      <div className="flex shrink-0 items-center justify-between text-[11px] font-medium tracking-[0.18em] text-white/50 uppercase">
        <span>Season 02 · 2026</span>
        <span>Before the standings</span>
      </div>

      {/* Zero-jump fixed layout canvas */}
      <div className="mx-auto my-auto flex w-full max-w-md flex-col items-center text-center">
        {/* Step 0: Opening lines */}
        <div className="mb-5 space-y-1 [@media(min-height:740px)]:mb-6">
          {OPENING_LINES.map((line, i) => (
            <motion.p
              key={line}
              {...lineAnim(step >= 0, 0.1 + i * 0.35, step > 0 && !isDone)}
              className="text-sm leading-relaxed text-white/90 sm:text-[15.5px]"
            >
              {line}
            </motion.p>
          ))}
        </div>

        {/* Step 1: Centerpiece Thank you, boys. */}
        <motion.h2
          initial={
            reduceMotion
              ? { opacity: 0 }
              : { opacity: 0, y: 14, scale: 0.97, filter: "blur(6px)" }
          }
          animate={
            step >= 1
              ? reduceMotion
                ? { opacity: 1 }
                : { opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }
              : reduceMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 14, scale: 0.97, filter: "blur(6px)" }
          }
          transition={{ duration: 0.95, ease }}
          className="mm-wrapped-serif text-5xl leading-[0.98] text-white [@media(min-height:740px)]:text-6xl sm:text-7xl"
        >
          Thank you, <span className="italic">boys.</span>
        </motion.h2>

        {/* Step 2: Closing lines */}
        <div className="mt-5 space-y-1 [@media(min-height:740px)]:mt-6">
          {CLOSING_LINES.map((line, i) => (
            <motion.p
              key={line}
              {...lineAnim(step >= 2, i * 0.3, step > 2 && !isDone)}
              className="text-sm leading-relaxed text-white/85 sm:text-[15px]"
            >
              {line}
            </motion.p>
          ))}
        </div>

        {/* Step 3: Runner names + See you in 2027. */}
        <ul
          aria-label="2026 runners"
          className="mt-6 flex max-w-sm flex-wrap items-center justify-center gap-x-3.5 gap-y-2 [@media(min-height:740px)]:mt-7"
        >
          {runners.map((r, i) => {
            const aura = getRunnerAura(r.id);
            return (
              <motion.li
                key={r.id}
                initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
                animate={
                  step >= 3
                    ? { opacity: 1, y: 0 }
                    : reduceMotion
                      ? { opacity: 0 }
                      : { opacity: 0, y: 8 }
                }
                transition={{
                  duration: 0.6,
                  delay: step >= 3 && !reduceMotion ? 0.08 + i * 0.055 : 0,
                  ease,
                }}
                style={{ color: aura.accentHex }}
                className="text-sm font-semibold tracking-tight sm:text-base"
              >
                {r.name}
              </motion.li>
            );
          })}
        </ul>

        <motion.p
          {...lineAnim(step >= 3, 0.25 + runners.length * 0.055)}
          className="mm-wrapped-serif mt-6 text-2xl italic text-white [@media(min-height:740px)]:mt-8 sm:text-3xl"
        >
          See you in 2027.
        </motion.p>
      </div>

      {/* Bottom tactile controls */}
      <div className="flex shrink-0 flex-col items-center gap-2.5">
        <div aria-hidden="true" className="flex items-center gap-1.5">
          {Array.from({ length: TOTAL_STEPS }).map((_, i) => (
            <span
              key={i}
              className={`h-1 rounded-full transition-all duration-500 ${
                i === step
                  ? "w-5 bg-white/90"
                  : i < step
                    ? "w-1.5 bg-white/45"
                    : "w-1.5 bg-white/20"
              }`}
            />
          ))}
        </div>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            if (isDone) onAdvance();
            else handleAdvanceStep();
          }}
          className="mm-liquid-pill inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-full px-6 py-1.5 text-xs font-semibold tracking-wide text-white transition-transform duration-150 active:scale-[0.96]"
        >
          <span>{isDone ? "2026 Standings" : "Tap to continue"}</span>
          <span aria-hidden="true">→</span>
        </button>
      </div>
    </div>
  );
}
