"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { motionTokens } from "@/lib/motion-tokens";
import type { Runner2026Record } from "@/lib/snapshot2026";
import { KineticWords } from "../KineticWords";
import WeeklyBars from "../WeeklyBars";
import { getRunnerAura } from "../runnerAura";

type SortMode = "official" | "volume" | "peak" | "streak";

function formatKm(km: number): string {
  const rounded = Number(km.toFixed(1));
  return Number.isInteger(rounded)
    ? Math.round(rounded).toLocaleString("en-IN")
    : rounded.toLocaleString("en-IN", {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    });
}

function podiumMetalHex(pos: number): string | null {
  if (pos === 1) return "#f5d77a";
  if (pos === 2) return "#e2e8f0";
  if (pos === 3) return "#eab07e";
  return null;
}

function StandingsRow({
  runner,
  displayPos,
  sortMode,
  effectiveWeek,
  maxRatio,
  isExpanded,
  showInlineSpark,
  onToggle,
}: {
  runner: Runner2026Record;
  displayPos: number;
  sortMode: SortMode;
  effectiveWeek: number;
  maxRatio: number;
  isExpanded: boolean;
  showInlineSpark: boolean;
  onToggle: () => void;
}) {
  const reduceMotion = useReducedMotion();
  const aura = getRunnerAura(runner.id);
  const metalHex = podiumMetalHex(displayPos);
  const isPremier = runner.qualifiesPremier2027;

  return (
    <li className="relative">
      {/* Left 3px Vertical House-Color Light Spine */}
      <span
        aria-hidden="true"
        style={{
          backgroundColor: metalHex ?? aura.accentHex,
          boxShadow: isExpanded ? `0 0 12px ${aura.accentHex}` : "none",
          opacity: isExpanded ? 1 : 0.75,
        }}
        className="pointer-events-none absolute inset-y-1.5 left-0 z-20 w-[3px] rounded-r-full transition-opacity duration-150"
      />

      <div
        style={
          isExpanded
            ? {
              background: `linear-gradient(90deg, ${aura.glassTintCss} 0%, rgba(255,255,255,0.04) 70%)`,
            }
            : undefined
        }
        className="relative overflow-hidden transition-colors duration-150 hover:bg-white/[0.04]"
      >
        {/* Subtle proportional progress wash */}
        <div
          aria-hidden="true"
          style={{
            transform: `scaleX(${Math.max(0.04, Math.min(1, maxRatio))})`,
            transformOrigin: "left center",
            background:
              "linear-gradient(90deg, rgba(255,255,255,0.07) 0%, rgba(255,255,255,0.01) 100%)",
          }}
          className="pointer-events-none absolute inset-y-0 left-0 w-full"
        />

        <button
          type="button"
          aria-expanded={isExpanded}
          onClick={onToggle}
          className="relative z-10 grid min-h-[56px] w-full cursor-pointer grid-cols-[26px_minmax(0,1fr)_auto_68px] items-center gap-x-4 gap-y-2 py-2.5 pl-3.5 pr-4 text-left sm:grid-cols-[32px_minmax(0,1fr)_auto_86px_76px] sm:gap-3.5 sm:pl-4 sm:pr-5"
        >
          {/* Editorial Serif Position */}
          <span
            style={{
              color:
                metalHex ??
                (isExpanded
                  ? aura.accentHex
                  : isPremier
                    ? "rgba(255,255,255,0.92)"
                    : "rgba(255,255,255,0.5)"),
            }}
            className="mm-wrapped-serif italic text-2xl leading-none tabular-nums"
          >
            {displayPos}
          </span>

          {/* Runner Name + Context Sub-line (no truncation so active wks/streak always show) */}
          <div className="min-w-0">
            <div className="text-[14px] font-semibold leading-tight tracking-tight text-white sm:text-[15px]">
              {runner.name}
            </div>
            <div className="mt-0.5 text-[10.5px] leading-snug text-white/55 tabular-nums sm:text-[11px]">
              {sortMode === "peak"
                ? `Wk ${String(runner.bestWeekNum).padStart(2, "0")} · #${runner.rank} overall`
                : sortMode === "streak"
                  ? `${runner.activeWeeksCount}/${effectiveWeek} active wks · #${runner.rank}`
                  : sortMode === "volume"
                    ? `${runner.avgActiveWeekKm} km/wk · #${runner.rank}`
                    : `${runner.activeWeeksCount}/${effectiveWeek} wks · ${runner.longestActiveStreak}w streak`}
            </div>
            {/* Mobile Last 5 Weeks Form Guide */}
            <div
              aria-label="Last 5 weeks form guide"
              className="mt-1.5 flex items-center gap-1 sm:hidden"
            >
              {(() => {
                const end = Math.max(1, Math.min(52, effectiveWeek));
                const start = Math.max(0, end - 5);
                const baseWeeklyTarget =
                  runner.annualTarget > 0
                    ? runner.annualTarget / 52
                    : runner.weeklyTarget;
                return runner.weeklyKms.slice(start, end).map((km, i) => {
                  const weekNum = start + i + 1;
                  const hit = baseWeeklyTarget > 0 && km >= baseWeeklyTarget;
                  const ran = km > 0.01;
                  return (
                    <span
                      key={weekNum}
                      title={`W${String(weekNum).padStart(2, "0")}: ${km.toFixed(1)} km (target ${baseWeeklyTarget.toFixed(1)} km)`}
                      className={`flex h-5 w-5 items-center justify-center rounded-full border text-[8.5px] font-semibold leading-none tabular-nums ${
                        hit
                          ? "border-emerald-400/50 bg-emerald-500/25 text-emerald-200"
                          : ran
                            ? "border-white/20 bg-white/10 text-white/75"
                            : "border-white/10 bg-white/[0.04] text-white/30"
                      }`}
                    >
                      {Math.round(km)}
                    </span>
                  );
                });
              })()}
            </div>
          </div>

          {/* Desktop Last 5 Weeks Form Guide (circular badges with km inside) */}
          <div
            aria-label="Last 5 weeks form guide"
            className="hidden items-center justify-center gap-1 sm:flex"
          >
            {(() => {
              const end = Math.max(1, Math.min(52, effectiveWeek));
              const start = Math.max(0, end - 5);
              const baseWeeklyTarget =
                runner.annualTarget > 0
                  ? runner.annualTarget / 52
                  : runner.weeklyTarget;
              return runner.weeklyKms.slice(start, end).map((km, i) => {
                const weekNum = start + i + 1;
                const hit = baseWeeklyTarget > 0 && km >= baseWeeklyTarget;
                const ran = km > 0.01;
                return (
                  <span
                    key={weekNum}
                    title={`W${String(weekNum).padStart(2, "0")}: ${km.toFixed(1)} km (target ${baseWeeklyTarget.toFixed(1)} km)`}
                    className={`flex h-6 w-6 items-center justify-center rounded-full border text-[9px] font-semibold leading-none tabular-nums ${
                      hit
                        ? "border-emerald-400/50 bg-emerald-500/25 text-emerald-200"
                        : ran
                          ? "border-white/20 bg-white/10 text-white/75"
                          : "border-white/10 bg-white/[0.04] text-white/30"
                    }`}
                  >
                    {Math.round(km)}
                  </span>
                );
              });
            })()}
          </div>

          {/* Supporting Metric */}
          <div className="text-right tabular-nums">
            {sortMode === "official" && (
              <>
                <div className="text-xs font-semibold text-white/90">
                  {formatKm(runner.yearlyKm)}{" "}
                  <span className="font-normal text-white/50">km</span>
                </div>
                <div className="text-[10px] text-white/40">
                  of {runner.annualTarget.toLocaleString("en-IN")}
                </div>
              </>
            )}
            {sortMode === "volume" && (
              <>
                <div className="text-xs font-semibold text-white/85">
                  {runner.completion.toFixed(1)}%
                </div>
                <div className="text-[10px] text-white/40">
                  of {runner.annualTarget.toLocaleString("en-IN")}
                </div>
              </>
            )}
            {sortMode === "peak" && (
              <>
                <div className="text-xs font-semibold text-white/85">
                  Wk {String(runner.bestWeekNum).padStart(2, "0")}
                </div>
                <div className="text-[10px] text-white/40">
                  {runner.weeklyTarget > 0
                    ? `${(runner.bestWeekKm / runner.weeklyTarget).toFixed(1)}× goal`
                    : "7d best"}
                </div>
              </>
            )}
            {sortMode === "streak" && (
              <>
                <div className="text-xs font-semibold text-white/85">
                  {runner.activeWeeksCount}/{effectiveWeek}
                </div>
                <div className="text-[10px] text-white/40">active wks</div>
              </>
            )}
          </div>

          {/* Highlighted Active Metric */}
          <div className="text-right tabular-nums">
            {sortMode === "official" && (
              <span
                style={
                  metalHex
                    ? { color: metalHex }
                    : isExpanded
                      ? { color: aura.accentHex }
                      : undefined
                }
                className={`text-sm font-bold sm:text-base ${runner.completion >= 100 ? "text-emerald-300" : "text-white"
                  }`}
              >
                {runner.completion.toFixed(1)}%
              </span>
            )}
            {sortMode === "volume" && (
              <span
                style={{ color: metalHex ?? aura.accentHex }}
                className="text-sm font-bold sm:text-base"
              >
                {formatKm(runner.yearlyKm)}{" "}
                <span className="text-[11px] font-normal opacity-75">km</span>
              </span>
            )}
            {sortMode === "peak" && (
              <span
                style={{ color: metalHex ?? aura.accentHex }}
                className="text-sm font-bold sm:text-base"
              >
                {runner.bestWeekKm.toFixed(1)}{" "}
                <span className="text-[11px] font-normal opacity-75">km</span>
              </span>
            )}
            {sortMode === "streak" && (
              <span
                style={{ color: metalHex ?? aura.accentHex }}
                className="text-sm font-bold sm:text-base"
              >
                {runner.longestActiveStreak}
                <span className="ml-0.5 text-[11px] font-normal opacity-75">
                  w
                </span>
              </span>
            )}
          </div>
        </button>

        {/* Expandable 52-Week Activity Chamber */}
        <AnimatePresence initial={false}>
          {isExpanded && (
            <motion.div
              initial={reduceMotion ? { opacity: 1 } : { opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{
                duration: motionTokens.duration.fast,
                ease: motionTokens.easing.smooth,
              }}
              className="relative z-10 space-y-2.5 border-t border-white/10 bg-black/25 pl-4 pr-3.5 pb-3.5 pt-3 sm:pl-5 sm:pr-5"
            >
              <div className="rounded-[14px] border border-white/10 bg-black/30 p-3">
                <div className="mb-1.5 flex items-center justify-between text-[11px] font-medium text-white/60">
                  <span>52-Week Activity</span>
                  <span
                    className={`tabular-nums ${sortMode === "peak"
                      ? "rounded-full border border-[#f5d77a]/40 bg-[#f5d77a]/15 px-2 py-0.5 font-semibold text-[#f5d77a]"
                      : "text-white/90"
                      }`}
                  >
                    Peak W{String(runner.bestWeekNum).padStart(2, "0")} ·{" "}
                    {runner.bestWeekKm.toFixed(1)} km
                  </span>
                </div>

                <WeeklyBars
                  weeklyKms={runner.weeklyKms}
                  weeks={effectiveWeek}
                  weeklyTarget={runner.weeklyTarget}
                  accentHex={aura.accentHex}
                  height={46}
                  highlightTarget
                  highlightWeek={
                    sortMode === "peak" ? runner.bestWeekNum : undefined
                  }
                />
              </div>

              <div className="grid grid-cols-2 gap-2 text-center tabular-nums sm:grid-cols-4">
                <div className="rounded-[12px] bg-black/30 px-2 py-2">
                  <div className="text-[10px] text-white/50">Weekly Avg</div>
                  <div className="mt-0.5 text-xs font-semibold text-white">
                    {runner.avgActiveWeekKm} km
                  </div>
                </div>
                <div className="rounded-[12px] bg-black/30 px-2 py-2">
                  <div className="text-[10px] text-white/50">High / Low Wk</div>
                  <div className="mt-0.5 text-xs font-semibold text-white">
                    {runner.bestWeekKm.toFixed(1)} /{" "}
                    {Math.min(
                      ...(runner.weeklyKms.slice(0, Math.max(1, effectiveWeek)).length
                        ? runner.weeklyKms.slice(0, Math.max(1, effectiveWeek))
                        : [0])
                    ).toFixed(1)}{" "}
                    km
                  </div>
                </div>
                <div className="rounded-[12px] bg-black/30 px-2 py-2">
                  <div className="text-[10px] text-white/50">H1 / H2</div>
                  <div className="mt-0.5 text-xs font-semibold text-white">
                    {Math.round(runner.firstHalfKm)} /{" "}
                    {Math.round(runner.secondHalfKm)} km
                  </div>
                </div>
                <div className="rounded-[12px] bg-black/30 px-2 py-2">
                  <div className="text-[10px] text-white/50">2027 Division</div>
                  <div
                    style={{ color: aura.accentHex }}
                    className="mt-0.5 text-xs font-semibold"
                  >
                    {isPremier ? `Premier #${runner.rank}` : "Challengers"}
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </li>
  );
}

/**
 * Standings Option 2 — Split Two-Tier Paddock / Broadcast Standing Tower,
 * rendered in the native translucent Liquid Glass & Instrument Serif aesthetic of /2026 Wrapped:
 * - Upper Elevated Slab (#1–#6): Premier League qualifiers (or Top 6 of active metric) with
 *   Gold/Silver/Bronze accents, house-color left spines, and inline 52-week sparklines
 * - Clean Editorial Cutline Gap
 * - Lower Compact Slab (#7–#12): Challengers pack
 */
export default function Beat6Standings({
  runners,
  effectiveWeek,
  registrationOpen,
  onRunnerFocus,
  onRestart,
}: {
  runners: Runner2026Record[];
  effectiveWeek: number;
  registrationOpen: boolean;
  onRunnerFocus: (runnerId: string | null) => void;
  onRestart: () => void;
}) {
  const [sortMode, setSortMode] = useState<SortMode>("official");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [showWhyTop6, setShowWhyTop6] = useState(false);

  useEffect(() => {
    onRunnerFocus(expandedId);
  }, [expandedId, onRunnerFocus]);

  const sorted = useMemo(() => {
    const copy = [...runners];
    if (sortMode === "volume") copy.sort((a, b) => b.yearlyKm - a.yearlyKm);
    else if (sortMode === "peak")
      copy.sort((a, b) => b.bestWeekKm - a.bestWeekKm);
    else if (sortMode === "streak")
      copy.sort(
        (a, b) =>
          b.longestActiveStreak - a.longestActiveStreak ||
          b.activeWeeksCount - a.activeWeeksCount
      );
    else copy.sort((a, b) => a.rank - b.rank);
    return copy;
  }, [runners, sortMode]);

  const maxima = useMemo(() => {
    return {
      pct: Math.max(100, ...runners.map((r) => r.completion)),
      km: Math.max(1, ...runners.map((r) => r.yearlyKm)),
      peak: Math.max(1, ...runners.map((r) => r.bestWeekKm)),
      streak: Math.max(1, ...runners.map((r) => r.longestActiveStreak)),
    };
  }, [runners]);

  const ratioFor = (r: Runner2026Record) =>
    sortMode === "volume"
      ? r.yearlyKm / maxima.km
      : sortMode === "peak"
        ? r.bestWeekKm / maxima.peak
        : sortMode === "streak"
          ? r.longestActiveStreak / maxima.streak
          : Math.min(1, r.completion / maxima.pct);

  const upperTier = sorted.slice(0, 6);
  const lowerTier = sorted.slice(6);

  return (
    <div
      data-scrollable="true"
      className="flex h-full min-h-0 w-full cursor-default flex-col px-4 py-2.5 [@media(min-height:740px)]:py-3 sm:px-8 sm:py-5"
    >
      {/* Editorial Header + Minimal Underline Filter Bar (no pills, no dark opaque boxes) */}
      <div className="shrink-0 pb-2.5">
        <div className="flex items-baseline justify-between gap-2">
          <KineticWords
            as="h2"
            delay={0.04}
            stagger={0.08}
            className="mm-wrapped-serif text-4xl leading-none text-white sm:text-5xl"
            segments={[
              { text: "2026" },
              { text: "Standings.", italic: true },
            ]}
          />
          <span className="text-xs font-medium text-white/55 tabular-nums">
            {runners.length} Runners
          </span>
        </div>

        <div
          role="tablist"
          aria-label="Sort 2026 standings"
          className="mt-3 grid grid-cols-4 border-b border-white/15"
        >
          {(
            [
              { id: "official", label: "Target %" },
              { id: "volume", label: "Distance" },
              { id: "peak", label: "Peak Wk" },
              { id: "streak", label: "Streak" },
            ] as const
          ).map((opt) => {
            const active = sortMode === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSortMode(opt.id)}
                className={`relative cursor-pointer pb-2 text-center text-xs transition-colors duration-150 ${active
                  ? "font-semibold text-white"
                  : "font-medium text-white/50 hover:text-white/80"
                  }`}
              >
                {opt.label}
                {active && (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-3 bottom-0 h-[2px] rounded-full bg-white"
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Split Two-Tier Standing Tower */}
      <div
        data-scrollable="true"
        className="min-h-0 flex-1 space-y-3.5 overflow-y-auto overscroll-contain pr-0.5 pt-1 [-webkit-overflow-scrolling:touch] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {/* ── TIER 1 SLAB: PREMIER LEAGUE TOP 6 ── */}
        <section aria-label="Top 6 tier">
          <div className="mb-1.5 flex items-center justify-between gap-2 px-1 text-[10.5px] font-semibold tracking-[0.18em] text-[#f5d77a] uppercase">
            <div className="flex flex-wrap items-center gap-1.5">
              <span>
                {sortMode === "official"
                  ? "Premier League Seeds · Top 6"
                  : "Top 6"}
              </span>
              {sortMode !== "official" && (
                <span className="rounded-full border border-white/15 bg-white/[0.08] px-2.5 py-0.5 text-[9.5px] font-semibold tracking-[0.14em] text-white/90 uppercase">
                  {sortMode === "volume"
                    ? "By Distance"
                    : sortMode === "peak"
                      ? "By Peak Week"
                      : "By Streak"}
                </span>
              )}
              {sortMode === "official" && (
                <div
                  className="relative"
                  onMouseEnter={() => setShowWhyTop6(true)}
                  onMouseLeave={() => setShowWhyTop6(false)}
                >
                  <button
                    type="button"
                    onClick={() => setShowWhyTop6((v) => !v)}
                    aria-expanded={showWhyTop6}
                    className="cursor-pointer rounded-full border border-[#f5d77a]/35 bg-[#f5d77a]/10 px-2 py-0.5 text-[9.5px] font-medium tracking-normal text-[#f5d77a] normal-case transition-colors hover:bg-[#f5d77a]/20"
                  >
                    Why Top 6?
                  </button>
                  {showWhyTop6 && (
                    <div
                      role="tooltip"
                      className="absolute left-0 top-full z-30 mt-1.5 w-64 rounded-xl border border-[#f5d77a]/30 bg-zinc-950/95 px-3 py-2 text-[11px] font-normal leading-relaxed tracking-normal text-white/85 normal-case shadow-xl backdrop-blur-md"
                    >
                      Qualification for the 2027 Premier League was awarded to
                      runners who completed over 50% of their 2026 annual target
                      or logged more than 500 km in 2026.
                    </div>
                  )}
                </div>
              )}
            </div>
            <span className="shrink-0 text-white/45">Tap row for 52w graph</span>
          </div>

          <div
            style={{
              backgroundColor: "rgba(8, 12, 22, 0.86)",
              borderColor: "rgba(245, 215, 122, 0.22)",
              boxShadow: "0 24px 60px -20px rgba(0, 0, 0, 0.85), inset 0 1px 0 rgba(255, 255, 255, 0.08)",
            }}
            className="overflow-hidden rounded-[24px] border backdrop-blur-xl"
          >
            <ul className="divide-y divide-white/[0.08]">
              {/* ── PREMIER LEAGUE HEADER STREAK ── */}
              {sortMode === "official" && (
                <li aria-hidden="true" className="relative bg-black/25 px-4 py-2">
                  <div className="flex items-center gap-3">
                    <span className="h-px flex-1 bg-gradient-to-r from-transparent via-[#f5d77a]/55 to-[#f5d77a]/30" />
                    <span className="inline-flex items-center justify-center gap-2 rounded-full border border-[#f5d77a]/35 bg-black/55 px-3.5 py-0.5 text-[10px] font-semibold tracking-[0.18em] text-[#f5d77a] uppercase backdrop-blur-sm">
                      <span className="text-[#f5d77a]/55">·</span>
                      <span>Premier League</span>
                      <span className="text-[#f5d77a]/55">·</span>
                    </span>
                    <span className="h-px flex-1 bg-gradient-to-l from-transparent via-[#f5d77a]/55 to-[#f5d77a]/30" />
                  </div>
                </li>
              )}

              {upperTier.map((r, idx) => {
                const pos = sortMode === "official" ? r.rank : idx + 1;
                return (
                  <StandingsRow
                    key={r.id}
                    runner={r}
                    displayPos={pos}
                    sortMode={sortMode}
                    effectiveWeek={effectiveWeek}
                    maxRatio={ratioFor(r)}
                    isExpanded={expandedId === r.id}
                    showInlineSpark={false}
                    onToggle={() =>
                      setExpandedId(expandedId === r.id ? null : r.id)
                    }
                  />
                );
              })}

              {/* ── PREMIER / CHALLENGERS QUALIFICATION CUTLINE ── */}
              {lowerTier.length > 0 && (
                <li aria-hidden="true" className="relative bg-black/30 px-4 py-2">
                  <div className="flex items-center gap-3">
                    <span className="h-px flex-1 bg-gradient-to-r from-transparent via-slate-300/40 to-slate-300/20" />
                    <span className="inline-flex items-center justify-center gap-2 rounded-full border border-slate-300/25 bg-black/55 px-3.5 py-0.5 text-[10px] font-semibold tracking-[0.18em] text-slate-200 uppercase backdrop-blur-sm">
                      <span className="text-slate-400/70">·</span>
                      <span>Challengers League</span>
                      <span className="text-slate-400/70">·</span>
                    </span>
                    <span className="h-px flex-1 bg-gradient-to-l from-transparent via-slate-300/40 to-slate-300/20" />
                  </div>
                </li>
              )}

              {lowerTier.map((r, idx) => {
                const pos = sortMode === "official" ? r.rank : idx + 7;
                return (
                  <StandingsRow
                    key={r.id}
                    runner={r}
                    displayPos={pos}
                    sortMode={sortMode}
                    effectiveWeek={effectiveWeek}
                    maxRatio={ratioFor(r)}
                    isExpanded={expandedId === r.id}
                    showInlineSpark={false}
                    onToggle={() =>
                      setExpandedId(expandedId === r.id ? null : r.id)
                    }
                  />
                );
              })}
            </ul>
          </div>
        </section>
      </div>

      {/* Bottom Actions */}
      <div className="mt-2.5 flex shrink-0 flex-wrap items-center justify-between gap-2 px-1">
        <button
          type="button"
          onClick={onRestart}
          className="mm-liquid-pill inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 text-xs font-medium text-white/75 transition-transform duration-150 hover:text-white active:scale-[0.96]"
        >
          <span>↺ Replay</span>
        </button>

        {registrationOpen ? (
          <Link
            href="/registrations-2027"
            className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-white px-5 py-2 text-xs font-semibold text-neutral-950 shadow-[0_8px_24px_rgba(255,255,255,0.22)] transition-[background-color,transform] duration-150 hover:bg-neutral-100 active:scale-[0.96]"
          >
            <span>2027 Registration</span>
            <span aria-hidden="true">→</span>
          </Link>
        ) : (
          <Link
            href="/waiting-room"
            className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-white px-5 py-2 text-xs font-semibold text-neutral-950 transition-[background-color,transform] duration-150 hover:bg-neutral-100 active:scale-[0.96]"
          >
            <span>Waiting Room</span>
            <span aria-hidden="true">→</span>
          </Link>
        )}
      </div>
    </div>
  );
}
