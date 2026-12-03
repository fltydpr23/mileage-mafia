"use client";

import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import type { LeagueTier } from "@/lib/league2027";
import { RELEGATION_FINE, ZERO_WEEK_FINE } from "@/lib/registration";

interface SyndicateNavProps {
  activeDivision?: LeagueTier;
  onDivisionSelect?: (tier: LeagueTier) => void;
}

export default function SyndicateNav({
  activeDivision,
  onDivisionSelect,
}: SyndicateNavProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const navItems: Array<{
    label: string;
    href: string;
    division?: LeagueTier;
  }> = [
    { label: "Premier League", href: "/leaderboard", division: "LEAGUE_1" },
    { label: "Challengers", href: "/leaderboard", division: "SUB_LEAGUE" },
    { label: "2027 Registration", href: "/onboarding-2027" },
    { label: "Starting Grid", href: "/waiting-room" },
    { label: "Challenges & Streaks", href: "/challenges" },
    { label: "Format & Rules", href: "/rules" },
    { label: "Pot & Fines", href: "/pot" },
    { label: "Upcoming Races", href: "/races" },
  ];

  const handleItemClick = (item: (typeof navItems)[0]) => {
    if (item.division && onDivisionSelect) {
      onDivisionSelect(item.division);
    }
    setMenuOpen(false);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setMenuOpen(!menuOpen)}
        className="z-[110] inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-black/40 border border-white/10 hover:border-white/25 text-[10px] font-black uppercase tracking-[0.18em] text-neutral-200 active:scale-95 transition-all shrink-0 cursor-pointer"
        aria-label="Toggle Syndicate Navigation Menu"
      >
        <span>Menu</span>
        <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
      </button>

      {mounted &&
        createPortal(
          <AnimatePresence>
            {menuOpen && (
              <div className="fixed inset-0 z-[99999] pointer-events-auto">
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  onClick={() => setMenuOpen(false)}
                  className="absolute inset-0 bg-black/80 backdrop-blur-xl"
                />
                <motion.div
                  initial={{ x: "100%" }}
                  animate={{ x: 0 }}
                  exit={{ x: "100%" }}
                  transition={{ type: "spring", stiffness: 320, damping: 32 }}
                  className="absolute top-0 right-0 bottom-0 w-[290px] max-w-[85vw] bg-[#0a0a0a] border-l border-white/10 flex flex-col p-6 shadow-2xl overflow-y-auto text-white"
                >
                  <div className="flex items-start justify-between pb-5 border-b border-white/[0.07]">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse" />
                        <span className="text-[9px] font-black uppercase tracking-[0.22em] text-cyan-400">
                          Syndicate Menu
                        </span>
                      </div>
                      <div className="text-xl font-black uppercase tracking-tight text-white mt-1">
                        Mileage Mafia
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setMenuOpen(false)}
                      className="w-8 h-8 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-neutral-400 hover:text-white text-xs font-bold"
                    >
                      ✕
                    </button>
                  </div>

                  <div className="flex flex-col gap-2 py-5">
                    {navItems.map((item) => {
                      const active =
                        item.division != null && activeDivision === item.division;
                      return (
                        <Link
                          key={item.label}
                          href={item.href}
                          onClick={() => handleItemClick(item)}
                          className={`flex items-center justify-between px-4 py-3 rounded-xl border text-xs font-black uppercase tracking-[0.14em] transition-all ${
                            active
                              ? "bg-white text-neutral-950 border-white"
                              : "bg-black/40 border-white/[0.07] text-neutral-300 hover:text-white hover:border-white/20"
                          }`}
                        >
                          <span>{item.label}</span>
                          <span className="text-[10px] opacity-60">→</span>
                        </Link>
                      );
                    })}
                  </div>

                  <div className="mt-auto pt-5 border-t border-white/[0.07] space-y-1.5">
                    <div className="text-[9px] font-black text-cyan-400 uppercase tracking-[0.22em]">
                      Season 2027 · Deadline Days
                    </div>
                    <div className="text-[11px] text-neutral-400 leading-relaxed">
                      <span className="font-bold text-cyan-200 underline decoration-cyan-400/75 underline-offset-2">April 30</span> ·{" "}
                      <span className="font-bold text-cyan-200 underline decoration-cyan-400/75 underline-offset-2">August 31</span> ·{" "}
                      <span className="font-bold text-cyan-200 underline decoration-cyan-400/75 underline-offset-2">December 31</span> — ₹{ZERO_WEEK_FINE} B2B zero-week &amp; ₹{RELEGATION_FINE} relegation fines.
                    </div>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </>
  );
}
