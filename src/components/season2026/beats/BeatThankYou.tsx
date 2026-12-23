"use client";

import React, { useEffect } from "react";
import { motion, useReducedMotion } from "motion/react";
import { motionTokens } from "@/lib/motion-tokens";
import type { Runner2026Record } from "@/lib/snapshot2026";
import { KineticWords } from "../KineticWords";
import { getRunnerAura } from "../runnerAura";
import type { ParticleSceneDirective } from "./Beat1Odometer";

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

  useEffect(() => {
    onRunnerFocus(null);
    onParticleChange({
      shape: "ambient_nebula",
      offsetY: 0.06,
      scale: 0.85,
      opacity: 0.55,
    });
  }, [onRunnerFocus, onParticleChange]);

  const fade = (delay: number) => ({
    initial: reduceMotion ? { opacity: 1 } : { opacity: 0, y: 10 },
    animate: { opacity: 1, y: 0 },
    transition: {
      duration: motionTokens.duration.slow,
      delay: reduceMotion ? 0 : delay,
      ease: motionTokens.easing.smooth,
    },
  });

  return (
    <div className="flex h-full w-full flex-col justify-between px-6 py-3 sm:px-8 sm:py-5">
      <div className="flex shrink-0 items-center justify-between text-[11px] font-medium tracking-[0.18em] text-white/55 uppercase">
        <span>Season 02 · 2026</span>
        <span>Before the standings</span>
      </div>

      <div className="mx-auto my-auto flex w-full max-w-md flex-col items-center text-center">
        <KineticWords
          as="h2"
          delay={0.08}
          stagger={0.09}
          className="mm-wrapped-serif text-5xl leading-[0.98] text-white [@media(min-height:740px)]:text-6xl sm:text-7xl"
          segments={[{ text: "Thank you," }, { text: "boys.", italic: true }]}
        />

        <motion.p
          {...fade(0.7)}
          className="mt-4 max-w-[30ch] text-sm leading-relaxed text-white/75 [@media(min-height:740px)]:mt-5 sm:text-base"
        >
          For every early alarm, every run you didn&apos;t feel like doing, and
          every week you showed up anyway. That&apos;s what made this year.
        </motion.p>

        {/* All runners, in 2026 finishing order, each in their house colour */}
        <motion.ul
          {...fade(1.1)}
          aria-label="2026 runners"
          className="mt-6 flex max-w-sm flex-wrap items-center justify-center gap-x-3.5 gap-y-2 [@media(min-height:740px)]:mt-8"
        >
          {runners.map((r, i) => {
            const aura = getRunnerAura(r.id);
            return (
              <motion.li
                key={r.id}
                initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: motionTokens.duration.normal,
                  delay: reduceMotion ? 0 : 1.2 + i * 0.07,
                  ease: motionTokens.easing.smooth,
                }}
                style={{ color: aura.accentHex }}
                className="text-sm font-semibold tracking-tight sm:text-base"
              >
                {r.name}
              </motion.li>
            );
          })}
        </motion.ul>

        <motion.p
          {...fade(1.2 + runners.length * 0.07 + 0.35)}
          className="mm-wrapped-serif mt-7 text-2xl italic text-white [@media(min-height:740px)]:mt-9 sm:text-3xl"
        >
          See you in 2027.
        </motion.p>
      </div>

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
