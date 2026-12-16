"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";

interface PotBreakdownModalProps {
  isOpen: boolean;
  onClose: () => void;
  globalStats: {
    totalRunners?: number;
    totalPot: number;
    oathPot: number;
    penaltyFund: number;
    zeroKmFinesTotal?: number;
    bountiesEarnedTotal?: number;
  };
}

export default function PotBreakdownModal({
  isOpen,
  onClose,
  globalStats,
}: PotBreakdownModalProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return null;

  const zeroKmFines = globalStats.zeroKmFinesTotal ?? 0;
  const penaltyVault = globalStats.penaltyFund ?? 0;
  const oathPot = globalStats.oathPot ?? 0;
  const bountiesCredited = globalStats.bountiesEarnedTotal ?? 0;
  const totalPot = globalStats.totalPot ?? oathPot + penaltyVault;
  const runnerCount = globalStats.totalRunners ?? Math.round(oathPot / 1000);

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[999999] flex items-center justify-center p-4 pointer-events-auto">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/80 backdrop-blur-xl"
          />

          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 12 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: 12 }}
            transition={{ type: "spring", stiffness: 320, damping: 26 }}
            className="relative w-full max-w-sm bg-[#0b0b0c] border border-white/10 rounded-2xl p-6 shadow-2xl overflow-hidden text-white"
          >
            {/* Header */}
            <div className="flex items-start justify-between pb-4 border-b border-white/[0.07]">
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
                  <span className="text-[9.5px] font-black uppercase tracking-[0.22em] text-cyan-400">
                    Syndicate Treasury
                  </span>
                </div>
                <h3 className="text-2xl font-black uppercase tracking-tight text-white mt-1">
                  Pot Breakdown
                </h3>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/10 border border-white/10 flex items-center justify-center text-neutral-400 hover:text-white text-xs font-bold transition-colors cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Hero Total */}
            <div className="my-5 p-4 rounded-xl bg-amber-900/15 border border-amber-500/25 flex items-center justify-between">
              <div>
                <div className="text-[9.5px] font-black text-amber-200/80 uppercase tracking-[0.2em]">
                  Total Prize Pool
                </div>
                <div className="text-3xl font-black tracking-tight tabular-nums text-amber-200 mt-0.5">
                  ₹{totalPot.toLocaleString("en-IN")}
                </div>
              </div>
            </div>

            {/* Breakdown Tiles */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between p-3.5 rounded-xl bg-black/40 border border-white/5">
                <div>
                  <div className="text-xs font-black uppercase tracking-wider text-white">
                    Base Finisher Pot
                  </div>
                  <div className="text-[10px] font-mono text-neutral-500 mt-0.5">
                    ₹1,000 × {runnerCount} runners · Open to both leagues
                  </div>
                </div>
                <div className="text-sm font-black tabular-nums text-emerald-200">
                  ₹{oathPot.toLocaleString("en-IN")}
                </div>
              </div>

              <div className="flex items-center justify-between p-3.5 rounded-xl bg-black/40 border border-white/5">
                <div>
                  <div className="text-xs font-black uppercase tracking-wider text-white">
                    Deadline Day Fines
                  </div>
                  <div className="text-[10px] font-mono text-neutral-500 mt-0.5">
                    B2B 0-km &amp; Relegation penalties
                  </div>
                </div>
                <div className="text-sm font-black tabular-nums text-rose-200">
                  ₹{zeroKmFines.toLocaleString("en-IN")}
                </div>
              </div>

              <div className="flex items-center justify-between p-3.5 rounded-xl bg-black/40 border border-white/5">
                <div>
                  <div className="text-xs font-black uppercase tracking-wider text-white">
                    Split Prizes &amp; Streaks
                  </div>
                  <div className="text-[10px] font-mono text-neutral-500 mt-0.5">
                    Funded from up to 70% of split fines
                  </div>
                </div>
                <div className="text-sm font-black tabular-nums text-cyan-200">
                  −₹{bountiesCredited.toLocaleString("en-IN")}
                </div>
              </div>

              <div className="flex items-center justify-between p-3.5 rounded-xl bg-black/40 border border-white/5">
                <div>
                  <div className="text-xs font-black uppercase tracking-wider text-white">
                    Year-End Vault (30%+ Reserve)
                  </div>
                  <div className="text-[10px] font-mono text-neutral-500 mt-0.5">
                    50% / 30% / 20% Dec 31 Premier Podium
                  </div>
                </div>
                <div className="text-sm font-black tabular-nums text-amber-200">
                  ₹{penaltyVault.toLocaleString("en-IN")}
                </div>
              </div>
            </div>

            <div className="mt-6 pt-4 border-t border-white/[0.07]">
              <Link
                href="/pot"
                onClick={onClose}
                className="w-full flex items-center justify-center gap-2 py-3 px-4 rounded-full bg-white hover:bg-neutral-200 text-neutral-950 font-black text-[11px] tracking-[0.16em] uppercase transition-colors"
              >
                <span>Open Full Treasury Dossier</span>
                <span>→</span>
              </Link>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
