"use client";

import React, { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { motionTokens } from "@/lib/motion-tokens";
import type { Runner2026Record } from "@/lib/snapshot2026";
import { getRunnerAura } from "../runnerAura";
import type { ParticleSceneDirective } from "./Beat1Odometer";

const LETTER_PARAGRAPHS = [
  "Late 2024, SD and Rishi sold me on the idea that the runner\u2019s high was real.",
  "I was curious enough to want to find out for myself.",
  "Unlike mental stress, which can be corrosive and abstract, physical discomfort is tangible. You feel the pain in your legs and muscles when they\u2019re at their limit. It quite literally grounds you.",
  "Running also teaches you to keep your ego in check. Getting better often means slowing down when all you want to do is go faster, trusting that patience and consistency will take you further. There\u2019s humility in that process, but also a particular kind of confidence that comes from showing up day after day and seeing how far you\u2019ve come. It\u2019s something you don\u2019t just tell yourself. You feel it.",
  "Mileage Mafia started as a small attempt to share some of that with you all.",
  "I didn\u2019t know how many of you would stick with it, but watching everyone show up, find their own rhythm, and keep going has been one of the nicest parts of this year.",
];

const CLOSING_LINES = [
  "For actually giving it a shot.",
  "For showing up on the weeks you didn\u2019t feel like it.",
  "For pushing each other without ever being weird about it.",
  "For making 2026 a little healthier for all of us.",
  "Really glad we did this.",
  "Let\u2019s keep it going.",
];

type NotePhase = "sealed" | "opening" | "open";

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
  const [phase, setPhase] = useState<NotePhase>("sealed");

  useEffect(() => {
    onRunnerFocus(null);
    onParticleChange({
      shape: "ambient_nebula",
      offsetY: 0.06,
      scale: 0.85,
      opacity: phase === "open" ? 0.3 : 0.55,
    });
  }, [onRunnerFocus, onParticleChange, phase]);

  const handleOpen = () => {
    if (phase !== "sealed") return;
    if (reduceMotion) {
      setPhase("open");
      return;
    }
    setPhase("opening");
    window.setTimeout(() => {
      setPhase("open");
    }, 680);
  };

  const ease = motionTokens.easing.smooth;

  return (
    <div className="flex h-full min-h-0 w-full flex-col items-center justify-between px-4 py-4 sm:px-8 sm:py-6">
      <div className="relative flex min-h-0 w-full max-w-md flex-1 flex-col items-center justify-center">
        <AnimatePresence mode="wait" initial={false}>
          {phase !== "open" ? (
            /* ── STAGE 1: SEALED OBSIDIAN CARDSTOCK ENVELOPE ── */
            <motion.div
              key="envelope-stage"
              data-interactive="true"
              initial={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 18, scale: 0.96 }}
              animate={
                phase === "opening"
                  ? { opacity: 0, y: -12, scale: 0.98 }
                  : { opacity: 1, y: 0, scale: 1 }
              }
              exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -16, scale: 0.96 }}
              transition={{
                duration: phase === "opening" ? 0.55 : 0.65,
                delay: phase === "opening" ? 0.25 : 0,
                ease,
              }}
              className="flex flex-col items-center"
            >
              <button
                type="button"
                onClick={handleOpen}
                aria-label="Open note for the boys"
                className="group relative cursor-pointer focus-visible:outline-none"
                style={{ perspective: "900px" }}
              >
                {/* Envelope body */}
                <div
                  className="relative h-[196px] w-[296px] overflow-visible rounded-[10px] border border-white/[0.12] sm:h-[214px] sm:w-[328px]"
                  style={{
                    background:
                      "linear-gradient(160deg, #1b1f29 0%, #10131a 52%, #090b10 100%)",
                    boxShadow:
                      "0 34px 70px -18px rgba(0, 0, 0, 0.92), inset 0 1px 0 rgba(255, 255, 255, 0.16), inset 0 -10px 24px rgba(0, 0, 0, 0.55)",
                  }}
                >
                  {/* Faint ivory letter edge peeking inside */}
                  <motion.div
                    aria-hidden="true"
                    animate={
                      phase === "opening" && !reduceMotion
                        ? { y: -26, opacity: 1 }
                        : { y: 0, opacity: 0 }
                    }
                    transition={{ duration: 0.45, delay: 0.15, ease }}
                    className="pointer-events-none absolute inset-x-4 top-3 h-28 rounded-t-[4px] bg-[#f6f2ea] shadow-md"
                  />

                  {/* Left & right fold crease lines */}
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 328 214"
                    preserveAspectRatio="none"
                    className="pointer-events-none absolute inset-0 h-full w-full opacity-55"
                  >
                    <line
                      x1="0"
                      y1="214"
                      x2="164"
                      y2="108"
                      stroke="rgba(255,255,255,0.08)"
                      strokeWidth="1"
                    />
                    <line
                      x1="328"
                      y1="214"
                      x2="164"
                      y2="108"
                      stroke="rgba(255,255,255,0.08)"
                      strokeWidth="1"
                    />
                  </svg>

                  {/* Tiny embossed footer line on envelope */}
                  <div className="pointer-events-none absolute inset-x-0 bottom-5 text-center font-mono text-[8.5px] font-medium tracking-[0.26em] text-white/32 uppercase">
                    Mileage Mafia · 2026
                  </div>

                  {/* Top 3D triangular flap */}
                  <motion.div
                    aria-hidden="true"
                    animate={
                      phase === "opening" && !reduceMotion
                        ? { rotateX: 168 }
                        : { rotateX: 0 }
                    }
                    transition={{ duration: 0.5, ease: [0.32, 0.72, 0, 1] }}
                    style={{
                      transformOrigin: "top center",
                      clipPath: "polygon(0 0, 100% 0, 50% 56%)",
                      background:
                        "linear-gradient(180deg, #242936 0%, #151923 68%, #0d1016 100%)",
                      boxShadow: "inset 0 1px 0 rgba(255,255,255,0.22)",
                    }}
                    className="pointer-events-none absolute inset-0 rounded-t-[10px]"
                  />

                  {/* Subtle diagonal crease highlight */}
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 328 214"
                    preserveAspectRatio="none"
                    className="pointer-events-none absolute inset-0 h-full w-full"
                  >
                    <polyline
                      points="0,0 164,120 328,0"
                      fill="none"
                      stroke="rgba(255,255,255,0.14)"
                      strokeWidth="1"
                    />
                  </svg>

                  {/* Stamped Wax Seal */}
                  <motion.div
                    aria-hidden="true"
                    animate={
                      phase === "opening" && !reduceMotion
                        ? { scale: 0.5, opacity: 0 }
                        : { scale: 1, opacity: 1 }
                    }
                    transition={{ duration: 0.25, ease: "easeOut" }}
                    className="pointer-events-none absolute top-[54%] left-1/2 z-10 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full transition-transform duration-200 group-hover:scale-105 group-active:scale-95"
                    style={{
                      background:
                        "radial-gradient(circle at 35% 30%, #9f2a3b 0%, #681421 56%, #3c0a12 100%)",
                      boxShadow:
                        "0 6px 18px rgba(0, 0, 0, 0.8), 0 0 0 1px rgba(255, 220, 190, 0.22), inset 0 2px 3px rgba(255, 190, 180, 0.25), inset 0 -3px 6px rgba(0, 0, 0, 0.65)",
                    }}
                  >
                    <span className="mm-wrapped-serif text-[13px] font-semibold tracking-[0.06em] text-[#f3dfd0]">
                      MM
                    </span>
                  </motion.div>
                </div>
              </button>

              <p className="mt-7 font-mono text-[10px] font-medium tracking-[0.26em] text-white/55 uppercase">
                A note for the boys · Tap to open
              </p>
            </motion.div>
          ) : (
            /* ── STAGE 2: UNFOLDED WARM IVORY COTTON LETTERHEAD ── */
            <motion.article
              key="letterhead-stage"
              data-interactive="true"
              aria-label="A thank you note from 2026"
              initial={
                reduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: 28, scale: 0.96 }
              }
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={
                reduceMotion
                  ? { opacity: 0 }
                  : { opacity: 0, y: 18, scale: 0.97 }
              }
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="flex max-h-full min-h-0 w-full flex-col overflow-hidden rounded-[6px] text-neutral-900"
              style={{
                backgroundColor: "#f6f2ea",
                backgroundImage:
                  "radial-gradient(120% 80% at 50% 0%, rgba(255, 255, 255, 0.72) 0%, rgba(246, 242, 234, 0) 65%)",
                boxShadow:
                  "0 30px 70px -16px rgba(0, 0, 0, 0.85), 0 0 0 1px rgba(255, 255, 255, 0.35), inset 0 0 0 6px rgba(246, 242, 234, 1), inset 0 0 0 7px rgba(24, 24, 27, 0.08)",
              }}
            >
              {/* Scrollable stationery body */}
              <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 py-7 [-webkit-overflow-scrolling:touch] [scrollbar-width:none] sm:px-8 sm:py-8 [&::-webkit-scrollbar]:hidden">
                {/* Letterhead Masthead */}
                <header className="border-b border-neutral-900/14 pb-3.5 text-center">
                  <div className="font-mono text-[11px] font-bold tracking-[0.28em] text-neutral-900 uppercase">
                    Mileage Mafia
                  </div>
                  <div className="mt-1 font-mono text-[9px] font-medium tracking-[0.2em] text-neutral-500 uppercase">
                    December 2026 · Year Two
                  </div>
                </header>

                {/* Personal Note Body */}
                <div className="mt-6 space-y-4 text-[14.5px] leading-[1.68] text-neutral-800 sm:text-[15px]">
                  {LETTER_PARAGRAPHS.map((p, i) => (
                    <motion.p
                      key={i}
                      initial={
                        reduceMotion ? { opacity: 1 } : { opacity: 0, y: 6 }
                      }
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.45,
                        delay: reduceMotion ? 0 : 0.12 + i * 0.06,
                        ease,
                      }}
                    >
                      {p}
                    </motion.p>
                  ))}
                </div>

                {/* Tribute Sign-Off */}
                <div className="mt-7 border-t border-neutral-900/12 pt-5 text-center">
                  <h2 className="mm-wrapped-serif text-4xl leading-none text-neutral-950 sm:text-[42px]">
                    Thank you, <span className="italic">boys.</span>
                  </h2>

                  <div className="mt-4 space-y-1 text-[13.5px] leading-relaxed text-neutral-700">
                    {CLOSING_LINES.map((line) => (
                      <p key={line}>{line}</p>
                    ))}
                  </div>

                  {/* Runner Names */}
                  <ul
                    aria-label="2026 runners"
                    className="mt-5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5"
                  >
                    {runners.map((r) => {
                      const aura = getRunnerAura(r.id);
                      return (
                        <li
                          key={r.id}
                          className="flex items-center gap-1.5 text-[12px] font-semibold tracking-tight text-neutral-800"
                        >
                          <span
                            aria-hidden="true"
                            style={{ backgroundColor: aura.accentHex }}
                            className="h-1.5 w-1.5 rounded-full"
                          />
                          <span>{r.name}</span>
                        </li>
                      );
                    })}
                  </ul>

                  <p className="mm-wrapped-serif mt-5 text-xl italic text-neutral-900">
                    See you in 2027.
                  </p>
                </div>
              </div>
            </motion.article>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom controls (visible once the note is unfolded) */}
      <motion.div
        initial={false}
        animate={{
          opacity: phase === "open" ? 1 : 0,
          y: phase === "open" ? 0 : 8,
        }}
        transition={{ duration: 0.4, ease }}
        className={`flex shrink-0 items-center justify-center gap-4 pt-3 ${phase !== "open" ? "pointer-events-none" : ""
          }`}
      >
        <button
          type="button"
          tabIndex={phase === "open" ? 0 : -1}
          onClick={() => setPhase("sealed")}
          className="cursor-pointer font-mono text-[10px] font-medium tracking-[0.2em] text-white/55 uppercase transition-colors hover:text-white"
        >
          Close note
        </button>

        <button
          type="button"
          tabIndex={phase === "open" ? 0 : -1}
          onClick={onAdvance}
          className="mm-liquid-pill inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-full px-6 py-1.5 text-xs font-semibold tracking-wide text-white transition-transform duration-150 active:scale-[0.96]"
        >
          <span>2026 Standings</span>
          <span aria-hidden="true">→</span>
        </button>
      </motion.div>
    </div>
  );
}
