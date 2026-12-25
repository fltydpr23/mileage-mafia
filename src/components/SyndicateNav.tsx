"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import type { LeagueTier } from "@/lib/league2027";
import type { DataSource } from "@/lib/dataSource";
import { AUDIT_DATES } from "@/lib/registration";
import { lockBodyScroll } from "@/lib/scrollLock";
import DataSourceToggle from "@/components/DataSourceToggle";

interface SyndicateNavProps {
  activeDivision?: LeagueTier;
  onDivisionSelect?: (tier: LeagueTier) => void;
  onOpenHowItWorks?: () => void;
  initialDataSource?: DataSource;
  compact?: boolean;
}

type NavEntry = {
  label: string;
  desc: string;
  href?: string;
  action?: "how_it_works";
};

const MENU_GROUPS: Array<{ heading: string; items: NavEntry[] }> = [
  {
    heading: "The Season",
    items: [
      {
        label: "Starting Grid",
        desc: "Registered 2027 runners & opening tiers",
        href: "/waiting-room",
      },
      {
        label: "Challenges",
        desc: "Streaks, milestones & split cash bounties",
        href: "/challenges",
      },
      {
        label: "Pot & Fines",
        desc: "Base pot, ₹250 fines & dynamic podium pool",
        href: "/pot",
      },
    ],
  },
  {
    heading: "Race Day",
    items: [
      {
        label: "Races",
        desc: "Upcoming club race calendar & target events",
        href: "/races",
      },
      {
        label: "Head-to-Head",
        desc: "Compare runners side by side",
        href: "/compare",
      },
    ],
  },
  {
    heading: "Learn",
    items: [
      {
        label: "How It Works",
        desc: "Interactive walkthrough of splits & +10 bonuses",
        action: "how_it_works",
      },
      {
        label: "Rulebook",
        desc: "Ground rules, pace cutoffs & Deadline Days",
        href: "/rules",
      },
    ],
  },
];

