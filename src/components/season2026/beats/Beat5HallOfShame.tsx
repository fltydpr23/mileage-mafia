"use client";

import React, { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { motionTokens, springs } from "@/lib/motion-tokens";
import type {
  Club2026Summary,
  FineReceiptRow,
  Superlative2026Award,
} from "@/lib/snapshot2026";
import { KineticWords } from "../KineticWords";
import MonolithPlaque from "../MonolithPlaque";
import type { ParticleShapeId } from "../particles/particleShapes";
import { getRunnerAura } from "../runnerAura";
import type { SubStepController } from "../Season2026WrappedClient";
import { noteSwipe, useSwipeHint } from "../useSwipeHint";
import type { ParticleSceneDirective } from "./Beat1Odometer";

type ShameStage = "pot_quiz" | "quiz" | "plaques" | "receipt";

const SHAME_SHAPES: Record<string, ParticleShapeId> = {
  chief_pot_sponsor: "rupee_coin",
  hibernation_mode: "hibernation",
  cardio_allergic: "flatline",
};

export default function Beat5HallOfShame({
  shameAwards,
  fineReceipts,
  summary,
  onRunnerFocus,
  onParticleChange,
  registerSubStepper,
  onAdvance,
}: {
  shameAwards: Superlative2026Award[];
  fineReceipts: FineReceiptRow[];
  summary: Club2026Summary;
  onRunnerFocus: (runnerId: string | null) => void;
  onParticleChange: (scene: ParticleSceneDirective) => void;
  registerSubStepper?: (ctrl: SubStepController | null) => void;
  onAdvance: () => void;
}) {
  const reduceMotion = useReducedMotion();
  const hasQuiz = fineReceipts.length >= 2;
  const [stage, setStage] = useState<ShameStage>(hasQuiz ? "pot_quiz" : "plaques");
  const [pickedPotVal, setPickedPotVal] = useState<number | null>(null);
  const [pickedQuizId, setPickedQuizId] = useState<string | null>(null);

  const potQuizOptions = useMemo(() => {
    const actual = summary.totalPenaltyVaultInr;
    const rounded = Math.max(5000, Math.round(actual / 5000) * 5000);
    const candidates =
      rounded >= 25000
        ? [rounded - 10000, rounded - 5000, rounded, rounded + 10000]
        : [20000, 25000, 30000, 40000];
    const closest = candidates.reduce((best, curr) =>
      Math.abs(curr - actual) < Math.abs(best - actual) ? curr : best
    );
    return {
      options: candidates,
      correctValue: closest,
    };
  }, [summary.totalPenaltyVaultInr]);
  const [plaqueIdx, setPlaqueIdx] = useState(0);
  const [swipeDir, setSwipeDir] = useState<1 | -1>(1);
  const showHint = useSwipeHint();
  const [showOffenders, setShowOffenders] = useState(false);
  const [printedCount, setPrintedCount] = useState(0);

  const quizData = useMemo(() => {
    const top1 = fineReceipts[0];
    const top2 = fineReceipts[1];
    const top3 = fineReceipts[2];
    const options = [top2, top1, top3].filter(
      (r): r is FineReceiptRow => Boolean(r)
    );
    return { winner: top1, options };
  }, [fineReceipts]);

  const activePlaque = shameAwards[plaqueIdx] ?? shameAwards[0];
  const plaqueAura = getRunnerAura(activePlaque?.winnerId);

  useEffect(() => {
    if (stage === "quiz") {
      onParticleChange({
        shape: "rupee_coin",
        offsetY: 0.44,
        scale: 0.34,
        opacity: 0.9,
      });
      if (pickedQuizId && quizData.winner) {
        onRunnerFocus(quizData.winner.runnerId);
      } else {
        onRunnerFocus(null);
      }
    } else if (stage === "plaques" && activePlaque) {
      onRunnerFocus(activePlaque.winnerId);
      onParticleChange({
        shape: SHAME_SHAPES[activePlaque.id] ?? "rupee_coin",
        offsetY: 0.34,
        scale: 0.4,
        opacity: 0.94,
      });
    } else if (stage === "receipt") {
      onParticleChange({
        shape: "standings_dust",
        offsetY: 0.35,
        scale: 0.75,
        opacity: 0.45,
      });
      if (fineReceipts[0]) onRunnerFocus(fineReceipts[0].runnerId);
    }
  }, [
    stage,
    pickedQuizId,
    quizData.winner,
    activePlaque,
    fineReceipts,
    onRunnerFocus,
    onParticleChange,
  ]);

  useEffect(() => {
    if (stage !== "receipt") return;
    if (reduceMotion) {
      setPrintedCount(fineReceipts.length);
      return;
    }
    setPrintedCount(1);
    const timer = window.setInterval(() => {
      setPrintedCount((prev) => {
        if (prev >= fineReceipts.length) {
          window.clearInterval(timer);
          return fineReceipts.length;
        }
        return prev + 1;
      });
    }, 135);
    return () => window.clearInterval(timer);
  }, [stage, fineReceipts.length, reduceMotion]);

  // Unified sub-stepper so tapping or swiping flows smoothly: Quiz -> Plaque 1..N -> Fine Receipt -> 52-Wk Replay
  useEffect(() => {
    if (!registerSubStepper) return;
    registerSubStepper({
      next: () => {
        if (stage === "pot_quiz") {
          setStage("quiz");
          return true;
        }
        if (stage === "quiz") {
          setStage("plaques");
          return true;
        }
        if (stage === "plaques") {
          if (plaqueIdx < shameAwards.length - 1) {
            setSwipeDir(1);
            setShowOffenders(false);
            setPlaqueIdx((i) => i + 1);
            return true;
          }
          setStage("receipt");
          return true;
        }
        return false;
      },
      prev: () => {
        if (stage === "receipt") {
          setSwipeDir(-1);
          setPlaqueIdx(Math.max(0, shameAwards.length - 1));
          setStage("plaques");
          return true;
        }
        if (stage === "plaques") {
          if (plaqueIdx > 0) {
            setSwipeDir(-1);
            setShowOffenders(false);
            setPlaqueIdx((i) => i - 1);
            return true;
          }
          if (hasQuiz) {
            setStage("quiz");
            return true;
          }
          return false;
        }
        if (stage === "quiz" && hasQuiz) {
          setStage("pot_quiz");
          return true;
        }
        return false;
      },
    });
    return () => registerSubStepper(null);
  }, [registerSubStepper, stage, plaqueIdx, shameAwards.length, hasQuiz]);

  if (shameAwards.length === 0) return null;

  const isLastPlaque = plaqueIdx >= shameAwards.length - 1;

  return (
    <div className="flex h-full min-h-0 w-full flex-col justify-between px-4 py-2.5 [@media(min-height:740px)]:py-3 sm:px-8 sm:py-5">
      {/* Top Header + Clean Stage Toggle */}
      <div className="shrink-0">
        <div className="flex items-center justify-between px-1 text-[11px] font-medium tracking-[0.18em] text-white/55 uppercase">
          <span>Hall of Shame</span>
          <span className="font-mono tabular-nums text-white/65">
            {stage === "plaques"
              ? `${String(plaqueIdx + 1).padStart(2, "0")} / ${String(
                  shameAwards.length
                ).padStart(2, "0")}`
              : `₹${summary.totalPenaltyVaultInr.toLocaleString("en-IN")} Fine Jar`}
          </span>
        </div>

        {stage !== "quiz" && (
          <div className="mt-1.5 flex items-center justify-center gap-6 border-b border-white/[0.08] pb-1.5 text-[11px] font-medium tracking-[0.16em] uppercase">
            <button
              type="button"
              aria-pressed={stage === "plaques"}
              onClick={() => setStage("plaques")}
              className={`cursor-pointer pb-1 transition-colors duration-150 ${
                stage === "plaques"
                  ? "border-b border-white font-semibold text-white"
                  : "text-white/45 hover:text-white/80"
              }`}
            >
              Plaques ({shameAwards.length})
            </button>
            <button
              type="button"
              aria-pressed={stage === "receipt"}
              onClick={() => setStage("receipt")}
              className={`cursor-pointer pb-1 transition-colors duration-150 ${
                stage === "receipt"
                  ? "border-b border-white font-semibold text-white"
                  : "text-white/45 hover:text-white/80"
              }`}
            >
              Fine Receipt
            </button>
          </div>
        )}
      </div>

      {/* Center / Lower Stage */}
      <div className="mx-auto flex min-h-0 w-full max-w-md flex-1 flex-col justify-end py-1">
        <AnimatePresence mode="wait" initial={false}>
          {/* ── STAGE 0: FINE JAR TOTAL ESTIMATE QUIZ ── */}
          {stage === "pot_quiz" && (
            <motion.div
              key="shame-pot-quiz"
              initial={reduceMotion ? { opacity: 1 } : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
              transition={{ duration: motionTokens.duration.normal }}
              onClick={() => {
                if (pickedPotVal !== null) setStage("quiz");
              }}
              className={`flex h-full flex-col justify-end ${
                pickedPotVal !== null ? "cursor-pointer" : ""
              }`}
            >
              <div
                aria-hidden="true"
                className="min-h-[20px] flex-1 [@media(min-height:740px)]:min-h-[76px] sm:min-h-[110px]"
              />

              <span className="text-xs font-medium tracking-[0.18em] text-white/60 uppercase">
                At the other end of Strava…
              </span>

              <KineticWords
                as="h2"
                delay={0.08}
                stagger={0.055}
                className="mm-wrapped-serif mt-1 text-[31px] leading-[1.03] text-white [@media(min-height:740px)]:mt-1.5 [@media(min-height:740px)]:text-4xl sm:text-5xl"
                segments={[
                  { text: "How much did the group" },
                  { text: "pay in taxes", italic: true },
                  { text: "this year?" },
                ]}
              />

              <div className="mt-4 flex flex-col gap-2">
                {potQuizOptions.options.map((amt, idx) => {
                  const isPicked = pickedPotVal === amt;
                  const isCorrect = amt === potQuizOptions.correctValue;
                  const revealed = pickedPotVal !== null;
                  const label = `₹${Math.round(amt / 1000)}k`;
                  return (
                    <button
                      key={amt}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (revealed) setStage("quiz");
                        else setPickedPotVal(amt);
                      }}
                      className={`flex w-full cursor-pointer items-center justify-between rounded-[18px] border px-4 py-3 text-left transition-all duration-200 active:scale-[0.98] ${
                        revealed && isCorrect
                          ? "border-emerald-400/70 bg-emerald-500/20 text-emerald-100 shadow-[0_0_24px_rgba(16,185,129,0.22)]"
                          : revealed && isPicked
                            ? "border-rose-400/60 bg-rose-950/60 text-rose-200"
                            : revealed
                              ? "border-white/5 bg-black/40 text-white/35"
                              : "border-white/15 bg-white/[0.06] text-white hover:bg-white/[0.12]"
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <span className="text-xs font-medium text-white/45">
                          {String.fromCharCode(65 + idx)}
                        </span>
                        <span className="text-base font-bold tabular-nums">
                          {label}
                        </span>
                      </span>
                      {revealed && isCorrect && (
                        <span className="text-xs font-semibold text-amber-200 tabular-nums">
                          ₹{summary.totalPenaltyVaultInr.toLocaleString("en-IN")}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>

              {pickedPotVal !== null && (
                <motion.p
                  initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="mt-3 text-xs leading-relaxed text-white/75"
                >
                  {pickedPotVal === potQuizOptions.correctValue
                    ? "Spot on. At least the prize money's looking healthy."
                    : `Not quite — we pooled ₹${summary.totalPenaltyVaultInr.toLocaleString("en-IN")} just by staying in bed.`}
                </motion.p>
              )}
            </motion.div>
          )}

          {/* ── STAGE 1: INTERACTIVE FINE JAR GUESS-WHO QUIZ ── */}
          {stage === "quiz" && quizData.winner && (
            <motion.div
              key="shame-quiz"
              initial={reduceMotion ? { opacity: 1 } : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
              transition={{ duration: motionTokens.duration.normal }}
              className="flex h-full flex-col justify-end"
            >
              <div
                aria-hidden="true"
                className="min-h-[20px] flex-1 [@media(min-height:740px)]:min-h-[76px] sm:min-h-[110px]"
              />

              <KineticWords
                as="h2"
                delay={0.08}
                stagger={0.055}
                className="mm-wrapped-serif mt-1 text-[31px] leading-[1.03] text-white [@media(min-height:740px)]:mt-1.5 [@media(min-height:740px)]:text-4xl sm:text-5xl"
                segments={[
                  { text: "Now who paid the" },
                  { text: "biggest share?", italic: true },
                ]}
              />

              <motion.p
                initial={reduceMotion ? { opacity: 1 } : { opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.5, duration: motionTokens.duration.normal }}
                className="mt-1.5 text-xs leading-relaxed text-white/65 [@media(min-height:740px)]:mt-2 [@media(min-height:740px)]:text-sm"
              >
                One runner quietly covered a big chunk of the bill this year.
              </motion.p>

              <div className="mt-3 space-y-2 [@media(min-height:740px)]:mt-4">
                {quizData.options.map((opt, idx) => {
                  const isWinner = opt.runnerId === quizData.winner.runnerId;
                  const isPicked = pickedQuizId === opt.runnerId;
                  const revealed = pickedQuizId !== null;
                  const isWrongPick = revealed && isPicked && !isWinner;
                  const ratio = Math.max(
                    0.12,
                    Math.min(
                      1,
                      opt.fineInr / Math.max(1, quizData.winner.fineInr)
                    )
                  );

                  const revealedStyle: React.CSSProperties | undefined = !revealed
                    ? undefined
                    : isWinner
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

                  const barBg = isWinner
                    ? "linear-gradient(90deg, rgba(16, 185, 129, 0.36), rgba(52, 211, 153, 0.06))"
                    : isWrongPick
                    ? "linear-gradient(90deg, rgba(244, 63, 94, 0.32), rgba(244, 63, 94, 0.05))"
                    : "linear-gradient(90deg, rgba(148, 163, 184, 0.18), rgba(148, 163, 184, 0.02))";

                  return (
                    <motion.button
                      key={opt.runnerId}
                      type="button"
                      initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: motionTokens.duration.normal,
                        delay: reduceMotion ? 0 : 0.64 + idx * 0.1,
                        ease: motionTokens.easing.smooth,
                      }}
                      onClick={() => {
                        if (!pickedQuizId) setPickedQuizId(opt.runnerId);
                        else setStage("plaques");
                      }}
                      style={revealedStyle}
                      className={`${
                        revealed ? "border" : "mm-liquid-glass"
                      } relative flex min-h-[46px] w-full cursor-pointer items-center justify-between overflow-hidden rounded-[18px] px-4 py-2 text-left transition-[transform,border-color] duration-150 active:scale-[0.98] [@media(min-height:740px)]:min-h-[52px] [@media(min-height:740px)]:rounded-[20px] [@media(min-height:740px)]:py-2.5`}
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
                              isWinner
                                ? "bg-emerald-400/20 text-emerald-300 ring-1 ring-emerald-400/50"
                                : isWrongPick
                                ? "bg-rose-400/20 text-rose-300 ring-1 ring-rose-400/50"
                                : "bg-slate-400/10 text-slate-400 ring-1 ring-slate-400/25"
                            }`}
                          >
                            {isWinner ? "✓" : isWrongPick ? "✕" : "•"}
                          </span>
                        )}
                        <span
                          className={`truncate text-base font-semibold [@media(min-height:740px)]:text-lg ${
                            revealed && !isWinner && !isWrongPick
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
                              isWinner
                                ? "text-emerald-300"
                                : isWrongPick
                                ? "text-rose-300"
                                : "text-slate-300"
                            }`}
                          >
                            ₹{opt.fineInr.toLocaleString("en-IN")}
                          </div>
                          <div className="text-[11px] text-white/45">
                            {opt.zeroWeeks} strikes
                          </div>
                        </div>
                      ) : (
                        <span className="relative z-10 text-xs font-medium text-white/50">
                          Guess →
                        </span>
                      )}
                    </motion.button>
                  );
                })}
              </div>

              {pickedQuizId && (
                <motion.div
                  initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={springs.snappy}
                  className="mt-2.5 rounded-[18px] border border-white/14 bg-[#0b0e15]/95 px-3.5 py-2 text-xs leading-relaxed text-white/85 shadow-[0_14px_32px_-12px_rgba(0,0,0,0.8)] [@media(min-height:740px)]:mt-3 [@media(min-height:740px)]:rounded-[20px] [@media(min-height:740px)]:px-4 [@media(min-height:740px)]:py-2.5 sm:text-sm"
                >
                  {pickedQuizId === quizData.winner.runnerId ? (
                    <>
                      <strong className="text-white">You already knew.</strong>{" "}
                      {quizData.winner.name} bankrolled{" "}
                      <strong>
                        ₹{quizData.winner.fineInr.toLocaleString("en-IN")}
                      </strong>{" "}
                      across {quizData.winner.zeroWeeks} back-to-back zero-week
                      strikes.
                    </>
                  ) : (
                    <>
                      <strong className="text-white">Close—</strong>they chipped
                      in generously too,{" "}
                      <span>
                        but <strong>{quizData.winner.name}</strong> took top
                        billing at{" "}
                        <strong>
                          ₹{quizData.winner.fineInr.toLocaleString("en-IN")}
                        </strong>
                        .
                      </span>
                    </>
                  )}
                </motion.div>
              )}
            </motion.div>
          )}

          {/* ── STAGE 2: TAP-OR-SWIPE 3D TORCHED-GUNMETAL MONOLITH SHAME PLAQUES ── */}
          {stage === "plaques" && activePlaque && (
            <motion.div
              key="shame-plaques-stage"
              initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
              transition={{
                duration: motionTokens.duration.normal,
                ease: motionTokens.easing.smooth,
              }}
              className="flex h-full flex-col justify-between"
            >
              <div
                aria-hidden="true"
                className="min-h-[36px] flex-1 [@media(min-height:740px)]:min-h-[108px] sm:min-h-[150px]"
              />

              <div className="flex shrink-0 flex-col items-center pb-1">
                <MonolithPlaque
                  award={activePlaque}
                  variant="shame"
                  recipientEyebrow="Inducted"
                  contendersToggleLabel="Top 3 offenders"
                  swipeDir={swipeDir}
                  showContenders={showOffenders}
                  onToggleContenders={() => {
                    const next = !showOffenders;
                    setShowOffenders(next);
                    if (!next) onRunnerFocus(activePlaque.winnerId);
                  }}
                  onRunnerFocus={onRunnerFocus}
                />

                {/* Unboxed Progress Ticks + Subtle "Tap or swipe" Whisper */}
                <div className="mt-3.5 flex flex-col items-center gap-1.5 [@media(min-height:740px)]:mt-5 [@media(min-height:740px)]:gap-2">
                  <div
                    role="tablist"
                    aria-label="Hall of Shame plaques"
                    className="flex items-center gap-2"
                  >
                    {shameAwards.map((aw, idx) => {
                      const active = idx === plaqueIdx;
                      return (
                        <button
                          key={aw.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          aria-label={aw.title}
                          onClick={() => {
                            if (idx === plaqueIdx) return;
                            setSwipeDir(idx > plaqueIdx ? 1 : -1);
                            noteSwipe();
                            setShowOffenders(false);
                            setPlaqueIdx(idx);
                          }}
                          className="flex h-5 cursor-pointer items-center px-0.5 focus-visible:outline-none"
                        >
                          <span
                            style={{
                              backgroundColor: active
                                ? plaqueAura.accentHex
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
                        {isLastPlaque ? "Tap for Fine Receipt" : "Tap or swipe"}
                      </span>
                      <span className="text-white/40">→</span>
                    </motion.div>
                  )}
                </div>
              </div>
            </motion.div>
          )}

          {/* ── STAGE 3: OFFICIAL THERMAL FINE RECEIPT ── */}
          {stage === "receipt" && (
            <div className="my-auto flex max-h-full min-h-0 w-full flex-col items-center">
              {/* Printer Feed Slot */}
              <div
                aria-hidden="true"
                className="relative z-20 h-3 w-[94%] max-w-[360px] rounded-full border border-white/15 bg-neutral-950 shadow-[0_8px_20px_rgba(0,0,0,0.85),inset_0_2px_6px_rgba(0,0,0,1)]"
              >
                <div className="mx-3 mt-[5px] h-[2px] rounded-full bg-black" />
              </div>

              {/* Thermal Paper Sheet slowly printing out of the slot */}
              <motion.div
                key="shame-receipt"
                initial={
                  reduceMotion
                    ? { opacity: 1 }
                    : { y: -24, opacity: 0.92, clipPath: "inset(0 0 92% 0)" }
                }
                animate={{ y: 0, opacity: 1, clipPath: "inset(0 0 0% 0)" }}
                exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
                transition={{
                  duration: reduceMotion ? 0 : 1.15,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="relative z-10 -mt-1.5 flex max-h-full min-h-0 w-[90%] max-w-[340px] flex-col font-mono text-neutral-900 shadow-[0_24px_60px_rgba(0,0,0,0.65)]"
              >
                <div className="flex max-h-full min-h-0 flex-col bg-[#f4f1ea] px-4 pb-3 pt-4 sm:px-5">
                  {/* Thermal Receipt Header */}
                  <div className="shrink-0 border-b border-dashed border-neutral-400 pb-2.5 text-center">
                    <div className="text-[13px] font-bold tracking-[0.22em] text-neutral-950">
                      MILEAGE MAFIA
                    </div>
                    <div className="mt-0.5 text-[9.5px] tracking-[0.14em] text-neutral-600 uppercase">
                      Season 02 · 2026 Audit
                    </div>
                    <div className="mt-1.5 flex justify-between text-[9px] text-neutral-500">
                      <span>CHK #2026-MM</span>
                      <span>TERM 01</span>
                    </div>
                  </div>

                  {/* Column Headers */}
                  <div className="mt-2 flex shrink-0 justify-between border-b border-dotted border-neutral-300 pb-1 text-[9px] font-semibold tracking-wider text-neutral-500 uppercase">
                    <span>Runner (Zero Wks)</span>
                    <span>Amt (INR)</span>
                  </div>

                  {/* Itemized Fine Lines */}
                  <div className="my-1.5 min-h-0 flex-1 space-y-0.5 overflow-y-auto overscroll-contain [-webkit-overflow-scrolling:touch] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
                    {fineReceipts.slice(0, printedCount).map((row, idx) => (
                      <motion.button
                        key={row.runnerId}
                        type="button"
                        initial={
                          reduceMotion ? { opacity: 1 } : { opacity: 0, y: 4 }
                        }
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.25, ease: "easeOut" }}
                        onClick={() => onRunnerFocus(row.runnerId)}
                        className="flex w-full cursor-pointer items-center justify-between gap-2 rounded px-1 py-1 text-left transition-colors hover:bg-black/[0.06]"
                      >
                        <div className="flex min-w-0 items-baseline gap-1.5">
                          <span className="truncate text-[11.5px] font-semibold text-neutral-900">
                            {idx + 1}. {row.name.toUpperCase()}
                          </span>
                          <span className="shrink-0 text-[9.5px] text-neutral-500">
                            ({row.zeroWeeks}x)
                          </span>
                        </div>
                        <span className="shrink-0 text-[11.5px] font-bold text-neutral-950 tabular-nums">
                          ₹{row.fineInr.toLocaleString("en-IN")}
                        </span>
                      </motion.button>
                    ))}
                  </div>

                  {/* Totals & Barcode Footer */}
                  <div className="shrink-0 border-t border-dashed border-neutral-400 pt-2">
                    <div className="flex items-baseline justify-between">
                      <span className="text-[11px] font-bold tracking-wider text-neutral-700 uppercase">
                        Total Pot
                      </span>
                      <span className="text-lg font-extrabold tracking-tight text-neutral-950 tabular-nums">
                        ₹{summary.totalPenaltyVaultInr.toLocaleString("en-IN")}
                      </span>
                    </div>
                    <div className="mt-1 flex justify-between text-[9px] text-neutral-500 uppercase">
                      <span>Status</span>
                      <span className="font-semibold text-neutral-800">
                        Verified · 2026
                      </span>
                    </div>

                    {/* Minimal CSS Barcode */}
                    <div
                      aria-hidden="true"
                      className="mx-auto mt-2.5 flex h-6 w-44 items-stretch justify-between opacity-80"
                    >
                      {[2, 1, 3, 1, 2, 1, 1, 3, 2, 1, 2, 3, 1, 2, 1, 1, 2, 3, 1, 2, 1, 2].map(
                        (w, i) => (
                          <span
                            key={i}
                            style={{ width: `${w}px` }}
                            className="bg-neutral-900"
                          />
                        )
                      )}
                    </div>
                    <p className="mt-1.5 text-center text-[8.5px] tracking-[0.16em] text-neutral-500 uppercase">
                      Thank you for funding the pot
                    </p>
                  </div>
                </div>

                {/* Zig-zag torn bottom paper edge */}
                <svg
                  aria-hidden="true"
                  viewBox="0 0 340 12"
                  preserveAspectRatio="none"
                  className="block h-3 w-full fill-[#f4f1ea]"
                >
                  <polygon points="0,0 10,12 20,0 30,12 40,0 50,12 60,0 70,12 80,0 90,12 100,0 110,12 120,0 130,12 140,0 150,12 160,0 170,12 180,0 190,12 200,0 210,12 220,0 230,12 240,0 250,12 260,0 270,12 280,0 290,12 300,0 310,12 320,0 330,12 340,0" />
                </svg>
              </motion.div>
            </div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom Controls (only shown on Quiz and Final Receipt; Plaques stage is pure tap/swipe!) */}
      {stage !== "plaques" && (
        <div className="mt-1.5 flex shrink-0 items-center justify-center gap-2.5">
          {stage === "quiz" ? (
            <button
              type="button"
              onClick={() => setStage("plaques")}
              className="mm-liquid-pill inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-full px-6 py-1.5 text-xs font-semibold tracking-wide text-white transition-transform duration-150 active:scale-[0.96]"
            >
              <span>
                {pickedQuizId ? "Enter Hall of Shame" : "See Hall of Shame"}
              </span>
              <span aria-hidden="true">→</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onAdvance}
              className="mm-liquid-pill inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-full px-6 py-1.5 text-xs font-semibold tracking-wide text-white transition-transform duration-150 active:scale-[0.96]"
            >
              <span>52-Week Replay</span>
              <span aria-hidden="true">→</span>
            </button>
          )}
        </div>
      )}
    </div>
  );
}
