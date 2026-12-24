"use client";

import React, { useMemo, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { motionTokens } from "@/lib/motion-tokens";
import type { Superlative2026Award } from "@/lib/snapshot2026";
import MonolithPlaque from "../MonolithPlaque";
import { getRunnerAura } from "../runnerAura";

type WinnerGroup = {
  runnerId: string;
  runnerName: string;
  awards: Superlative2026Award[];
};

export default function BeatAwardsByWinner({
  awards,
  onRunnerFocus,
  onAdvance,
}: {
  awards: Superlative2026Award[];
  onRunnerFocus: (runnerId: string | null) => void;
  onAdvance: () => void;
}) {
  const reduceMotion = useReducedMotion();
  const [openAwardIds, setOpenAwardIds] = useState<Record<string, boolean>>({});

  const groups = useMemo<WinnerGroup[]>(() => {
    const map = new Map<string, WinnerGroup>();
    for (const aw of awards) {
      const existing = map.get(aw.winnerId);
      if (existing) {
        existing.awards.push(aw);
      } else {
        map.set(aw.winnerId, {
          runnerId: aw.winnerId,
          runnerName: aw.winnerName,
          awards: [aw],
        });
      }
    }
    return [...map.values()].sort(
      (a, b) => b.awards.length - a.awards.length
    );
  }, [awards]);

  if (groups.length === 0) return null;

  return (
    <div className="flex h-full w-full flex-col overflow-y-auto overscroll-contain px-4 py-3 [scrollbar-width:none] sm:px-8 sm:py-5 [&::-webkit-scrollbar]:hidden">
      {/* Minimal Pill-Free Header Eyebrow */}
      <div className="flex shrink-0 items-center justify-between px-1 text-[11px] font-medium tracking-[0.18em] text-white/55 uppercase">
        <span>Trophy Cabinet</span>
        <span className="font-mono tabular-nums text-white/65">
          {awards.length} Awards · {groups.length} Winners
        </span>
      </div>

      {/* Editorial Title */}
      <div className="mx-auto mt-4 mb-7 w-full max-w-md text-center sm:mt-6 sm:mb-9">
        <p className="text-[10px] font-medium tracking-[0.28em] text-white/50 uppercase">
          2026 Season Roll of Honor
        </p>
        <h2 className="font-display mt-2 text-3xl font-semibold tracking-tight text-white sm:text-4xl">
          Every Award,{" "}
          <span className="italic font-normal text-white/80">by Winner</span>
        </h2>
      </div>

      {/* Grouped Plaques — Full-Size Identical MonolithPlaque Under Each Name */}
      <div className="mx-auto flex w-full max-w-md flex-col gap-12 pb-10 sm:gap-14">
        {groups.map((group, gIdx) => {
          const aura = getRunnerAura(group.runnerId);
          return (
            <motion.section
              key={group.runnerId}
              data-interactive="true"
              onClick={() => onRunnerFocus(group.runnerId)}
              initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 18 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                duration: motionTokens.duration.normal,
                delay: reduceMotion ? 0 : Math.min(gIdx * 0.06, 0.36),
                ease: motionTokens.easing.smooth,
              }}
              className="flex flex-col items-center"
            >
              {/* Winner Name Header */}
              <div className="mb-4 flex w-full items-end justify-between border-b border-white/12 pb-2.5">
                <div className="flex items-center gap-2.5">
                  <span
                    aria-hidden="true"
                    style={{ backgroundColor: aura.accentHex }}
                    className="h-2.5 w-2.5 rounded-full shadow-[0_0_12px_rgba(255,255,255,0.28)]"
                  />
                  <h3 className="font-display text-2xl font-semibold tracking-tight text-white sm:text-[26px]">
                    {group.runnerName}
                  </h3>
                </div>
                <span className="font-mono text-[11px] font-medium tracking-[0.16em] text-white/60 uppercase tabular-nums">
                  {group.awards.length}{" "}
                  {group.awards.length === 1 ? "Award" : "Awards"}
                </span>
              </div>

              {/* Plaques carousel — scrollable left to right under the winner's name */}
              <div
                onPointerDown={(e) => {
                  if (group.awards.length > 1) e.stopPropagation();
                }}
                onTouchStart={(e) => {
                  if (group.awards.length > 1) e.stopPropagation();
                }}
                className={`flex w-full snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden ${
                  group.awards.length > 1 ? "pr-4" : ""
                }`}
              >
                {group.awards.map((award) => {
                  const isOpen = Boolean(openAwardIds[award.id]);
                  return (
                    <div
                      key={award.id}
                      className={`shrink-0 snap-center ${
                        group.awards.length > 1 ? "w-[88%] sm:w-[92%]" : "w-full"
                      }`}
                    >
                      <MonolithPlaque
                        award={award}
                        variant="fame"
                        recipientEyebrow="Awarded To"
                        contendersToggleLabel="Runners-up"
                        showContenders={isOpen}
                        onToggleContenders={() => {
                          setOpenAwardIds((prev) => ({
                            ...prev,
                            [award.id]: !prev[award.id],
                          }));
                          onRunnerFocus(award.winnerId);
                        }}
                        onRunnerFocus={onRunnerFocus}
                      />
                    </div>
                  );
                })}
              </div>

              {group.awards.length > 1 && (
                <p className="mt-1.5 w-full text-right text-[10px] font-medium tracking-[0.2em] text-white/40 uppercase">
                  Swipe →
                </p>
              )}
            </motion.section>
          );
        })}

        {/* Continue to Hall of Shame */}
        <div className="flex justify-center pt-2 pb-6">
          <button
            type="button"
            onClick={onAdvance}
            className="mm-liquid-pill inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-full px-5 py-2 text-xs font-medium tracking-[0.18em] text-white/90 uppercase transition-transform duration-150 hover:text-white active:scale-[0.97]"
          >
            <span>Hall of Shame</span>
            <span aria-hidden="true">→</span>
          </button>
        </div>
      </div>
    </div>
  );
}
