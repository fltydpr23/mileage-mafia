"use client";

import React, { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { motionTokens, springs } from "@/lib/motion-tokens";
import type { Runner2026Record } from "@/lib/snapshot2026";
import { KineticWords } from "../KineticWords";
import { getRunnerAura } from "../runnerAura";
import type { ParticleSceneDirective } from "./Beat1Odometer";

const MONTH_BY_WEEK = (wk: number): string => {
  const months = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];
  const idx = Math.min(11, Math.max(0, Math.floor(((wk - 1) / 52) * 12)));
  return months[idx];
};

export default function Beat2Quiz({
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
  const [pickedId, setPickedId] = useState<string | null>(null);

  useEffect(() => {
    if (!pickedId) {
      onParticleChange({
        shape: "question_mark",
        offsetY: 0.45,
        scale: 0.34,
        opacity: 0.88,
      });
    } else {
      onParticleChange({
        shape: "sixty_nine",
        offsetY: 0.46,
        scale: 0.36,
        opacity: 0.96,
      });
    }
  }, [pickedId, onParticleChange]);

  const { winner, options, roundedPeakKm, monthLabel } = useMemo(() => {
    const byPeak = [...runners].sort((a, b) => b.bestWeekKm - a.bestWeekKm);
    const top1 = byPeak[0];
    const top2 = byPeak[1];
    const top3 = byPeak[2];
    const ordered = [top2, top1, top3].filter(
      (r): r is Runner2026Record => Boolean(r)
    );
    return {
      winner: top1,
      options: ordered,
      roundedPeakKm: top1 ? Math.floor(top1.bestWeekKm) : 69,
      monthLabel: top1 ? MONTH_BY_WEEK(top1.bestWeekNum) : "July",
    };
  }, [runners]);

  if (!winner) return null;

  const isCorrect = pickedId === winner.id;
  const pickedRunner = options.find((o) => o.id === pickedId);
  const winnerAura = getRunnerAura(winner.id);

  return (
    <div className="flex h-full w-full flex-col justify-between px-5 py-2.5 [@media(min-height:740px)]:py-3 sm:px-8 sm:py-5">
      <div className="flex items-center justify-between text-[11px] font-medium tracking-[0.16em] text-white/55 uppercase">
        <span>Quick Check · {monthLabel}</span>
        <span>{pickedId ? "Tap anywhere →" : "Tap to guess"}</span>
      </div>

      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-end pb-1">
        {/* Open upper zone for the rotating 3D "?" -> "69" particle sculpture (compact-safe on 12 mini) */}
        <div
          aria-hidden="true"
          className="min-h-[24px] flex-1 [@media(min-height:740px)]:min-h-[80px] sm:min-h-[115px]"
        />

        {/* Act 1: Staggered Word-by-Word Question Reveal */}
        <KineticWords
          as="h2"
          delay={0.08}
          stagger={0.055}
          className="mm-wrapped-serif text-[31px] leading-[1.03] text-white [@media(min-height:740px)]:text-4xl sm:text-5xl"
          segments={[
            { text: "Someone ran" },
            { text: `around ${roundedPeakKm} km`, italic: true },
            { text: `in a single week in ${monthLabel}.` },
          ]}
        />

        <motion.p
          initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{
            duration: motionTokens.duration.normal,
            delay: 0.56,
            ease: motionTokens.easing.smooth,
          }}
          className="mt-1.5 text-xs leading-relaxed text-white/65 [@media(min-height:740px)]:mt-2.5 [@media(min-height:740px)]:text-sm"
        >
          Seven days straight—more than a marathon and a half. Who pulled it off?
        </motion.p>

        {/* Act 2: Cascading Choice Paddles (distinct opaque Emerald / Rose / Slate reveal states) */}
        <div className="mt-3 space-y-2 [@media(min-height:740px)]:mt-5 [@media(min-height:740px)]:space-y-2.5">
          {options.map((opt, idx) => {
            const isThisWinner = opt.id === winner.id;
            const isThisPicked = pickedId === opt.id;
            const revealed = pickedId !== null;
            const isWrongPick = revealed && isThisPicked && !isThisWinner;

            const ratio = Math.max(
              0.12,
              Math.min(1, opt.bestWeekKm / Math.max(1, winner.bestWeekKm))
            );

            const revealedStyle: React.CSSProperties | undefined = !revealed
              ? undefined
              : isThisWinner
              ? {
                  background:
                    "linear-gradient(135deg, rgba(6, 52, 38, 0.95) 0%, rgba(7, 26, 20, 0.97) 100%)",
                  borderColor: "rgba(52, 211, 153, 0.75)",
                  boxShadow:
                    "0 12px 28px -10px rgba(16, 185, 129, 0.45), inset 0 1px 0 rgba(167, 243, 208, 0.35)",
                }
              : isWrongPick
              ? {
                  background:
                    "linear-gradient(135deg, rgba(60, 15, 26, 0.95) 0%, rgba(25, 9, 15, 0.97) 100%)",
                  borderColor: "rgba(251, 113, 133, 0.65)",
                  boxShadow:
                    "0 10px 24px -10px rgba(244, 63, 94, 0.35), inset 0 1px 0 rgba(254, 205, 211, 0.25)",
                }
              : {
                  background:
                    "linear-gradient(135deg, rgba(15, 18, 26, 0.95) 0%, rgba(9, 11, 16, 0.97) 100%)",
                  borderColor: "rgba(148, 163, 184, 0.22)",
                  boxShadow: "inset 0 1px 0 rgba(255, 255, 255, 0.08)",
                };

            const barBg = isThisWinner
              ? "linear-gradient(90deg, rgba(16, 185, 129, 0.36), rgba(52, 211, 153, 0.06))"
              : isWrongPick
              ? "linear-gradient(90deg, rgba(244, 63, 94, 0.32), rgba(244, 63, 94, 0.05))"
              : "linear-gradient(90deg, rgba(148, 163, 184, 0.18), rgba(148, 163, 184, 0.02))";

            return (
              <motion.button
                key={opt.id}
                type="button"
                initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  duration: motionTokens.duration.normal,
                  delay: reduceMotion ? 0 : 0.72 + idx * 0.11,
                  ease: motionTokens.easing.smooth,
                }}
                onClick={() => {
                  if (!pickedId) {
                    setPickedId(opt.id);
                    onRunnerFocus(winner.id);
                  } else {
                    onAdvance();
                  }
                }}
                style={revealedStyle}
                className={`${
                  revealed ? "border" : "mm-liquid-glass"
                } relative flex min-h-[48px] w-full cursor-pointer items-center justify-between overflow-hidden rounded-[18px] px-4 py-2.5 text-left transition-[transform,border-color] duration-150 active:scale-[0.98] [@media(min-height:740px)]:min-h-[54px] [@media(min-height:740px)]:rounded-[20px] [@media(min-height:740px)]:py-3`}
              >
                {revealed && (
                  <motion.span
                    aria-hidden="true"
                    initial={reduceMotion ? { scaleX: ratio } : { scaleX: 0 }}
                    animate={{ scaleX: ratio }}
                    transition={{
                      duration: motionTokens.duration.slow,
                      ease: motionTokens.easing.smooth,
                    }}
                    style={{
                      transformOrigin: "left center",
                      background: barBg,
                    }}
                    className="pointer-events-none absolute inset-y-0 left-0 w-full"
                  />
                )}

                <div className="relative z-10 flex min-w-0 items-center gap-2.5">
                  {revealed && (
                    <span
                      aria-hidden="true"
                      className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold ${
                        isThisWinner
                          ? "bg-emerald-400/20 text-emerald-300 ring-1 ring-emerald-400/50"
                          : isWrongPick
                          ? "bg-rose-400/20 text-rose-300 ring-1 ring-rose-400/50"
                          : "bg-slate-400/10 text-slate-400 ring-1 ring-slate-400/25"
                      }`}
                    >
                      {isThisWinner ? "✓" : isWrongPick ? "✕" : "•"}
                    </span>
                  )}
                  <span
                    className={`truncate text-lg font-semibold tracking-tight ${
                      revealed && !isThisWinner && !isWrongPick
                        ? "text-slate-300"
                        : "text-white"
                    }`}
                  >
                    {opt.name}
                  </span>
                </div>

                {revealed ? (
                  <div className="relative z-10 text-right tabular-nums">
                    <div
                      className={`text-sm font-bold ${
                        isThisWinner
                          ? "text-emerald-300"
                          : isWrongPick
                          ? "text-rose-300"
                          : "text-slate-300"
                      }`}
                    >
                      {Math.floor(opt.bestWeekKm)} km
                    </div>
                    <div className="text-[11px] text-white/45">
                      Week {opt.bestWeekNum}
                    </div>
                  </div>
                ) : (
                  <span className="relative z-10 text-xs font-medium text-white/50">
                    Choose →
                  </span>
                )}
              </motion.button>
            );
          })}
        </div>

        {pickedId && (
          <motion.div
            initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={springs.snappy}
            className="mt-2.5 rounded-[18px] border border-white/14 bg-[#0b0e15]/95 px-3.5 py-2.5 shadow-[0_14px_32px_-12px_rgba(0,0,0,0.8)] [@media(min-height:740px)]:mt-3.5 [@media(min-height:740px)]:rounded-[20px] [@media(min-height:740px)]:px-4 [@media(min-height:740px)]:py-3"
          >
            <p className="text-xs leading-relaxed text-white/85 sm:text-sm">
              {isCorrect ? (
                <>
                  <strong style={{ color: winnerAura.accentHex }}>
                    Spot on.
                  </strong>{" "}
                  {winner.name} put up{" "}
                  <strong className="text-white">
                    {winner.bestWeekKm.toFixed(1)} km
                  </strong>{" "}
                  in Week {winner.bestWeekNum}—the biggest single week of 2026.
                </>
              ) : (
                <>
                  <strong className="text-white">Good shout—</strong>
                  {pickedRunner?.name} had a{" "}
                  {pickedRunner ? Math.floor(pickedRunner.bestWeekKm) : 0} km
                  week too,{" "}
                  <span>
                    but{" "}
                    <strong style={{ color: winnerAura.accentHex }}>
                      {winner.name}
                    </strong>{" "}
                    took the record at{" "}
                    <strong className="text-white">
                      {winner.bestWeekKm.toFixed(1)} km
                    </strong>{" "}
                    in Week {winner.bestWeekNum}.
                  </span>
                </>
              )}
            </p>
          </motion.div>
        )}
      </div>

      <div className="mt-2 flex shrink-0 justify-center">
        <button
          type="button"
          onClick={onAdvance}
          className="mm-liquid-pill inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-full px-6 py-2 text-xs font-semibold tracking-wide text-white transition-transform duration-150 active:scale-[0.96]"
        >
          <span>{pickedId ? "The Podium" : "Skip"}</span>
          <span aria-hidden="true">→</span>
        </button>
      </div>
    </div>
  );
}
