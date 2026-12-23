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
          className={`relative z-10 grid min-h-[54px] w-full cursor-pointer items-center gap-2 pl-4 pr-3.5 py-2.5 text-left sm:gap-3.5 sm:pl-5 sm:pr-5 ${
            showInlineSpark
              ? "grid-cols-[28px_minmax(0,1fr)_74px_82px] sm:grid-cols-[34px_minmax(0,1fr)_88px_92px_96px]"
              : "grid-cols-[28px_minmax(0,1fr)_74px_82px] sm:grid-cols-[34px_minmax(0,1fr)_104px_96px]"
          }`}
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

          {/* Runner Name + Context Sub-line */}
          <div className="min-w-0">
            <div className="truncate text-[15px] font-semibold tracking-tight text-white">
              {runner.name}
            </div>
            <div className="truncate text-[11px] text-white/50 tabular-nums">
              {sortMode === "peak"
                ? `Week ${String(runner.bestWeekNum).padStart(2, "0")} · #${runner.rank} overall`
                : sortMode === "streak"
                ? `${runner.activeWeeksCount}/${effectiveWeek} active wks · #${runner.rank}`
                : sortMode === "volume"
                ? `${runner.avgActiveWeekKm} km/wk avg · #${runner.rank}`
                : `${runner.activeWeeksCount}/${effectiveWeek} wks · ${runner.longestActiveStreak}w streak`}
            </div>
          </div>

          {/* Inline Mini 52-Week Sparkline (visible on Top-6 slab on sm+) */}
          {showInlineSpark && (
            <div className="hidden opacity-85 sm:block">
              <WeeklyBars
                weeklyKms={runner.weeklyKms}
                weeks={effectiveWeek}
                weeklyTarget={runner.weeklyTarget}
                accentHex={metalHex ?? aura.accentHex}
                height={20}
              />
            </div>
          )}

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
                className={`text-sm font-bold sm:text-base ${
                  runner.completion >= 100 ? "text-emerald-300" : "text-white"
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
                  <span className="text-white/90 tabular-nums">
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
                />
              </div>

              <div className="grid grid-cols-3 gap-2 text-center tabular-nums">
                <div className="rounded-[12px] bg-black/30 px-2 py-2">
                  <div className="text-[10px] text-white/50">Weekly Avg</div>
                  <div className="mt-0.5 text-xs font-semibold text-white">
                    {runner.avgActiveWeekKm} km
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
  const [expandedId, setExpandedId] = useState<string | null>(
    runners[0]?.id ?? null
  );

  useEffect(() => {
    onRunnerFocus(expandedId ?? runners[0]?.id ?? null);
  }, [expandedId, runners, onRunnerFocus]);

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
                className={`relative cursor-pointer pb-2 text-center text-xs transition-colors duration-150 ${
                  active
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
          <div className="mb-1.5 flex items-center justify-between px-1 text-[10.5px] font-semibold tracking-[0.18em] text-[#f5d77a] uppercase">
            <span>
              {sortMode === "official"
                ? "Premier League Seeds · Top 6"
                : "Top 6"}
            </span>
            <span className="text-white/45">Tap row for 52w graph</span>
          </div>

          <div
            style={{
              borderColor: "rgba(245, 215, 122, 0.26)",
            }}
            className="mm-liquid-glass overflow-hidden rounded-[24px]"
          >
            <ul className="divide-y divide-white/[0.08]">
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
                    showInlineSpark
                    onToggle={() =>
                      setExpandedId(expandedId === r.id ? null : r.id)
                    }
                  />
                );
              })}
            </ul>
          </div>
        </section>

        {/* ── TIER 2 SLAB: CHALLENGERS #7–#12 ── */}
        {lowerTier.length > 0 && (
          <section aria-label="Challengers tier" className="pb-2">
            <div className="mb-1.5 flex items-center justify-between px-1 text-[10.5px] font-medium tracking-[0.18em] text-white/50 uppercase">
              <span>
                {sortMode === "official"
                  ? "Challengers Grid · #7 – #12"
                  : "Runners #7 – #12"}
              </span>
              {sortMode === "official" && (
                <span className="text-white/40">2027 Promotion Hunt</span>
              )}
            </div>

            <div className="mm-liquid-glass overflow-hidden rounded-[24px] opacity-95">
              <ul className="divide-y divide-white/[0.08]">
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
        )}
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
