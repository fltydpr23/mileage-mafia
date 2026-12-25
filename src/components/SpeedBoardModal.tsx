"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { motionTokens, springs } from "@/lib/motion-tokens";
import { lockBodyScroll } from "@/lib/scrollLock";
import type { ClubSpeedRecords, SpeedRecordEntry } from "@/lib/seasonData";
import { getRunnerAura } from "@/components/season2026/runnerAura";

export type SpeedDistanceTab = "5k" | "10k";

interface SpeedBoardModalProps {
  open: boolean;
  initialTab: SpeedDistanceTab;
  onClose: () => void;
  speedRecords?: ClubSpeedRecords;
}

function podiumMetalHex(pos: number): string | null {
  if (pos === 1) return "#f5d77a";
  if (pos === 2) return "#e2e8f0";
  if (pos === 3) return "#eab07e";
  return null;
}

function formatGapSeconds(deltaSec: number): string {
  if (deltaSec <= 0) return "Club Record";
  const mins = Math.floor(deltaSec / 60);
  const secs = Math.round(deltaSec % 60);
  if (mins === 0) return `+0:${String(secs).padStart(2, "0")}`;
  return `+${mins}:${String(secs).padStart(2, "0")}`;
}

export default function SpeedBoardModal({
  open,
  initialTab,
  onClose,
  speedRecords,
}: SpeedBoardModalProps) {
  const reduceMotion = useReducedMotion();
  const [tab, setTab] = useState<SpeedDistanceTab>(initialTab);
  const closeBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (open) {
      setTab(initialTab);
    }
  }, [open, initialTab]);

  useEffect(() => {
    if (!open) return;
    const unlock = lockBodyScroll();
    closeBtnRef.current?.focus();

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      unlock();
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  const list5k = speedRecords?.fastest5k ?? [];
  const list10k = speedRecords?.fastest10k ?? [];
  const activeList: SpeedRecordEntry[] = tab === "5k" ? list5k : list10k;
  const leaderSec = activeList[0]?.seconds ?? 0;

  return (
    <AnimatePresence>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mileage Mafia All-Club Speed Records"
          className="fixed inset-0 z-[9990] flex items-end justify-center p-0 sm:items-center sm:p-6"
        >
          {/* Scrim */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: reduceMotion ? 0 : 0.18, ease: "easeOut" }}
            onClick={onClose}
            className="absolute inset-0 bg-black/78 backdrop-blur-md"
          />

          {/* Modal Surface: Concentric rounded-[24px] outer -> p-5/6 -> rounded-2xl inner */}
          <motion.div
            initial={
              reduceMotion ? { opacity: 0 } : { opacity: 0, y: 14, scale: 0.985 }
            }
            animate={
              reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }
            }
            exit={
              reduceMotion ? { opacity: 0 } : { opacity: 0, y: 8, scale: 0.99 }
            }
            transition={{
              duration: reduceMotion ? 0 : motionTokens.duration.normal,
              ease: motionTokens.easing.smooth,
            }}
            className="relative z-10 flex max-h-[86dvh] w-full max-w-[540px] flex-col overflow-hidden rounded-t-[24px] bg-[#0a0d14]/96 text-[#f7f8f8] shadow-[0_0_0_1px_rgba(165,243,252,0.18),inset_0_1px_0_rgba(255,255,255,0.14),0_32px_80px_-16px_rgba(0,0,0,0.92)] backdrop-blur-2xl sm:rounded-[24px]"
          >
            {/* Top Ice-Cyan Specular Rim */}
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-10 top-0 h-px bg-gradient-to-r from-transparent via-[#a5f3fc]/70 to-transparent"
            />

            {/* Header */}
            <div className="flex shrink-0 items-start justify-between gap-4 border-b border-white/[0.08] px-5 pb-4 pt-5 sm:px-6">
              <div>
                <div className="flex items-center gap-2 font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[#a5f3fc]">
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 rounded-full bg-[#22d3ee] shadow-[0_0_8px_rgba(34,211,238,0.85)]"
                  />
                  <span>All-Club Speed Benchmark</span>
                </div>
                <h2 className="mm-wrapped-serif mt-1 text-3xl leading-none text-white sm:text-4xl">
                  Fastest <span className="italic text-[#a5f3fc]">{tab.toUpperCase()}.</span>
                </h2>
              </div>

              <button
                ref={closeBtnRef}
                type="button"
                onClick={onClose}
                aria-label="Close speed records"
                className="mm-machined-btn inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-xl border border-white/[0.1] text-white/65 transition-[background-color,border-color,color,transform] duration-150 hover:border-white/20 hover:text-white active:scale-[0.96]"
              >
                <svg
                  width="14"
                  height="14"
                  viewBox="0 0 14 14"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M3 3L11 11M11 3L3 11"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                  />
                </svg>
              </button>
            </div>

            {/* Distance Switcher (Concentric: rounded-2xl p-1 -> rounded-xl) */}
            <div className="shrink-0 px-5 pt-4 sm:px-6">
              <div
                role="tablist"
                aria-label="Select race distance"
                className="mm-obsidian-rail grid grid-cols-2 rounded-2xl border border-white/[0.08] p-1"
              >
                {(
                  [
                    { id: "5k", label: "5K Benchmarks", count: list5k.length },
                    { id: "10k", label: "10K Benchmarks", count: list10k.length },
                  ] as const
                ).map((item) => {
                  const active = tab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setTab(item.id)}
                      className={`relative flex h-9 cursor-pointer items-center justify-center gap-2 rounded-xl px-3 text-xs font-semibold transition-[color,transform] duration-150 active:scale-[0.96] ${
                        active ? "text-white" : "text-white/50 hover:text-white/80"
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="mm-speed-modal-tab"
                          transition={reduceMotion ? { duration: 0 } : springs.pill}
                          className="mm-machined-pill pointer-events-none absolute inset-0 rounded-xl"
                        />
                      )}
                      <span className="relative z-10">{item.label}</span>
                      <span className="relative z-10 rounded-md bg-white/[0.07] px-1.5 py-0.5 font-mono text-[10px] tabular-nums text-white/75">
                        {item.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Standings List */}
            <div className="min-h-0 flex-1 overflow-y-auto px-5 pb-5 pt-3.5 sm:px-6 sm:pb-6">
              {activeList.length === 0 ? (
                <div className="rounded-2xl border border-white/[0.08] bg-black/30 px-4 py-10 text-center text-xs text-white/50">
                  No verified {tab.toUpperCase()} personal bests logged yet.
                </div>
              ) : (
                <ul className="divide-y divide-white/[0.07] overflow-hidden rounded-2xl border border-white/[0.09] bg-black/35">
                  {activeList.map((entry, idx) => {
                    const pos = idx + 1;
                    const metalHex = podiumMetalHex(pos);
                    const aura = getRunnerAura(entry.name);
                    const deltaSec = entry.seconds - leaderSec;
                    const divColor =
                      entry.division === "LEAGUE_1"
                        ? "#f5d77a"
                        : entry.division === "SUB_LEAGUE"
                        ? "#2dd4bf"
                        : null;

                    return (
                      <li key={entry.id} className="relative">
                        <span
                          aria-hidden="true"
                          style={{ backgroundColor: metalHex ?? aura.accentHex }}
                          className="pointer-events-none absolute inset-y-1.5 left-0 w-[3px] rounded-r-full opacity-80"
                        />
                        <Link
                          href={`/runners/${encodeURIComponent(entry.name)}`}
                          onClick={onClose}
                          className="group flex min-h-[54px] items-center justify-between gap-3 py-2.5 pl-4 pr-4 transition-colors duration-150 hover:bg-white/[0.045]"
                        >
                          <div className="flex min-w-0 items-center gap-3.5">
                            <span
                              style={{
                                color:
                                  metalHex ?? "rgba(255, 255, 255, 0.52)",
                              }}
                              className="mm-wrapped-serif w-5 shrink-0 text-center text-2xl italic leading-none tabular-nums"
                            >
                              {pos}
                            </span>

                            <div className="min-w-0">
                              <div className="flex items-center gap-2">
                                <span className="truncate text-sm font-semibold tracking-tight text-white transition-transform duration-150 group-hover:translate-x-[2px]">
                                  {entry.name}
                                </span>
                                {divColor && (
                                  <span
                                    title={
                                      entry.division === "LEAGUE_1"
                                        ? "Premier League"
                                        : "Challengers League"
                                    }
                                    className="inline-flex items-center gap-1 rounded-full border border-white/[0.08] bg-white/[0.04] px-1.5 py-0.5 font-mono text-[9px] uppercase tracking-[0.08em] text-white/60"
                                  >
                                    <span
                                      aria-hidden="true"
                                      className="h-1.5 w-1.5 rounded-full"
                                      style={{ backgroundColor: divColor }}
                                    />
                                    {entry.division === "LEAGUE_1" ? "Prem" : "Chal"}
                                  </span>
                                )}
                              </div>
                              <div className="mt-0.5 font-mono text-[10.5px] tabular-nums text-white/45">
                                {entry.paceFormatted} · {formatGapSeconds(deltaSec)}
                              </div>
                            </div>
                          </div>

                          <div className="flex shrink-0 items-center gap-2.5">
                            <span
                              style={
                                pos === 1
                                  ? { color: "#a5f3fc" }
                                  : metalHex
                                  ? { color: metalHex }
                                  : undefined
                              }
                              className="text-base font-bold tracking-tight tabular-nums text-white sm:text-lg"
                            >
                              {entry.timeFormatted}
                            </span>
                            <span
                              aria-hidden="true"
                              className="text-xs text-white/30 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-white/70"
                            >
                              →
                            </span>
                          </div>
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}

              <p className="mt-3 text-center font-mono text-[10px] tracking-[0.04em] text-white/40">
                Across all Premier & Challengers runners · Tap any runner to open dossier
              </p>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
