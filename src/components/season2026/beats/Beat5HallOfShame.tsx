"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useReducedMotion,
  type PanInfo,
} from "motion/react";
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
import type { ParticleSceneDirective } from "./Beat1Odometer";

type ShameStage = "quiz" | "plaques" | "receipt";

const SHAME_SHAPES: Record<string, ParticleShapeId> = {
  chief_pot_sponsor: "rupee_coin",
  hibernation_mode: "hibernation",
  rich_and_reckless: "crooked_crown",
  cardio_allergic: "flatline",
};

const SWIPE_OFFSET_PX = 46;
const SWIPE_VELOCITY_PX = 340;

export default function Beat5HallOfShame({
  shameAwards,
  fineReceipts,
  summary,
  onRunnerFocus,
  onParticleChange,
  onAdvance,
}: {
  shameAwards: Superlative2026Award[];
  fineReceipts: FineReceiptRow[];
  summary: Club2026Summary;
  onRunnerFocus: (runnerId: string | null) => void;
  onParticleChange: (scene: ParticleSceneDirective) => void;
  onAdvance: () => void;
}) {
  const reduceMotion = useReducedMotion();
  const [stage, setStage] = useState<ShameStage>(
    fineReceipts.length >= 2 ? "quiz" : "plaques"
  );
  const [pickedQuizId, setPickedQuizId] = useState<string | null>(null);
  const [plaqueIdx, setPlaqueIdx] = useState(0);
  const [swipeDir, setSwipeDir] = useState<1 | -1>(1);
  const [hasSwiped, setHasSwiped] = useState(false);
  const [showOffenders, setShowOffenders] = useState(false);
  const [printedCount, setPrintedCount] = useState(0);

  const bgTouchStartRef = useRef<{ x: number; y: number } | null>(null);
  const horizWheelLockRef = useRef<number>(0);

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

  const stepPlaque = useCallback(
    (delta: 1 | -1) => {
      const next = plaqueIdx + delta;
      if (next < 0) return;
      setHasSwiped(true);
      if (next >= shameAwards.length) {
        setStage("receipt");
        return;
      }
      setSwipeDir(delta);
      setShowOffenders(false);
      setPlaqueIdx(next);
    },
    [plaqueIdx, shameAwards.length]
  );

  useEffect(() => {
    if (stage !== "plaques") return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight") {
        e.preventDefault();
        stepPlaque(1);
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        stepPlaque(-1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [stage, stepPlaque]);

  const handleDragEnd = useCallback(
    (_event: MouseEvent | TouchEvent | PointerEvent, info: PanInfo) => {
      const { offset, velocity } = info;
      if (offset.x < -SWIPE_OFFSET_PX || velocity.x < -SWIPE_VELOCITY_PX) {
        stepPlaque(1);
      } else if (offset.x > SWIPE_OFFSET_PX || velocity.x > SWIPE_VELOCITY_PX) {
        stepPlaque(-1);
      }
    },
    [stepPlaque]
  );

  if (shameAwards.length === 0) return null;

  const isLastPlaque = plaqueIdx >= shameAwards.length - 1;

  return (
    <div
      onWheel={(e) => {
        if (stage !== "plaques") return;
        if (Math.abs(e.deltaX) > Math.abs(e.deltaY) && Math.abs(e.deltaX) > 28) {
          const now = performance.now();
          if (now - horizWheelLockRef.current < 480) return;
          horizWheelLockRef.current = now;
          if (e.deltaX > 0) stepPlaque(1);
          else stepPlaque(-1);
        }
      }}
      className="flex h-full min-h-0 w-full flex-col justify-between px-4 py-3 sm:px-8 sm:py-5"
    >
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
          <div className="mt-2 flex items-center justify-center gap-6 border-b border-white/[0.08] pb-1.5 text-[11px] font-medium tracking-[0.16em] uppercase">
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
                className="min-h-[76px] flex-1 sm:min-h-[110px]"
              />

              <span className="text-xs font-medium tracking-[0.18em] text-white/60 uppercase">
                At the other end of Strava…
              </span>

              <KineticWords
                as="h2"
                delay={0.08}
                stagger={0.055}
                className="mm-wrapped-serif mt-1.5 text-4xl leading-[1.04] text-white sm:text-5xl"
                segments={[
                  { text: "The boys donated" },
                  {
                    text: `₹${summary.totalPenaltyVaultInr.toLocaleString("en-IN")}`,
                    italic: true,
                  },
                  { text: "into the fine jar." },
                ]}
              />

              <motion.p
                initial={reduceMotion ? { opacity: 1 } : { opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ delay: 0.5, duration: motionTokens.duration.normal }}
                className="mt-2 text-sm leading-relaxed text-white/65"
              >
                Who was our #1 most generous sponsor of 2026?
              </motion.p>

              <div className="mt-4 space-y-2">
                {quizData.options.map((opt, idx) => {
                  const isWinner = opt.runnerId === quizData.winner.runnerId;
                  const isPicked = pickedQuizId === opt.runnerId;
                  const revealed = pickedQuizId !== null;
                  const aura = getRunnerAura(opt.runnerId);
                  const ratio = Math.max(
                    0.12,
                    Math.min(
                      1,
                      opt.fineInr / Math.max(1, quizData.winner.fineInr)
                    )
                  );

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
                      }}
                      style={
                        revealed && isWinner
                          ? {
                              borderColor: aura.borderTintCss,
                              backgroundColor: aura.glassTintCss,
                            }
                          : undefined
                      }
                      className={`mm-liquid-glass relative flex min-h-[52px] w-full cursor-pointer items-center justify-between overflow-hidden rounded-[20px] px-4 py-2.5 text-left transition-[opacity,transform,border-color] duration-150 active:scale-[0.98] ${
                        revealed && !isWinner && !isPicked
                          ? "opacity-50"
                          : "opacity-100"
                      }`}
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
                            background: isWinner
                              ? `linear-gradient(90deg, ${aura.glassTintCss}, transparent)`
                              : "rgba(255,255,255,0.06)",
                          }}
                          className="pointer-events-none absolute inset-y-0 left-0 w-full"
                        />
                      )}

                      <span className="relative z-10 text-lg font-semibold text-white">
                        {opt.name}
                      </span>

                      {revealed ? (
                        <div className="relative z-10 text-right tabular-nums">
                          <div
                            style={isWinner ? { color: aura.accentHex } : undefined}
                            className="text-sm font-bold text-white"
                          >
                            ₹{opt.fineInr.toLocaleString("en-IN")}
                          </div>
                          <div className="text-[11px] text-white/55">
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
                  className="mm-liquid-glass mt-3 rounded-[20px] px-4 py-2.5 text-xs leading-relaxed text-white/85 sm:text-sm"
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

          {/* ── STAGE 2: SWIPABLE 3D TORCHED-GUNMETAL MONOLITH SHAME PLAQUES ── */}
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
              {/* Open 3D Viewport Window for Rupee Coin / Moon+Zzz / Crooked Crown / Flatline ECG */}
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
                  const dx =
                    (e.changedTouches[0]?.clientX ?? start.x) - start.x;
                  const dy =
                    (e.changedTouches[0]?.clientY ?? start.y) - start.y;
                  if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.15) {
                    if (dx < 0) stepPlaque(1);
                    else stepPlaque(-1);
                  }
                }}
                className="min-h-[108px] flex-1 sm:min-h-[150px]"
              />

              <div className="flex shrink-0 flex-col items-center pb-1">
                <MonolithPlaque
                  award={activePlaque}
                  variant="shame"
                  recipientEyebrow="Inducted"
                  contendersToggleLabel="Top 3 culprits"
                  swipeDir={swipeDir}
                  showContenders={showOffenders}
                  onToggleContenders={() => {
                    const next = !showOffenders;
                    setShowOffenders(next);
                    if (!next) onRunnerFocus(activePlaque.winnerId);
                  }}
                  onRunnerFocus={onRunnerFocus}
                  onDragEnd={handleDragEnd}
                />

                {/* Unboxed Progress Ticks + Subtle "Swipe" Whisper */}
                <div className="mt-5 flex flex-col items-center gap-2">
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
                            setHasSwiped(true);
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

                  <motion.div
                    aria-hidden="true"
                    animate={
                      reduceMotion
                        ? { opacity: 0.55 }
                        : {
                            x: [0, -4, 0],
                            opacity: hasSwiped
                              ? [0.35, 0.6, 0.35]
                              : [0.45, 0.88, 0.45],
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
                    <span>
                      {isLastPlaque ? "Swipe for Fine Receipt" : "Swipe"}
                    </span>
                  </motion.div>
                </div>
              </div>
            </motion.div>
          )}

          {/* ── STAGE 3: FROSTED APPLE WALLET / UPI FINE JAR RECEIPT ── */}
          {stage === "receipt" && (
            <motion.div
              key="shame-receipt"
              data-scrollable="true"
              initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -12 }}
              transition={springs.gentle}
              className="mm-liquid-plaque my-auto flex max-h-full min-h-0 flex-col overflow-hidden rounded-[28px] p-5 sm:p-6"
            >
              <div className="shrink-0 border-b border-dashed border-white/20 pb-3 text-center">
                <span className="text-[10px] font-medium tracking-[0.26em] text-white/55 uppercase">
                  Mileage Mafia · 2026 Audit
                </span>
                <h3 className="mm-wrapped-serif mt-1 text-3xl text-white">
                  Official Fine <span className="italic">Receipt</span>
                </h3>
              </div>

              <div
                data-scrollable="true"
                className="my-3 min-h-0 flex-1 space-y-1.5 overflow-y-auto overscroll-contain pr-0.5 [-webkit-overflow-scrolling:touch] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
              >
                {fineReceipts.slice(0, printedCount).map((row, idx) => {
                  const aura = getRunnerAura(row.runnerId);
                  return (
                    <motion.button
                      key={row.runnerId}
                      type="button"
                      initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={springs.snappy}
                      onClick={() => onRunnerFocus(row.runnerId)}
                      className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-[14px] bg-white/[0.05] px-3.5 py-2.5 text-left transition-colors duration-150 hover:bg-white/[0.10]"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span
                          aria-hidden="true"
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: aura.accentHex }}
                        />
                        <span className="truncate text-sm font-semibold text-white">
                          {idx + 1}. {row.name}
                        </span>
                        <span className="shrink-0 text-[11px] text-white/45">
                          ({row.zeroWeeks}× B2B)
                        </span>
                      </div>
                      <span
                        style={{ color: aura.accentHex }}
                        className="shrink-0 text-sm font-bold tabular-nums"
                      >
                        ₹{row.fineInr.toLocaleString("en-IN")}
                      </span>
                    </motion.button>
                  );
                })}
              </div>

              <div className="shrink-0 border-t border-dashed border-white/20 pt-3">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs font-medium tracking-[0.16em] text-white/60 uppercase">
                    Total Fine Jar
                  </span>
                  <span className="text-2xl font-bold tracking-tight text-white tabular-nums">
                    ₹{summary.totalPenaltyVaultInr.toLocaleString("en-IN")}
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-white/50">
                  Tap any donor above to spotlight · 100% rolled into the pot
                </p>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom Controls (only shown on Quiz and Final Receipt; Plaques stage is pure swipe!) */}
      {stage !== "plaques" && (
        <div className="mt-2 flex shrink-0 items-center justify-center gap-2.5">
          {stage === "quiz" ? (
            <button
              type="button"
              onClick={() => setStage("plaques")}
              className="mm-liquid-pill inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-full px-6 py-2 text-xs font-semibold tracking-wide text-white transition-transform duration-150 active:scale-[0.96]"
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
              className="mm-liquid-pill inline-flex min-h-[42px] cursor-pointer items-center gap-2 rounded-full px-6 py-2 text-xs font-semibold tracking-wide text-white transition-transform duration-150 active:scale-[0.96]"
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
