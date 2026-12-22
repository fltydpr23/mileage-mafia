"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import SplitRelayVisual from "@/components/SplitRelayVisual";
import { WEEKLY_BONUS_POINTS } from "@/lib/registration";

const STORAGE_KEY = "mm_2027_tour_seen_v1";

interface WelcomeTourModalProps {
  forceOpen?: boolean;
  onCloseForce?: () => void;
}

export default function WelcomeTourModal({
  forceOpen = false,
  onCloseForce,
}: WelcomeTourModalProps) {
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [slide, setSlide] = useState<0 | 1 | 2>(0);
  const [simKm, setSimKm] = useState<number>(17.5);

  useEffect(() => {
    setMounted(true);
    try {
      const seen = localStorage.getItem(STORAGE_KEY);
      if (!seen) {
        setOpen(true);
      }
    } catch {
      // Ignore storage failures
    }
  }, []);

  useEffect(() => {
    if (forceOpen) {
      setSlide(0);
      setOpen(true);
    }
  }, [forceOpen]);

  const dismiss = () => {
    try {
      localStorage.setItem(STORAGE_KEY, "1");
    } catch {}
    setOpen(false);
    onCloseForce?.();
  };

  if (!mounted) return null;

  const targetKm = 20;
  const bonusHit = simKm >= targetKm;
  const simPoints = simKm + (bonusHit ? WEEKLY_BONUS_POINTS : 0);

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[999998] flex items-center justify-center p-3 sm:p-4 pointer-events-auto">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={dismiss}
            className="absolute inset-0 bg-black/85 backdrop-blur-xl"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.95, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 12 }}
            transition={{ type: "spring", stiffness: 320, damping: 28 }}
            className="relative w-full max-w-xl max-h-[90dvh] overflow-y-auto rounded-2xl border border-white/10 bg-[#0b0b0d] p-5 sm:p-7 text-white shadow-2xl space-y-5"
          >
            {/* Top Bar */}
            <div className="flex items-start justify-between gap-3 border-b border-white/[0.07] pb-4">
              <div>
                <div className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-cyan-400 animate-pulse" />
                  <span className="text-[10px] font-black uppercase tracking-[0.24em] text-cyan-400">
                    Season 2027 · 0{slide + 1} / 03
                  </span>
                </div>
                <h2 className="mt-1 text-2xl sm:text-3xl font-black uppercase tracking-tight text-white">
                  {slide === 0
                    ? "Two Games at Once"
                    : slide === 1
                    ? "Consistency Beats Binge-Running"
                    : "Sunday Bonus Simulator"}
                </h2>
              </div>

              <button
                type="button"
                onClick={dismiss}
                className="px-3 py-1.5 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-black uppercase tracking-widest text-neutral-400 hover:text-white cursor-pointer"
              >
                Skip
              </button>
            </div>

            {/* Slide Body */}
            <AnimatePresence mode="wait">
              {slide === 0 && (
                <motion.div
                  key="slide-0"
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.18 }}
                  className="space-y-3"
                >
                  {/* Layer 1: 52-Week Macro Game */}
                  <div className="relative rounded-xl overflow-hidden border border-emerald-500/25 bg-emerald-950/15 p-4 space-y-1.5">
                    <div className="absolute left-0 top-0 bottom-0 w-1 bg-emerald-500" />
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-200">
                        Layer 01 · 52-Week Base Pot
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-950/90 border border-emerald-700/40 text-[9px] font-black uppercase text-emerald-200">
                        Never Resets
                      </span>
                    </div>
                    <p className="text-sm font-bold text-white">
                      Hit 100% of your yearly KM target by Dec 31 to split the ₹1,000 × N Base Pot equally.
                    </p>
                    <p className="text-xs text-neutral-400">
                      Open to every runner in both Premier League and Challengers League.
                    </p>
                  </div>

                  {/* Layer 2: 4-Month Split Race */}
                  <div className="relative rounded-xl overflow-hidden border border-rose-500/25 bg-rose-950/15 p-4 space-y-1.5">
                    <div className="absolute left-0 top-0 bottom-0 w-1 bg-rose-600" />
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-black uppercase tracking-[0.2em] text-rose-200">
                        Layer 02 · Three 4-Month Splits
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-rose-950/90 border border-rose-700/40 text-[9px] font-black uppercase text-rose-200">
                        Resets 3× a Year
                      </span>
                    </div>
                    <p className="text-sm font-bold text-white">
                      Premier Top 3 win ₹1,000 / ₹750 / ₹500 per split. Challengers League #1 auto-promotes (+₹400), and #2 fights #5 Premier in a 1-week Playoff (+₹250 if #2 wins).
                    </p>
                    <p className="text-xs text-neutral-400">
                      Fines &amp; streaks settle on{" "}
                      <span className="text-cyan-200 underline decoration-cyan-400/75 underline-offset-2 font-semibold">
                        April 30
                      </span>
                      ,{" "}
                      <span className="text-cyan-200 underline decoration-cyan-400/75 underline-offset-2 font-semibold">
                        August 31
                      </span>
                      , and{" "}
                      <span className="text-cyan-200 underline decoration-cyan-400/75 underline-offset-2 font-semibold">
                        December 31
                      </span>
                      .
                    </p>
                  </div>
                </motion.div>
              )}

              {slide === 1 && (
                <motion.div
                  key="slide-1"
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.18 }}
                  className="space-y-3"
                >
                  <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
                    Every valid km gives <strong className="text-white">1 point</strong>, plus{" "}
                    <strong className="text-emerald-200">+10 bonus points</strong> each week you hit your target — resetting every 4 months while your Yearly KM keeps climbing.
                  </p>
                  <SplitRelayVisual />
                </motion.div>
              )}

              {slide === 2 && (
                <motion.div
                  key="slide-2"
                  initial={{ opacity: 0, x: 10 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -10 }}
                  transition={{ duration: 0.18 }}
                  className="space-y-4"
                >
                  <p className="text-xs sm:text-sm text-neutral-300 leading-relaxed">
                    Drag the slider to simulate a week with a{" "}
                    <strong className="text-white">20.0 km weekly target</strong>. Notice what happens the moment you cross the target line on Sunday night:
                  </p>

                  <div className="rounded-xl border border-white/10 bg-black/45 p-4 sm:p-5 space-y-4">
                    <div className="flex items-end justify-between gap-4">
                      <div>
                        <div className="text-[10px] font-black uppercase tracking-[0.2em] text-neutral-400">
                          Weekly Distance Run
                        </div>
                        <div className="text-3xl font-black tabular-nums text-white mt-0.5">
                          {simKm.toFixed(1)}{" "}
                          <span className="text-sm font-bold text-neutral-500">km</span>
                        </div>
                      </div>

                      <div className="text-right">
                        <div className="text-[10px] font-black uppercase tracking-[0.2em] text-neutral-400">
                          Points Earned
                        </div>
                        <div
                          className={`text-3xl font-black tabular-nums mt-0.5 transition-colors ${
                            bonusHit ? "text-emerald-300" : "text-white"
                          }`}
                        >
                          {simPoints.toFixed(1)}{" "}
                          <span className="text-sm font-bold text-neutral-500">pts</span>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <input
                        type="range"
                        min={0}
                        max={26}
                        step={0.5}
                        value={simKm}
                        onChange={(e) => setSimKm(parseFloat(e.target.value))}
                        aria-label="Simulate weekly kilometers"
                        className="w-full accent-emerald-400 cursor-pointer"
                      />
                      <div className="flex items-center justify-between text-[10px] font-mono text-neutral-500">
                        <span>0 km</span>
                        <span className="text-amber-200 font-bold">
                          Target: 20.0 km (+10 pts)
                        </span>
                        <span>26 km</span>
                      </div>
                    </div>

                    <div
                      className={`rounded-lg border px-3.5 py-2.5 text-xs font-bold transition-colors ${
                        bonusHit
                          ? "border-emerald-500/40 bg-emerald-950/35 text-emerald-200"
                          : "border-white/10 bg-white/[0.03] text-neutral-400"
                      }`}
                    >
                      {bonusHit
                        ? `✓ Target Hit! ${simKm.toFixed(1)} km + ${WEEKLY_BONUS_POINTS} Sunday Bonus = ${simPoints.toFixed(1)} pts`
                        : `${(targetKm - simKm).toFixed(1)} km left before Sunday 11:59 pm IST to unlock +${WEEKLY_BONUS_POINTS} Bonus pts!`}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Footer Controls */}
            <div className="flex items-center justify-between gap-3 border-t border-white/[0.07] pt-4">
              <div className="flex items-center gap-1.5">
                {([0, 1, 2] as const).map((idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setSlide(idx)}
                    aria-label={`Slide ${idx + 1}`}
                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                      slide === idx ? "w-6 bg-cyan-400" : "w-2 bg-white/20"
                    }`}
                  />
                ))}
              </div>

              <div className="flex items-center gap-2">
                {slide > 0 && (
                  <button
                    type="button"
                    onClick={() => setSlide((s) => (s - 1) as 0 | 1 | 2)}
                    className="px-4 py-2 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 text-[10px] font-black uppercase tracking-[0.16em] text-neutral-300 cursor-pointer"
                  >
                    Back
                  </button>
                )}

                {slide < 2 ? (
                  <button
                    type="button"
                    onClick={() => setSlide((s) => (s + 1) as 0 | 1 | 2)}
                    className="px-5 py-2 rounded-full bg-white hover:bg-neutral-200 text-neutral-950 text-[10px] font-black uppercase tracking-[0.16em] cursor-pointer"
                  >
                    Next →
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={dismiss}
                    className="px-5 py-2 rounded-full bg-emerald-400 hover:bg-emerald-300 text-neutral-950 text-[10px] font-black uppercase tracking-[0.16em] cursor-pointer"
                  >
                    Enter Standings →
                  </button>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