export default function SyndicateNav({
  activeDivision = "LEAGUE_1",
  onOpenHowItWorks,
  initialDataSource,
  compact = false,
}: SyndicateNavProps) {
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (!open) return;
    const unlock = lockBodyScroll();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      unlock();
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const accentHex = activeDivision === "LEAGUE_1" ? "#d4af37" : "#2dd4bf";

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Open navigation menu"
        aria-expanded={open}
        className={`mm-machined-btn inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-white/[0.1] text-xs font-medium text-[#f7f8f8] transition-[background-color,border-color,color,transform] duration-150 hover:border-white/20 hover:text-white active:scale-[0.96] ${
          compact
            ? "min-h-[36px] min-w-[36px] px-3 py-1.5"
            : "min-h-[42px] min-w-[42px] px-3.5 py-2 sm:min-h-[40px]"
        }`}
      >
        <svg
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
          className="text-[#f7f8f8]"
        >
          <path
            d="M2.5 5.25H13.5M2.5 10.75H13.5"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
        <span className={compact ? "hidden sm:inline" : ""}>Menu</span>
      </button>

      {mounted &&
        createPortal(
          <AnimatePresence initial={false}>
            {open && (
              <div
                className="fixed inset-0 z-[9999] flex items-end justify-end sm:items-stretch"
                role="dialog"
                aria-modal="true"
                aria-label="Mileage Mafia navigation"
              >
                {/* Backdrop */}
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: reduceMotion ? 0 : 0.18, ease: "easeOut" }}
                  onClick={() => setOpen(false)}
                  className="absolute inset-0 bg-black/75 backdrop-blur-sm"
                />

                {/* Panel: Bottom Sheet on Mobile (< sm), Right Drawer on Desktop (>= sm) */}
                <motion.div
                  initial={reduceMotion ? { opacity: 0 } : { y: "18%", opacity: 0 }}
                  animate={reduceMotion ? { opacity: 1 } : { y: 0, opacity: 1 }}
                  exit={reduceMotion ? { opacity: 0 } : { y: "12%", opacity: 0 }}
                  transition={{ duration: reduceMotion ? 0 : 0.22, ease: [0.2, 0, 0, 1] }}
                  className="relative z-10 flex max-h-[88dvh] w-full flex-col overflow-hidden rounded-t-3xl border-t border-white/[0.1] bg-[#0c0d10]/98 text-[#f7f8f8] shadow-2xl backdrop-blur-2xl sm:h-full sm:max-h-none sm:w-[372px] sm:rounded-none sm:border-l sm:border-t-0"
                >
                  {/* Mobile Drag Handle Visual */}
                  <div className="flex justify-center pt-2.5 sm:hidden" aria-hidden="true">
                    <span className="h-1 w-9 rounded-full bg-white/15" />
                  </div>

                  {/* Drawer Header */}
                  <div className="flex shrink-0 items-center justify-between border-b border-white/[0.07] px-5 py-4 sm:px-6">
                    <div className="flex items-center gap-2.5">
                      <span
                        aria-hidden="true"
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: accentHex }}
                      />
                      <span className="text-sm font-semibold tracking-tight text-white">
                        Mileage Mafia
                      </span>
                      <span className="text-xs text-[#9aa1ad]">· Season 03</span>
                    </div>

                    <button
                      type="button"
                      onClick={() => setOpen(false)}
                      aria-label="Close menu"
                      className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border border-white/[0.08] bg-white/[0.04] text-sm text-[#d0d6e0] transition-[background-color,transform] duration-150 hover:bg-white/[0.1] hover:text-white active:scale-[0.96]"
                    >
                      ✕
                    </button>
                  </div>

                  {/* Grouped Links */}
                  <div className="flex-1 space-y-5 overflow-y-auto overscroll-contain px-5 py-5 sm:px-6">
                    {MENU_GROUPS.map((group) => (
                      <div key={group.heading}>
                        <div className="mb-2 px-1 text-[11px] font-medium uppercase tracking-[0.12em] text-[#9aa1ad]">
                          {group.heading}
                        </div>
                        <div className="overflow-hidden rounded-2xl border border-white/[0.07] bg-white/[0.02] divide-y divide-white/[0.06]">
                          {group.items.map((item) => {
                            if (item.action === "how_it_works") {
                              return (
                                <button
                                  key={item.label}
                                  type="button"
                                  onClick={() => {
                                    setOpen(false);
                                    if (onOpenHowItWorks) {
                                      onOpenHowItWorks();
                                    }
                                  }}
                                  className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left transition-colors duration-150 hover:bg-white/[0.04] active:bg-white/[0.06]"
                                >
                                  <div className="min-w-0">
                                    <div className="text-sm font-medium text-white">
                                      {item.label}
                                    </div>
                                    <div className="mt-0.5 truncate text-xs text-[#8a8f98]">
                                      {item.desc}
                                    </div>
                                  </div>
                                  <span aria-hidden="true" className="text-xs text-[#9aa1ad]">
                                    →
                                  </span>
                                </button>
                              );
                            }

                            return (
                              <Link
                                key={item.label}
                                href={item.href ?? "/leaderboard"}
                                onClick={() => setOpen(false)}
                                className="flex items-center justify-between gap-3 px-4 py-3 transition-colors duration-150 hover:bg-white/[0.04] active:bg-white/[0.06]"
                              >
                                <div className="min-w-0">
                                  <div className="text-sm font-medium text-white">{item.label}</div>
                                  <div className="mt-0.5 truncate text-xs text-[#8a8f98]">
                                    {item.desc}
                                  </div>
                                </div>
                                <span aria-hidden="true" className="text-xs text-[#9aa1ad]">
                                  →
                                </span>
                              </Link>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Drawer Footer: 2027 Registration CTA + Data Feed + Deadline Days */}
                  <div className="shrink-0 space-y-3.5 border-t border-white/[0.07] bg-[#0a0b0d] px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-4 sm:px-6 sm:pb-5">
                    <Link
                      href="/registrations-2027"
                      onClick={() => setOpen(false)}
                      className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-semibold text-neutral-950 transition-[background-color,transform] duration-150 hover:bg-neutral-200 active:scale-[0.98]"
                    >
                      <span>Registrations 2027</span>
                      <span aria-hidden="true">→</span>
                    </Link>

                    <div className="flex items-center justify-between gap-3 pt-1">
                      <span className="text-xs text-[#8a8f98]">Data feed</span>
                      <DataSourceToggle initialSource={initialDataSource} compact />
                    </div>

                    <p className="text-[11px] leading-relaxed text-[#9aa1ad]">
                      Deadline Days:{" "}
                      {AUDIT_DATES.map((d, i) => (
                        <React.Fragment key={d}>
                          <span className="text-amber-200/85 underline decoration-amber-400/60 underline-offset-2">
                            {d}
                          </span>
                          {i < AUDIT_DATES.length - 1 ? " · " : ""}
                        </React.Fragment>
                      ))}
                    </p>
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
