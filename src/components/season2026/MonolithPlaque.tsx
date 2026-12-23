"use client";

import React, { useCallback } from "react";
import {
  AnimatePresence,
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import { motionTokens, springs } from "@/lib/motion-tokens";
import type { Superlative2026Award } from "@/lib/snapshot2026";
import { KineticWords } from "./KineticWords";
import { getRunnerAura } from "./runnerAura";

function splitEditorialTitle(title: string): { lead: string; italicTail: string } {
  const words = title.trim().split(/\s+/);
  if (words.length <= 1) return { lead: "", italicTail: title };
  return {
    lead: words.slice(0, -1).join(" "),
    italicTail: words[words.length - 1],
  };
}

/**
 * CNC-machined anodized standoff bolt mounted at each of the 4 corners
 * of the trophy monolith, visually bolting the floating optical acrylic
 * faceplate above the brushed titanium billet baseplate.
 */
function MachinedStandoffPin({
  positionCls,
  accentHex,
  rusted = false,
}: {
  positionCls: string;
  accentHex: string;
  rusted?: boolean;
}) {
  if (rusted) {
    return (
      <span
        aria-hidden="true"
        style={{
          background:
            "radial-gradient(circle at 38% 35%, #9a5b32 0%, #5c2e16 55%, #2b160d 100%)",
          boxShadow:
            "0 0 0 3px rgba(120, 53, 15, 0.24), 0 3px 6px rgba(0,0,0,0.9), inset 0 1px 1px rgba(180,83,9,0.35)",
        }}
        className={`pointer-events-none absolute z-30 flex h-3 w-3 items-center justify-center rounded-full opacity-90 ${positionCls}`}
      >
        {/* Worn, slightly crooked flathead screw slot */}
        <span className="h-[1.5px] w-2 rotate-[32deg] rounded-full bg-[#1a0d07]/90" />
      </span>
    );
  }
  return (
    <span
      aria-hidden="true"
      style={{
        background: `conic-gradient(from 40deg, #f8fafc 0deg, ${accentHex} 75deg, #161b26 165deg, #94a3b8 245deg, #0f131a 315deg, #f8fafc 360deg)`,
        boxShadow:
          "0 3px 6px rgba(0,0,0,0.88), 0 0 0 1px rgba(0,0,0,0.75), inset 0 0.5px 0.5px rgba(255,255,255,0.65)",
      }}
      className={`pointer-events-none absolute z-30 flex h-3 w-3 items-center justify-center rounded-full ${positionCls}`}
    >
      {/* Precision machined inner hex/bore recess */}
      <span className="h-1.5 w-1.5 rounded-full bg-[#0a0d13] shadow-[inset_0_1px_1px_rgba(0,0,0,0.95),0_0.5px_0_rgba(255,255,255,0.35)]" />
    </span>
  );
}

/**
 * Plaque Option 2 — Brushed Anodized Metal Monolith + Floating Optical Acrylic Faceplate.
 * Engineered with 5 physical depth planes (Porsche / F1 Paddock Trophy aesthetic):
 * 1. Solid 3D extruded anodized billet chassis with visible 7px metallic bottom undercarriage wall
 * 2. Dark CNC-brushed titanium backplate (opaque, heavy, zero background bleed-through)
 * 3. 4 machined metallic corner standoff pins with conic reflections & cast shadows
 * 4. Elevated beveled acrylic faceplate casting a physical drop-shadow onto the metal backplate
 * 5. Recessed engraved metal inlay well housing the winner's name
 */
export default function MonolithPlaque({
  award,
  variant = "fame",
  recipientEyebrow,
  contendersToggleLabel,
  swipeDir = 1,
  showContenders,
  onToggleContenders,
  onRunnerFocus,
}: {
  award: Superlative2026Award;
  variant?: "fame" | "shame";
  recipientEyebrow: string;
  contendersToggleLabel: string;
  swipeDir?: 1 | -1;
  showContenders: boolean;
  onToggleContenders: () => void;
  onRunnerFocus: (runnerId: string | null) => void;
}) {
  const reduceMotion = useReducedMotion();
  const aura = getRunnerAura(award.winnerId);
  const { lead, italicTail } = splitEditorialTitle(award.title);

  const normX = useMotionValue(0.5);
  const normY = useMotionValue(0.5);
  const smoothX = useSpring(normX, springs.release);
  const smoothY = useSpring(normY, springs.release);

  const rotateX = useTransform(smoothY, [0, 1], [6, -6]);
  const rotateY = useTransform(smoothX, [0, 1], [-7, 7]);
  const glareX = useTransform(smoothX, [0, 1], ["12%", "88%"]);
  const glareY = useTransform(smoothY, [0, 1], ["8%", "92%"]);
  const acrylicGlare = useMotionTemplate`radial-gradient(280px circle at ${glareX} ${glareY}, rgba(255,255,255,0.22) 0%, rgba(255,255,255,0.04) 42%, transparent 72%)`;

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (reduceMotion) return;
      const rect = e.currentTarget.getBoundingClientRect();
      normX.set(Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width)));
      normY.set(Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height)));
    },
    [normX, normY, reduceMotion]
  );

  const handlePointerLeave = useCallback(() => {
    normX.set(0.5);
    normY.set(0.5);
  }, [normX, normY]);

  // Fame = warm brushed titanium + winner house anodization; Shame = torched dark gunmetal + ember edge
  const missingCorner: "tl" | "br" | "tr" | null =
    variant !== "shame"
      ? null
      : award.id === "hibernation_mode"
        ? "br"
        : award.id === "cardio_allergic"
          ? "tr"
          : "tl";

  const shameTiltCls =
    missingCorner === "tl"
      ? "origin-top-right rotate-[-5.5deg]"
      : missingCorner === "br"
        ? "origin-top-left rotate-[4.8deg]"
        : missingCorner === "tr"
          ? "origin-top-left rotate-[6.2deg]"
          : "";

  const collarGradient =
    variant === "fame"
      ? `linear-gradient(148deg, rgba(255,255,255,0.52) 0%, ${aura.borderTintCss} 26%, #181d27 56%, #0c0f15 80%, ${aura.borderTintCss} 100%)`
      : `linear-gradient(148deg, rgba(120, 90, 74, 0.42) 0%, rgba(68, 52, 46, 0.65) 28%, #1a1718 58%, #0e0c0d 82%, rgba(120, 53, 15, 0.38) 100%)`;

  const extrusionShadow =
    variant === "fame"
      ? `0 6px 0 0 #141923, 0 7.5px 0 0 ${aura.borderTintCss}, 0 11px 0 0 #090b10, 0 34px 68px -12px rgba(0, 0, 0, 0.92)`
      : `0 4px 0 0 #161314, 0 5px 0 0 rgba(120, 53, 15, 0.35), 0 8px 0 0 #090808, 0 26px 50px -12px rgba(0, 0, 0, 0.88)`;

  return (
    <div
      style={{ perspective: "1200px" }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      className="w-full"
    >
      <AnimatePresence mode="wait" initial={false} custom={swipeDir}>
        <motion.div
          key={award.id}
          custom={swipeDir}
          style={
            reduceMotion
              ? {
                  background: collarGradient,
                  boxShadow: extrusionShadow,
                }
              : {
                  rotateX,
                  rotateY,
                  background: collarGradient,
                  boxShadow: extrusionShadow,
                }
          }
          initial={
            reduceMotion
              ? { opacity: 1 }
              : {
                  opacity: 0,
                  x: swipeDir * motionTokens.distance.xl,
                  scale: 0.98,
                }
          }
          animate={{ opacity: 1, x: 0, scale: 1 }}
          exit={
            reduceMotion
              ? { opacity: 0 }
              : {
                  opacity: 0,
                  x: swipeDir * -motionTokens.distance.xl,
                  scale: 0.98,
                }
          }
          transition={{
            duration: motionTokens.duration.normal,
            ease: motionTokens.easing.smooth,
          }}
          className={`relative w-full rounded-[26px] p-[2px] sm:rounded-[28px] ${shameTiltCls}`}
          whileTap={
            variant === "shame" && !reduceMotion
              ? {
                  rotate: missingCorner === "tl" ? -8.5 : 8.5,
                  y: 8,
                  transition: { duration: 0.14 },
                }
              : undefined
          }
        >
          {/* ── LAYER 2: SOLID CNC-BRUSHED ANODIZED TITANIUM MONOLITH BASEPLATE ── */}
          {/* Concentric: 28px outer - 2px chamfer = 26px billet base */}
          <div
            style={{
              backgroundColor: "#0c0f16",
              backgroundImage: `
                radial-gradient(125% 85% at 50% -5%, ${aura.glassTintCss} 0%, rgba(12, 15, 22, 0) 66%),
                repeating-linear-gradient(90deg, rgba(255,255,255,0.022) 0px, rgba(255,255,255,0.022) 1px, transparent 1px, transparent 3px),
                linear-gradient(170deg, #171c27 0%, #0d1017 46%, #080a0f 100%)
              `,
              boxShadow:
                "inset 0 1.5px 1px rgba(255,255,255,0.22), inset 0 -3px 8px rgba(0,0,0,0.85)",
            }}
            className="relative overflow-hidden rounded-[26px] p-2.5 sm:p-3"
          >
            {/* ── LAYER 3: 4 MACHINED METALLIC CORNER STANDOFF PINS ── */}
            {missingCorner === "tl" ? (
              <span
                aria-hidden="true"
                title="Missing screw"
                className="pointer-events-none absolute left-4 top-4 z-30 h-2.5 w-2.5 rounded-full border border-amber-900/40 bg-black/95 shadow-[inset_0_2px_4px_rgba(0,0,0,1)] sm:left-5 sm:top-5"
              />
            ) : (
              <MachinedStandoffPin
                positionCls="top-4 left-4 sm:top-5 sm:left-5"
                accentHex={aura.accentHex}
                rusted={variant === "shame"}
              />
            )}
            {missingCorner === "tr" ? (
              <span
                aria-hidden="true"
                title="Missing screw"
                className="pointer-events-none absolute right-4 top-4 z-30 h-2.5 w-2.5 rounded-full border border-amber-900/40 bg-black/95 shadow-[inset_0_2px_4px_rgba(0,0,0,1)] sm:right-5 sm:top-5"
              />
            ) : (
              <MachinedStandoffPin
                positionCls="top-4 right-4 sm:top-5 sm:right-5"
                accentHex={aura.accentHex}
                rusted={variant === "shame"}
              />
            )}
            <MachinedStandoffPin
              positionCls="bottom-4 left-4 sm:bottom-5 sm:left-5"
              accentHex={aura.accentHex}
              rusted={variant === "shame"}
            />
            {missingCorner === "br" ? (
              <span
                aria-hidden="true"
                title="Missing screw"
                className="pointer-events-none absolute bottom-4 right-4 z-30 h-2.5 w-2.5 rounded-full border border-amber-900/40 bg-black/95 shadow-[inset_0_2px_4px_rgba(0,0,0,1)] sm:bottom-5 sm:right-5"
              />
            ) : (
              <MachinedStandoffPin
                positionCls="bottom-4 right-4 sm:bottom-5 sm:right-5"
                accentHex={aura.accentHex}
                rusted={variant === "shame"}
              />
            )}

            {/* ── LAYER 4: FLOATING BEVELED OPTICAL ACRYLIC FACEPLATE ── */}
            <div
              style={{
                background: `
                  linear-gradient(135deg, rgba(255,255,255,0.13) 0%, rgba(255,255,255,0.02) 34%, rgba(8,11,17,0.55) 68%, rgba(255,255,255,0.07) 100%)
                `,
                borderColor: aura.borderTintCss,
                boxShadow: `
                  0 12px 24px -6px rgba(0, 0, 0, 0.9),
                  0 3px 0 0 rgba(255, 255, 255, 0.08),
                  inset 0 1.5px 0.5px rgba(255, 255, 255, 0.55),
                  inset 1px 0 0.5px rgba(255, 255, 255, 0.22),
                  inset 0 -2px 2px rgba(0, 0, 0, 0.65)
                `,
              }}
              className="relative overflow-hidden rounded-[18px] border px-4 py-4 backdrop-blur-md [@media(min-height:740px)]:py-5 sm:px-7 sm:py-6"
            >
              {/* Crisp static 45° optical crystal reflection ribbon */}
              <div
                aria-hidden="true"
                style={{
                  background:
                    "linear-gradient(118deg, transparent 18%, rgba(255,255,255,0.07) 34%, rgba(255,255,255,0.015) 42%, transparent 56%)",
                }}
                className="pointer-events-none absolute inset-0"
              />

              {/* Top anodized specular prism bar along the acrylic bevel */}
              <span
                aria-hidden="true"
                style={{
                  background: `linear-gradient(90deg, transparent 8%, ${aura.accentHex} 50%, transparent 92%)`,
                }}
                className="pointer-events-none absolute inset-x-0 top-0 h-[2px] opacity-85"
              />

              {!reduceMotion && (
                <motion.div
                  aria-hidden="true"
                  style={{ background: acrylicGlare }}
                  className="pointer-events-none absolute inset-0 mix-blend-screen"
                />
              )}

              {/* ── LAYER 5: ENGRAVED TROPHY TYPOGRAPHY & RECESSED WINNER INLAY ── */}
              <div className="relative z-10 flex flex-col items-center text-center">
                {/* Engraved Category Groove */}
                <div className="flex w-full items-center gap-3 px-4">
                  <span className="h-[1px] flex-1 bg-gradient-to-r from-transparent to-white/30 shadow-[0_1px_0_rgba(0,0,0,0.8)]" />
                  <span
                    style={{ color: aura.accentHex }}
                    className="font-mono text-[9.5px] font-bold tracking-[0.26em] uppercase"
                  >
                    {award.category}
                  </span>
                  <span className="h-[1px] flex-1 bg-gradient-to-l from-transparent to-white/30 shadow-[0_1px_0_rgba(0,0,0,0.8)]" />
                </div>

                {/* Monumental Engraved Serif Award Title */}
                <KineticWords
                  as="h2"
                  delay={0.04}
                  stagger={0.06}
                  className="mm-wrapped-serif mt-2 text-[32px] leading-none text-white drop-shadow-[0_3px_6px_rgba(0,0,0,0.85)] sm:text-4xl"
                  segments={
                    lead
                      ? [
                          { text: lead },
                          { text: italicTail, italic: true },
                        ]
                      : [{ text: italicTail, italic: true }]
                  }
                />

                <AnimatePresence mode="wait" initial={false}>
                  {!showContenders ? (
                    <motion.div
                      key="monolith-front"
                      initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                      transition={{
                        duration: motionTokens.duration.fast,
                        ease: motionTokens.easing.smooth,
                      }}
                      className="mt-3.5 flex w-full flex-col items-center"
                    >
                      {/* Sunken Machined Metal Inlay Well for Winner Name */}
                      <div
                        style={{
                          background: `linear-gradient(180deg, rgba(5, 7, 11, 0.82) 0%, rgba(12, 16, 24, 0.68) 100%)`,
                          boxShadow: `
                            inset 0 2px 6px rgba(0, 0, 0, 0.92),
                            inset 0 0 0 1px rgba(255, 255, 255, 0.08),
                            0 1px 0 rgba(255, 255, 255, 0.16)
                          `,
                        }}
                        className="w-full rounded-[12px] px-4 py-3"
                      >
                        <div className="font-mono text-[9px] font-semibold tracking-[0.28em] text-white/45 uppercase">
                          {recipientEyebrow}
                        </div>
                        <motion.div
                          initial={
                            reduceMotion ? { opacity: 1 } : { opacity: 0, y: 6 }
                          }
                          animate={{ opacity: 1, y: 0 }}
                          transition={{
                            duration: motionTokens.duration.normal,
                            delay: 0.1,
                            ease: motionTokens.easing.smooth,
                          }}
                          style={{
                            textShadow: `0 2px 0 rgba(0,0,0,0.95), 0 8px 28px ${aura.glassTintCss}`,
                          }}
                          className="mt-1 text-4xl font-bold leading-none tracking-[-0.04em] text-white sm:text-5xl"
                        >
                          {award.winnerName}
                        </motion.div>
                      </div>

                      {/* Engraved Hero Metric & Story Blurb */}
                      <div className="mt-3.5 flex items-baseline justify-center gap-2">
                        <span
                          style={{ color: aura.accentHex }}
                          className="text-2xl font-bold tracking-tight tabular-nums drop-shadow-[0_2px_8px_rgba(0,0,0,0.8)] sm:text-3xl"
                        >
                          {award.heroStat}
                        </span>
                        <span className="mm-wrapped-serif italic text-lg text-white/85 sm:text-xl">
                          {award.heroUnit}
                        </span>
                      </div>

                      <p className="mt-1 max-w-xs text-xs leading-relaxed text-white/70">
                        {award.blurb}
                      </p>
                    </motion.div>
                  ) : (
                    <motion.div
                      key="monolith-contenders"
                      initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: 6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                      transition={springs.snappy}
                      style={{
                        boxShadow:
                          "inset 0 2px 6px rgba(0,0,0,0.9), 0 1px 0 rgba(255,255,255,0.12)",
                      }}
                      className="mt-3.5 w-full divide-y divide-white/[0.08] rounded-[12px] bg-[#07090e]/80 px-3.5 py-1 text-left"
                    >
                      {award.contenders.map((c, cIdx) => {
                        const cAura = getRunnerAura(c.runnerId);
                        return (
                          <button
                            key={`${award.id}-${c.runnerId}`}
                            type="button"
                            onPointerDownCapture={(e) => e.stopPropagation()}
                            onClick={() => onRunnerFocus(c.runnerId)}
                            className="flex w-full cursor-pointer items-center justify-between gap-3 py-2.5 text-left transition-opacity duration-150 hover:opacity-100 active:opacity-80"
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <span
                                style={{
                                  color:
                                    cIdx === 0
                                      ? cAura.accentHex
                                      : "rgba(255,255,255,0.55)",
                                }}
                                className="mm-wrapped-serif italic w-4 shrink-0 text-base"
                              >
                                {cIdx + 1}
                              </span>
                              <div className="min-w-0">
                                <div className="truncate text-xs font-semibold text-white sm:text-sm">
                                  {c.name}
                                </div>
                                <div className="truncate text-[10.5px] text-white/55">
                                  {c.subLabel}
                                </div>
                              </div>
                            </div>
                            <span className="shrink-0 text-xs font-bold text-white tabular-nums">
                              {c.valueLabel}
                            </span>
                          </button>
                        );
                      })}
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Borderless laser-etched toggle link — zero pill chrome */}
                <button
                  type="button"
                  onPointerDownCapture={(e) => e.stopPropagation()}
                  onClick={onToggleContenders}
                  aria-expanded={showContenders}
                  className="mt-3.5 inline-flex cursor-pointer items-center gap-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-[0.22em] text-white/55 uppercase transition-colors duration-150 hover:text-white"
                >
                  <span>
                    {showContenders ? "Back to plaque" : contendersToggleLabel}
                  </span>
                  <span aria-hidden="true">{showContenders ? "↺" : "↗"}</span>
                </button>
              </div>
            </div>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
