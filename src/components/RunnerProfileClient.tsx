"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import LeaderboardBackdrop from "@/components/LeaderboardBackdrop";
import { RollingNumber, SpotlightSurface } from "@/components/KineticPrimitives";
import { motionTokens, springs } from "@/lib/motion-tokens";
import NowPlaying from "@/components/NowPlaying";
import ShareButton from "@/components/ShareButton";
import type {
  HabitWeekCell,
  RunnerProfile2027Data,
  SplitScorecardRow,
} from "@/lib/runnerProfile2027";

type TabId = "chase" | "training" | "money";
type ChartMode = "weekly" | "cumulative";
type ChartSpan = "split" | "recent16" | "all";

function fmtKm(n: number): string {
  if (!Number.isFinite(n)) return "0";
  const r = Math.round(n * 10) / 10;
  return r % 1 === 0 ? r.toLocaleString("en-IN") : r.toFixed(1);
}

function ordinal(n: number | null): string {
  if (!n || n <= 0) return "—";
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  switch (n % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

function outcomeTextClass(tone: SplitScorecardRow["outcomeTone"]): string {
  switch (tone) {
    case "gold":
      return "text-[#e5c76b]";
    case "teal":
      return "text-[#5eead4]";
    case "emerald":
      return "text-emerald-400";
    case "amber":
      return "text-amber-300";
    case "rose":
      return "text-rose-400";
    default:
      return "text-neutral-400";
  }
}

function HabitBar52({
  weeks,
  currentWeek,
  lowestUnderTarget,
  accentHex,
}: {
  weeks: HabitWeekCell[];
  currentWeek: number;
  lowestUnderTarget: { week: number; km: number } | null;
  accentHex: string;
}) {
  const defaultWeek =
    weeks.find((w) => w.week === currentWeek) ?? weeks[0] ?? null;
  const [focused, setFocused] = useState<HabitWeekCell | null>(defaultWeek);

  const splitGroups = [
    { id: 1 as const, label: "Split 1 · Jan–Apr", slice: weeks.filter((w) => w.splitId === 1) },
    { id: 2 as const, label: "Split 2 · May–Aug", slice: weeks.filter((w) => w.splitId === 2) },
    { id: 3 as const, label: "Split 3 · Sep–Dec", slice: weeks.filter((w) => w.splitId === 3) },
  ];

  const active = focused ?? defaultWeek;

  return (
    <div className="p-5 sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold tracking-tight text-[#f7f8f8]">
            52-week habit bar
          </h2>
          <p className="mt-0.5 text-xs text-[#8a8f98]">
            Every week from the sheet, grouped by split. Tap any week to inspect.
          </p>
        </div>

        {active && (
          <div className="text-xs tabular-nums text-[#d0d6e0]">
            <span className="font-mono text-[#8a8f98]">W{active.week}</span>
            {active.isPlayoffWeek ? (
              <span className="ml-1.5 text-[#8a8f98]">· Playoff week</span>
            ) : null}
            <span className="mx-1.5 text-[#62666d]">·</span>
            {active.status === "upcoming" ? (
              <span className="text-[#8a8f98]">Upcoming</span>
            ) : (
              <>
                <span className="font-medium text-white">{fmtKm(active.km)} km</span>
                {!active.isPlayoffWeek && (
                  <span className="ml-1.5 text-[#8a8f98]">
                    ({active.flooredPts} pts
                    {active.bonusPts > 0 ? (
                      <span className="text-emerald-400"> + 10 bonus</span>
                    ) : (
                      ""
                    )}
                    )
                  </span>
                )}
                {active.isLowestUnderTarget && (
                  <span className="ml-1.5 font-medium text-amber-300">
                    · Lowest week under target
                  </span>
                )}
              </>
            )}
          </div>
        )}
      </div>

      {/* 3 Split Blocks */}
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
        {splitGroups.map((grp) => (
          <div key={grp.id}>
            <div className="mb-1.5 flex items-center justify-between text-[11px] text-[#8a8f98]">
              <span>{grp.label}</span>
              <span className="font-mono text-[10px] text-[#62666d]">
                W{grp.slice[0]?.week}–W{grp.slice[grp.slice.length - 1]?.week}
              </span>
            </div>
            <div
              className="grid gap-1"
              style={{
                gridTemplateColumns: `repeat(${grp.slice.length}, minmax(0, 1fr))`,
              }}
            >
              {grp.slice.map((cell) => {
                const isSelected = active?.week === cell.week;
                let bg = "rgba(255,255,255,0.04)";
                let border = "transparent";

                if (cell.status === "hit") {
                  bg = "#10b981";
                } else if (cell.status === "partial") {
                  bg = accentHex;
                } else if (cell.status === "zero") {
                  bg = "rgba(251,113,133,0.14)";
                  border = "rgba(251,113,133,0.4)";
                }

                return (
                  <button
                    key={cell.week}
                    type="button"
                    onMouseEnter={() => setFocused(cell)}
                    onFocus={() => setFocused(cell)}
                    onClick={() => setFocused(cell)}
                    aria-label={`Week ${cell.week}: ${
                      cell.status === "upcoming"
                        ? "Upcoming"
                        : `${fmtKm(cell.km)} km${
                            cell.isLowestUnderTarget ? " (lowest week under target)" : ""
                          }`
                    }`}
                    className="group relative flex h-8 items-center justify-center focus:outline-none"
                  >
                    <span
                      className="block h-5 w-full rounded-[3px] transition-[transform,box-shadow] duration-150 group-hover:scale-y-110"
                      style={{
                        backgroundColor: cell.isLowestUnderTarget
                          ? "rgba(251,191,36,0.28)"
                          : bg,
                        border: cell.isLowestUnderTarget
                          ? "1.5px solid #fbbf24"
                          : `1px solid ${isSelected ? "#ffffff" : border}`,
                        opacity:
                          cell.status === "partial" && !cell.isLowestUnderTarget ? 0.82 : 1,
                        transform: isSelected ? "scaleY(1.18)" : undefined,
                        boxShadow:
                          cell.status === "hit"
                            ? "0 0 8px rgba(16,185,129,0.24), inset 0 1px 0 rgba(255,255,255,0.28)"
                            : isSelected
                            ? "0 0 10px rgba(255,255,255,0.22)"
                            : "none",
                      }}
                    />
                    {cell.isLowestUnderTarget && (
                      <span
                        aria-hidden="true"
                        className="pointer-events-none absolute -bottom-0.5 h-1 w-1 rounded-full bg-amber-300"
                      />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Legend */}
      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-[#8a8f98]">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-[2px] bg-emerald-500" /> Target hit (+10)
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="h-2.5 w-2.5 rounded-[2px] opacity-80"
            style={{ backgroundColor: accentHex }}
          />{" "}
          Ran, under target
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-[2px] border border-rose-400/45 bg-rose-400/15" />{" "}
          0 km week
        </span>
        {lowestUnderTarget && (
          <button
            type="button"
            onClick={() => {
              const found = weeks.find((w) => w.week === lowestUnderTarget.week);
              if (found) setFocused(found);
            }}
            className="inline-flex items-center gap-1.5 text-amber-300 hover:underline"
          >
            <span className="h-2.5 w-2.5 rounded-[2px] border border-amber-400 bg-amber-400/25" />{" "}
            Lowest run under target (W{lowestUnderTarget.week} · {fmtKm(lowestUnderTarget.km)} km)
          </button>
        )}
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-[2px] bg-white/[0.05]" /> Upcoming
        </span>
      </div>
    </div>
  );
}

function SheetMileageChart({
  chartData,
  thresholdKm,
  splitId,
  accentHex,
}: {
  chartData: Array<{
    week: string;
    km: number;
    hit: 0 | 1;
    roll4: number;
    cum: number;
    expectedCum: number;
  }>;
  thresholdKm: number;
  splitId: 1 | 2 | 3;
  accentHex: string;
}) {
  const reduceMotion = useReducedMotion();
  const [mode, setMode] = useState<ChartMode>("weekly");
  const [span, setSpan] = useState<ChartSpan>("recent16");
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  const bounds =
    splitId === 1
      ? { start: 1, end: 17 }
      : splitId === 2
      ? { start: 18, end: 34 }
      : { start: 35, end: 52 };

  const filtered = useMemo(() => {
    if (!Array.isArray(chartData) || chartData.length === 0) return [];
    if (span === "split") {
      const slice = chartData.filter((d) => {
        const w = Number(String(d.week).replace(/\D/g, ""));
        return w >= bounds.start && w <= bounds.end;
      });
      if (slice.length > 0) return slice;
    }
    if (span === "recent16") return chartData.slice(-16);
    return chartData;
  }, [chartData, span, bounds.start, bounds.end]);

  const activePoint =
    filtered.length > 0
      ? selectedIdx !== null && filtered[selectedIdx]
        ? filtered[selectedIdx]
        : filtered[filtered.length - 1]
      : null;

  const maxWeekly = Math.max(thresholdKm * 1.25, ...filtered.map((d) => d.km), 10);
  const maxCum = Math.max(...filtered.map((d) => Math.max(d.cum, d.expectedCum)), 10);

  return (
    <div className="p-5 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold tracking-tight text-[#f7f8f8]">
            Weekly mileage &amp; pace
          </h2>
          {activePoint ? (
            <p className="mt-0.5 text-xs tabular-nums text-[#8a8f98]">
              <span className="font-mono text-[#d0d6e0]">{activePoint.week}</span>
              <span className="mx-1.5 text-[#62666d]">·</span>
              {mode === "weekly" ? (
                <>
                  <span className="font-medium text-white">{fmtKm(activePoint.km)} km</span>
                  <span className="ml-1.5">
                    · 4-wk avg {fmtKm(activePoint.roll4)} km
                  </span>
                </>
              ) : (
                <>
                  <span className="font-medium text-white">{fmtKm(activePoint.cum)} km</span>
                  <span
                    className={`ml-1.5 ${
                      activePoint.cum >= activePoint.expectedCum
                        ? "text-emerald-400"
                        : "text-rose-400"
                    }`}
                  >
                    ({activePoint.cum >= activePoint.expectedCum ? "+" : ""}
                    {fmtKm(activePoint.cum - activePoint.expectedCum)} km vs calendar pace)
                  </span>
                </>
              )}
            </p>
          ) : (
            <p className="mt-0.5 text-xs text-[#8a8f98]">No weekly entries recorded yet.</p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div
            className="mm-obsidian-rail inline-flex rounded-lg border border-white/[0.08] p-0.5"
            role="group"
            aria-label="Chart view"
          >
            {(
              [
                { id: "weekly", label: "Weekly km" },
                { id: "cumulative", label: "Cumulative km" },
              ] as const
            ).map((m) => {
              const active = mode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id)}
                  className={`relative min-h-[32px] cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    active ? "text-white" : "text-[#8a8f98] hover:text-[#d0d6e0]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="mm-dossier-chart-mode"
                      transition={reduceMotion ? { duration: 0 } : springs.pill}
                      className="mm-machined-pill pointer-events-none absolute inset-0 rounded-md"
                    />
                  )}
                  <span className="relative z-10">{m.label}</span>
                </button>
              );
            })}
          </div>

          <div
            className="mm-obsidian-rail inline-flex rounded-lg border border-white/[0.08] p-0.5"
            role="group"
            aria-label="Week range"
          >
            {(
              [
                { id: "split", label: "This split" },
                { id: "recent16", label: "Last 16 wks" },
                { id: "all", label: "Full year" },
              ] as const
            ).map((s) => {
              const active = span === s.id;
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setSpan(s.id);
                    setSelectedIdx(null);
                  }}
                  className={`relative min-h-[32px] cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                    active ? "text-white" : "text-[#8a8f98] hover:text-[#d0d6e0]"
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="mm-dossier-chart-span"
                      transition={reduceMotion ? { duration: 0 } : springs.pill}
                      className="mm-machined-pill pointer-events-none absolute inset-0 rounded-md"
                    />
                  )}
                  <span className="relative z-10">{s.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="mt-6 py-8 text-center text-xs text-[#8a8f98]">
          Weekly bars appear as soon as mileage is entered on the sheet.
        </div>
      ) : mode === "weekly" ? (
        <div className="mt-5">
          <div className="relative flex h-44 items-end gap-1 border-b border-white/[0.07] sm:gap-1.5">
            {thresholdKm > 0 && (
              <div
                className="pointer-events-none absolute inset-x-0 border-t border-dashed border-white/20"
                style={{ bottom: `${Math.min(95, (thresholdKm / maxWeekly) * 100)}%` }}
              >
                <span className="absolute -top-4 right-0 rounded bg-[#0c0e11]/90 px-1.5 py-0.5 text-[10px] text-[#8a8f98] tabular-nums">
                  Target {fmtKm(thresholdKm)} km
                </span>
              </div>
            )}

            {filtered.map((d, i) => {
              const hPct = Math.max(2, Math.min(100, (d.km / maxWeekly) * 100));
              const hit = thresholdKm > 0 && d.km >= thresholdKm;
              const isSelected =
                selectedIdx === i || (selectedIdx === null && i === filtered.length - 1);

              return (
                <button
                  key={`${d.week}-${i}`}
                  type="button"
                  onMouseEnter={() => setSelectedIdx(i)}
                  onFocus={() => setSelectedIdx(i)}
                  onClick={() => setSelectedIdx(i)}
                  aria-label={`${d.week}: ${fmtKm(d.km)} km`}
                  className="flex h-full flex-1 flex-col justify-end focus:outline-none"
                >
                  <motion.span
                    initial={reduceMotion ? false : { scaleY: 0 }}
                    animate={{ scaleY: 1 }}
                    transition={{
                      duration: reduceMotion ? 0 : motionTokens.duration.normal,
                      ease: motionTokens.easing.smooth,
                      delay: reduceMotion ? 0 : Math.min(0.24, i * 0.012),
                    }}
                    className="w-full origin-bottom rounded-t-[3px] transition-opacity duration-150"
                    style={{
                      height: d.km > 0 ? `${hPct}%` : "2px",
                      backgroundColor:
                        d.km <= 0
                          ? "rgba(255,255,255,0.07)"
                          : hit
                          ? "#10b981"
                          : accentHex,
                      opacity: isSelected ? 1 : 0.58,
                      boxShadow:
                        d.km > 0 && isSelected
                          ? `inset 0 1px 0 rgba(255,255,255,0.35), 0 0 12px ${
                              hit ? "rgba(16,185,129,0.28)" : `${accentHex}44`
                            }`
                          : "none",
                    }}
                  />
                </button>
              );
            })}
          </div>

          <div className="mt-1.5 flex justify-between font-mono text-[10px] text-[#62666d] tabular-nums">
            <span>{filtered[0]?.week}</span>
            {filtered.length > 4 && (
              <span>{filtered[Math.floor(filtered.length / 2)]?.week}</span>
            )}
            <span>{filtered[filtered.length - 1]?.week}</span>
          </div>
        </div>
      ) : (
        <div className="mt-5">
          <div className="relative flex h-44 items-end gap-1 border-b border-white/[0.07] sm:gap-1.5">
            {filtered.map((d, i) => {
              const actualPct = Math.max(2, Math.min(100, (d.cum / maxCum) * 100));
              const planPct = Math.max(0, Math.min(100, (d.expectedCum / maxCum) * 100));
              const ahead = d.cum >= d.expectedCum;
              const isSelected =
                selectedIdx === i || (selectedIdx === null && i === filtered.length - 1);

              return (
                <button
                  key={`${d.week}-${i}`}
                  type="button"
                  onMouseEnter={() => setSelectedIdx(i)}
                  onFocus={() => setSelectedIdx(i)}
                  onClick={() => setSelectedIdx(i)}
                  aria-label={`${d.week}: ${fmtKm(d.cum)} km cumulative`}
                  className="relative flex h-full flex-1 flex-col justify-end focus:outline-none"
                >
                  <motion.span
                    initial={reduceMotion ? false : { scaleY: 0 }}
                    animate={{ scaleY: 1 }}
                    transition={{
                      duration: reduceMotion ? 0 : motionTokens.duration.normal,
                      ease: motionTokens.easing.smooth,
                      delay: reduceMotion ? 0 : Math.min(0.24, i * 0.012),
                    }}
                    className="w-full origin-bottom rounded-t-[3px] transition-opacity duration-150"
                    style={{
                      height: `${actualPct}%`,
                      backgroundColor: ahead ? accentHex : "rgba(251,113,133,0.75)",
                      opacity: isSelected ? 1 : 0.58,
                    }}
                  />
                  {planPct > 0 && (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 h-[2px] bg-white/45"
                      style={{ bottom: `${planPct}%` }}
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-1.5 flex justify-between font-mono text-[10px] text-[#62666d] tabular-nums">
            <span>{filtered[0]?.week}</span>
            {filtered.length > 4 && (
              <span>{filtered[Math.floor(filtered.length / 2)]?.week}</span>
            )}
            <span>{filtered[filtered.length - 1]?.week}</span>
          </div>
        </div>
      )}
    </div>
  );
}

export default function RunnerProfileClient({
  runner,
  annualTarget,
  weeklyTarget,
  activeWeeks,
  avgLast4,
  runStreak,
  targetHitRate,
  daysBadge,
  projectedDateFmt,
  projectionNote,
  bestWeek,
  chartData,
  zeroWeeks,
  challengeSummary,
  profile2027,
  serverTime,
}: {
  runner: any;
  annualTarget: number;
  weeklyTarget: number;
  activeWeeks: number;
  avgLast4: number;
  runStreak: number;
  targetHitRate: number;
  daysBadge: { label: string; sub: string };
  projectedDateFmt: string;
  projectionNote: string;
  bestWeek: { weekNum: number; km: number } | null;
  chartData: any[];
  zeroWeeks: number;
  challengeSummary: any;
  profile2027: RunnerProfile2027Data;
  serverTime: number;
}) {
  const reduceMotion = useReducedMotion();
  const [mounted, setMounted] = useState(false);
  const [activeTab, setActiveTab] = useState<TabId>("chase");
  const [tableView, setTableView] = useState<"splits" | "yearly">("splits");
  const [hoveredStandingsRow, setHoveredStandingsRow] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const { identity, topStrip, chase, training, splitsAndMoney } = profile2027;
  const accentHex = identity.accentHex;
  const accentRgb =
    identity.division === "LEAGUE_1" ? "212, 175, 55" : "45, 212, 191";

  const now = new Date(serverTime);
  const yearStart = new Date(now.getFullYear(), 0, 1);
  const yearEnd = new Date(now.getFullYear(), 11, 31, 23, 59, 59);
  const yearProgressPct = Math.min(
    100,
    Math.max(
      0,
      ((now.getTime() - yearStart.getTime()) / (yearEnd.getTime() - yearStart.getTime())) * 100
    )
  );

  const msInWeek = 7 * 86_400_000;
  const remainingWeeks = Math.max(1, (yearEnd.getTime() - now.getTime()) / msInWeek);
  const neededPerWeek = Math.max(0, (annualTarget - runner.yearlyKm) / remainingWeeks);

  const maxMonthKm = Math.max(1, ...training.monthlyTotals.map((m) => m.km));

  const tabs: Array<{ id: TabId; label: string }> = [
    { id: "chase", label: "Standings & Chase" },
    { id: "training", label: "Training & Habits" },
    { id: "money", label: "Splits & Money" },
  ];

  return (
    <main className="relative min-h-screen overflow-x-hidden bg-[#07080a] text-[#f7f8f8] selection:bg-white/15">
      <LeaderboardBackdrop activeDivision={identity.division} variant="dossier" />

      <div className="relative z-10 mx-auto max-w-4xl px-4 pb-[calc(5.5rem+env(safe-area-inset-bottom))] pt-6 sm:px-6 sm:pt-10">
        {/* ── TOP NAV ROW ─────────────────────────────────────────────────── */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <Link
            href="/leaderboard"
            className="mm-machined-btn group inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-white/[0.1] px-3 py-1.5 text-xs font-medium text-[#d0d6e0] transition-[border-color,color,transform] duration-150 hover:border-white/20 hover:text-white active:scale-[0.97]"
          >
            <span
              aria-hidden="true"
              className="transition-transform duration-150 group-hover:-translate-x-0.5"
            >
              ←
            </span>{" "}
            Standings
          </Link>

          <div className="flex items-center gap-2">
            <Link
              href={chase.compareHref}
              className="mm-machined-btn inline-flex min-h-[36px] items-center rounded-lg border border-white/[0.1] px-3 py-1.5 text-xs font-medium text-[#d0d6e0] transition-[border-color,color,transform] duration-150 hover:border-white/20 hover:text-white active:scale-[0.97]"
            >
              Compare
            </Link>
            <ShareButton
              title={`${runner.name} · Mileage Mafia`}
              text={`${runner.name} · ${identity.divisionLabel}${
                identity.position ? ` (${ordinal(identity.position)})` : ""
              } · ${topStrip.split.splitPoints} pts · ${fmtKm(runner.yearlyKm)} / ${fmtKm(
                annualTarget
              )} km`}
            />
          </div>
        </div>

        {/* ── PINNED CLUB SHEET HEADER ────────────────────────────────────── */}
        <SpotlightSurface
          as="section"
          ariaLabel="Runner summary"
          sheen
          accentRgb={accentRgb}
          radiusPx={320}
          className="overflow-hidden rounded-2xl border border-white/[0.08]"
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-0"
            style={{
              background: `radial-gradient(320px circle at 0% 0%, rgba(${accentRgb}, 0.095), transparent 72%)`,
            }}
          />

          {/* Identity Row */}
          <div className="relative z-10 flex flex-col justify-between gap-3 border-b border-white/[0.07] px-5 py-5 sm:flex-row sm:items-end sm:px-6">
            <div className="min-w-0">
              <h1 className="truncate bg-gradient-to-b from-white via-white to-white/80 bg-clip-text text-2xl font-semibold tracking-tight text-transparent sm:text-4xl">
                {runner.name}
              </h1>

              <p className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#8a8f98]">
                <span className="inline-flex items-center gap-1.5 font-medium text-[#f7f8f8]">
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 rounded-full"
                    style={{
                      backgroundColor: accentHex,
                      boxShadow: `0 0 8px ${accentHex}99`,
                    }}
                  />
                  {identity.divisionLabel}
                </span>

                {identity.position !== null && (
                  <>
                    <span className="text-[#62666d]">·</span>
                    <span className="tabular-nums text-[#d0d6e0]">
                      {ordinal(identity.position)}
                      {identity.division === "LEAGUE_1" ? ` of ${identity.divisionSize}` : ""}
                    </span>
                  </>
                )}

                <span className="text-[#62666d]">·</span>
                <span>
                  {identity.isVet
                    ? identity.seed2026
                      ? `Veteran ('26 #${identity.seed2026})`
                      : "Veteran"
                    : "Debutant"}
                </span>

                {identity.movementBadge === "PROMOTED" && (
                  <>
                    <span className="text-[#62666d]">·</span>
                    <span className="font-medium text-emerald-400">↑ Promoted</span>
                  </>
                )}

                {identity.movementBadge === "RELEGATED" && (
                  <>
                    <span className="text-[#62666d]">·</span>
                    <span className="font-medium text-rose-400">↓ Relegated</span>
                  </>
                )}

                {identity.isBirthdayWeek && (
                  <>
                    <span className="text-[#62666d]">·</span>
                    <span className="font-medium text-amber-300">Birthday week</span>
                  </>
                )}
              </p>
            </div>

            <div className="flex items-baseline justify-between gap-3 border-t border-white/[0.06] pt-2.5 text-xs sm:flex-col sm:items-end sm:gap-0.5 sm:border-t-0 sm:pt-0">
              <span className="text-[#8a8f98]">Yearly target</span>
              <span className="text-sm font-semibold tabular-nums text-white sm:text-base">
                {fmtKm(annualTarget)} km{" "}
                <span className="font-normal text-[#8a8f98]">({fmtKm(weeklyTarget)}/wk)</span>
              </span>
            </div>
          </div>

          {/* 3-Column Hairline Strip: This Split · This Week · Full Year */}
          <div className="relative z-10 grid grid-cols-1 divide-y divide-white/[0.07] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
            {/* 1. This Split */}
            <div className="px-5 py-4 sm:px-6">
              <div className="flex items-baseline justify-between gap-2 text-xs text-[#8a8f98]">
                <span>This split ({topStrip.split.months})</span>
                <span className="text-[11px] text-[#62666d]">
                  Ends{" "}
                  <span className="text-amber-200/90 underline decoration-amber-400/60 underline-offset-2">
                    {topStrip.split.deadlineLabel}
                  </span>
                </span>
              </div>
              <div className="mt-1.5 flex items-baseline gap-1.5 tabular-nums">
                <span className="text-2xl font-semibold tracking-tight text-white">
                  <RollingNumber
                    value={topStrip.split.splitPoints}
                    decimals={topStrip.split.splitPoints % 1 === 0 ? 0 : 1}
                    localeInr
                    animateOnMount
                    durationMs={520}
                  />
                </span>
                <span className="text-xs text-[#8a8f98]">pts</span>
              </div>
              <p className="mt-1 text-xs tabular-nums text-[#8a8f98]">
                {topStrip.split.flooredKm} km + {topStrip.split.bonusWeeksHit} weekly{" "}
                {topStrip.split.bonusWeeksHit === 1 ? "bonus" : "bonuses"} (
                +{topStrip.split.weeklyBonusPoints})
              </p>
            </div>

            {/* 2. This Week */}
            <div className="px-5 py-4 sm:px-6">
              <div className="flex items-baseline justify-between gap-2 text-xs text-[#8a8f98]">
                <span>This week (W{topStrip.thisWeek.weekNum})</span>
                <span className="text-[11px] text-[#62666d]">+10 target</span>
              </div>
              <div className="mt-1.5 flex items-baseline gap-1.5 tabular-nums">
                <span className="text-2xl font-semibold tracking-tight text-white">
                  <RollingNumber
                    value={topStrip.thisWeek.loggedKm}
                    decimals={topStrip.thisWeek.loggedKm % 1 === 0 ? 0 : 1}
                    localeInr
                    animateOnMount
                    durationMs={520}
                  />
                </span>
                <span className="text-xs text-[#8a8f98]">
                  / {fmtKm(topStrip.thisWeek.thresholdKm)} km
                </span>
              </div>
              <p className="mt-1 text-xs tabular-nums">
                {topStrip.thisWeek.zeroWeekRisk ? (
                  <span className="mm-telemetry-pulse text-rose-400">
                    0 km last week — run by Sunday to avoid ₹{topStrip.thisWeek.zeroWeekFineInr}{" "}
                    fine
                  </span>
                ) : topStrip.thisWeek.earned ? (
                  <span className="text-emerald-400">✓ +10 pts locked for Sunday</span>
                ) : (
                  <span className="text-[#8a8f98]">
                    {fmtKm(topStrip.thisWeek.remainingKm)} km left by Sunday for +10
                    {topStrip.thisWeek.isFloorApplied ? " (22 km floor)" : ""}
                  </span>
                )}
              </p>
            </div>

            {/* 3. Full Year */}
            <div className="px-5 py-4 sm:px-6">
              <div className="flex items-baseline justify-between gap-2 text-xs text-[#8a8f98]">
                <span>Full year</span>
                <span
                  className={`text-[11px] tabular-nums ${
                    daysBadge.label.includes("ahead")
                      ? "text-emerald-400"
                      : daysBadge.label.includes("behind")
                      ? "mm-telemetry-pulse text-rose-400"
                      : "text-[#8a8f98]"
                  }`}
                >
                  {daysBadge.label}
                </span>
              </div>
              <div className="mt-1.5 flex items-baseline justify-between gap-2 tabular-nums">
                <div>
                  <span className="text-2xl font-semibold tracking-tight text-white">
                    <RollingNumber
                      value={runner.yearlyKm}
                      decimals={runner.yearlyKm % 1 === 0 ? 0 : 1}
                      localeInr
                      animateOnMount
                      durationMs={560}
                    />
                  </span>
                  <span className="ml-1 text-xs text-[#8a8f98]">km</span>
                </div>
                <span className="text-xs font-medium text-[#d0d6e0]">
                  <RollingNumber
                    value={runner.completion}
                    decimals={1}
                    suffix="%"
                    animateOnMount
                    durationMs={560}
                  />
                </span>
              </div>

              <div className="relative mt-2 h-1.5 w-full rounded-full bg-white/[0.06]">
                <div className="h-full w-full overflow-hidden rounded-full">
                  <motion.div
                    initial={{ scaleX: mounted && !reduceMotion ? 0 : 1 }}
                    animate={{ scaleX: 1 }}
                    transition={{
                      duration: reduceMotion ? 0 : motionTokens.duration.slow,
                      ease: motionTokens.easing.smooth,
                    }}
                    className="h-full origin-left rounded-full"
                    style={{
                      width: `${Math.min(100, Math.max(0, runner.completion))}%`,
                      backgroundColor: runner.completion >= 100 ? "#10b981" : accentHex,
                      boxShadow:
                        runner.completion > 0
                          ? `0 0 10px ${runner.completion >= 100 ? "#10b98188" : `${accentHex}88`}`
                          : "none",
                    }}
                  />
                </div>
                <span
                  aria-hidden="true"
                  title={`${Math.round(yearProgressPct)}% of year elapsed`}
                  className="pointer-events-none absolute -inset-y-0.5 w-[2px] rounded-full bg-white/85 shadow-[0_0_8px_rgba(255,255,255,0.7)]"
                  style={{ left: `${yearProgressPct}%` }}
                />
              </div>
            </div>
          </div>
        </SpotlightSurface>

        {/* ── 3-TAB BAR ───────────────────────────────────────────────────── */}
        <nav
          aria-label="Profile views"
          className="mm-obsidian-rail mt-5 grid grid-cols-3 gap-1 rounded-xl border border-white/[0.08] p-1"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                aria-current={active ? "page" : undefined}
                className={`relative flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-lg px-2 py-2 text-center text-xs font-medium transition-[color,transform] duration-150 active:scale-[0.98] sm:px-3.5 sm:text-[13px] ${
                  active ? "text-white" : "text-[#8a8f98] hover:text-[#d0d6e0]"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="mm-dossier-tab-pill"
                    transition={reduceMotion ? { duration: 0 } : springs.pill}
                    className="mm-machined-pill pointer-events-none absolute inset-0 overflow-hidden rounded-lg"
                  >
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-4 bottom-0 h-[1.5px] opacity-85"
                      style={{
                        background: `linear-gradient(90deg, transparent, ${accentHex}, transparent)`,
                        boxShadow: `0 0 10px ${accentHex}`,
                      }}
                    />
                  </motion.span>
                )}
                {active && (
                  <span
                    aria-hidden="true"
                    className="relative z-10 hidden h-1.5 w-1.5 rounded-full sm:inline-block"
                    style={{
                      backgroundColor: accentHex,
                      boxShadow: `0 0 8px ${accentHex}99`,
                    }}
                  />
                )}
                <span className="relative z-10 truncate">{tab.label}</span>
              </button>
            );
          })}
        </nav>

        <AnimatePresence mode="wait" initial={false}>
        {/* ══════════════════════════════════════════════════════════════════ */}
        {/* TAB 1: STANDINGS & CHASE                                           */}
        {/* ══════════════════════════════════════════════════════════════════ */}
        {activeTab === "chase" && (
          <motion.div
            key="tab-chase"
            initial={{ opacity: 0, y: reduceMotion ? 0 : motionTokens.distance.sm }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reduceMotion ? 0 : -motionTokens.distance.xs }}
            transition={{
              duration: reduceMotion ? 0 : motionTokens.duration.fast,
              ease: motionTokens.easing.smooth,
            }}
          >
          <SpotlightSurface
            as="section"
            accentRgb={accentRgb}
            radiusPx={340}
            className="mt-5 divide-y divide-white/[0.07] overflow-hidden rounded-2xl border border-white/[0.08]"
          >
            {/* The Chase: Split Table vs Yearly Target Race */}
            <div className="relative z-10 grid grid-cols-1 divide-y divide-white/[0.07] md:grid-cols-2 md:divide-x md:divide-y-0">
              {/* Split Chase */}
              <div className="p-5 sm:p-6">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs font-medium text-[#8a8f98]">
                    Split chase · {identity.divisionLabel}
                  </span>
                  <span className="text-xs text-[#d0d6e0]">{chase.splitChase.spotLabel}</span>
                </div>

                <p className="mt-2 text-base font-semibold tracking-tight text-white sm:text-lg">
                  {chase.splitChase.ahead ? (
                    <>
                      {chase.splitChase.ahead.gapPts}{" "}
                      {chase.splitChase.ahead.gapPts === 1 ? "pt" : "pts"} behind{" "}
                      {chase.splitChase.ahead.name}{" "}
                      <span className="font-normal text-[#8a8f98]">
                        for {ordinal(chase.splitChase.ahead.position)}
                      </span>
                    </>
                  ) : (
                    <>Leading {identity.divisionLabel}</>
                  )}
                </p>

                <p className="mt-1 text-xs text-[#8a8f98] tabular-nums">
                  {chase.splitChase.behind ? (
                    <>
                      {fmtKm(chase.splitChase.behind.cushionPts)} pts clear of{" "}
                      {chase.splitChase.behind.name} ({ordinal(chase.splitChase.behind.position)})
                    </>
                  ) : (
                    <>Every floored km = 1 pt · hitting weekly target = +10 pts</>
                  )}
                </p>
              </div>

              {/* Yearly Target Race */}
              <div className="p-5 sm:p-6">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs font-medium text-[#8a8f98]">Yearly target race</span>
                  {identity.overallRank && (
                    <span className="text-xs tabular-nums text-[#d0d6e0]">
                      {ordinal(identity.overallRank)} of {identity.totalRunners} overall
                    </span>
                  )}
                </div>

                <p className="mt-2 text-base font-semibold tracking-tight text-white sm:text-lg tabular-nums">
                  {chase.yearlyChase.ahead ? (
                    <>
                      {fmtKm(chase.yearlyChase.ahead.gapKm)} km to pass{" "}
                      {chase.yearlyChase.ahead.name}
                    </>
                  ) : (
                    <>1st in club completion ({runner.completion.toFixed(1)}%)</>
                  )}
                </p>

                <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-xs text-[#8a8f98]">
                  <span className="tabular-nums">
                    {chase.yearlyChase.ahead
                      ? `+${chase.yearlyChase.ahead.gapPct.toFixed(1)}% completion gap`
                      : "100% target unlocks base pot share"}
                  </span>
                  <Link
                    href={chase.compareHref}
                    className="group inline-flex items-center font-medium text-[#d0d6e0] transition-colors hover:text-white"
                  >
                    <span className="transition-transform duration-150 group-hover:translate-x-0.5">
                      Compare head-to-head →
                    </span>
                  </Link>
                </div>
              </div>
            </div>

            {/* Full Club Standings (By Split or Full Club Yearly %) */}
            <div className="relative z-10">
              <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 sm:px-6">
                <div>
                  <h2 className="text-sm font-semibold tracking-tight text-white">
                    {tableView === "splits"
                      ? `Club standings · ${topStrip.split.months}`
                      : "Full club · Yearly target %"}
                  </h2>
                  <p className="text-xs text-[#8a8f98]">
                    {tableView === "splits"
                      ? "1 floored km = 1 pt · hitting weekly target = +10 pts"
                      : "Combined club ranking toward 100% yearly targets"}
                  </p>
                </div>

                <div
                  className="mm-obsidian-rail inline-flex rounded-lg border border-white/[0.08] p-0.5"
                  role="group"
                  aria-label="Standings mode"
                >
                  <button
                    type="button"
                    onClick={() => setTableView("splits")}
                    className={`relative min-h-[32px] cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                      tableView === "splits"
                        ? "text-white"
                        : "text-[#8a8f98] hover:text-[#d0d6e0]"
                    }`}
                  >
                    {tableView === "splits" && (
                      <motion.span
                        layoutId="mm-dossier-standings-mode"
                        transition={reduceMotion ? { duration: 0 } : springs.pill}
                        className="mm-machined-pill pointer-events-none absolute inset-0 rounded-md"
                      />
                    )}
                    <span className="relative z-10">By split</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setTableView("yearly")}
                    className={`relative min-h-[32px] cursor-pointer rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                      tableView === "yearly"
                        ? "text-white"
                        : "text-[#8a8f98] hover:text-[#d0d6e0]"
                    }`}
                  >
                    {tableView === "yearly" && (
                      <motion.span
                        layoutId="mm-dossier-standings-mode"
                        transition={reduceMotion ? { duration: 0 } : springs.pill}
                        className="mm-machined-pill pointer-events-none absolute inset-0 rounded-md"
                      />
                    )}
                    <span className="relative z-10">Full club · Year %</span>
                  </button>
                </div>
              </div>

              {tableView === "splits" ? (
                <div
                  className="divide-y divide-white/[0.07] border-t border-white/[0.06]"
                  onMouseLeave={() => setHoveredStandingsRow(null)}
                >
                  {(
                    [
                      {
                        label: "Premier League",
                        dot: "#d4af37",
                        rgb: "212, 175, 55",
                        rows: chase.premierTable,
                      },
                      {
                        label: "Challengers",
                        dot: "#2dd4bf",
                        rgb: "45, 212, 191",
                        rows: chase.challengersTable,
                      },
                    ] as const
                  ).map((div) =>
                    div.rows.length > 0 ? (
                      <div key={div.label}>
                        <div className="flex items-center justify-between bg-white/[0.018] px-5 py-2 text-xs font-medium text-[#d0d6e0] sm:px-6">
                          <span className="inline-flex items-center gap-2">
                            <span
                              aria-hidden="true"
                              className="h-2 w-2 rounded-full"
                              style={{
                                backgroundColor: div.dot,
                                boxShadow: `0 0 8px ${div.dot}88`,
                              }}
                            />
                            {div.label}
                          </span>
                          <span className="text-[11px] text-[#62666d] tabular-nums">
                            {div.rows.length} {div.rows.length === 1 ? "runner" : "runners"}
                          </span>
                        </div>

                        <div className="grid grid-cols-[32px_minmax(0,1fr)_64px_56px] items-center gap-2 border-t border-white/[0.05] px-5 py-2 text-[11px] font-medium text-[#62666d] sm:grid-cols-[40px_minmax(0,1fr)_88px_88px_84px_76px] sm:gap-4 sm:px-6">
                          <span>Pos</span>
                          <span>Runner</span>
                          <span className="hidden text-right sm:block">Floored km</span>
                          <span className="hidden text-right sm:block">Wkly bonus</span>
                          <span className="text-right">Split pts</span>
                          <span className="text-right">Year %</span>
                        </div>

                        <ul className="divide-y divide-white/[0.05] border-t border-white/[0.05]">
                          {div.rows.map((row) => {
                            const isHovered = hoveredStandingsRow === `split-${row.name}`;
                            return (
                              <li
                                key={row.name}
                                onMouseEnter={() => setHoveredStandingsRow(`split-${row.name}`)}
                                className="group relative grid grid-cols-[32px_minmax(0,1fr)_64px_56px] items-center gap-2 px-5 py-2.5 text-sm transition-colors duration-150 sm:grid-cols-[40px_minmax(0,1fr)_88px_88px_84px_76px] sm:gap-4 sm:px-6"
                                style={
                                  row.isMe
                                    ? {
                                        backgroundImage: `linear-gradient(90deg, rgba(${div.rgb}, 0.1) 0%, rgba(255,255,255,0.03) 50%, rgba(255,255,255,0.015) 100%)`,
                                      }
                                    : isHovered
                                    ? {
                                        backgroundImage: `linear-gradient(90deg, rgba(${div.rgb}, 0.065) 0%, rgba(255,255,255,0.02) 45%, transparent 100%)`,
                                      }
                                    : undefined
                                }
                              >
                                <span
                                  aria-hidden="true"
                                  className={`pointer-events-none absolute inset-y-1.5 left-0 w-[2px] rounded-r-full transition-[opacity,transform] duration-150 ${
                                    row.isMe || isHovered
                                      ? "scale-y-100 opacity-100"
                                      : "scale-y-50 opacity-0"
                                  }`}
                                  style={{
                                    backgroundColor: div.dot,
                                    boxShadow: `0 0 8px ${div.dot}`,
                                  }}
                                />
                                <span
                                  className="font-mono text-xs tabular-nums"
                                  style={{
                                    color: row.isMe || isHovered ? div.dot : "#8a8f98",
                                  }}
                                >
                                  {row.position}
                                </span>

                                <div className="flex min-w-0 items-baseline gap-2">
                                  <Link
                                    href={`/runners/${encodeURIComponent(row.name)}`}
                                    className={`truncate font-medium transition-[color,transform] duration-150 group-hover:translate-x-[1.5px] ${
                                      row.isMe ? "text-white" : "text-[#d0d6e0] hover:text-white"
                                    }`}
                                  >
                                    {row.name}
                                  </Link>
                                  {row.isMe && (
                                    <span
                                      className="shrink-0 text-[11px] font-medium"
                                      style={{ color: div.dot }}
                                    >
                                      You
                                    </span>
                                  )}
                                </div>

                                <span className="hidden text-right text-xs tabular-nums text-[#8a8f98] sm:block">
                                  {row.flooredKm}
                                </span>

                                <span className="hidden text-right text-xs tabular-nums text-[#8a8f98] sm:block">
                                  {row.bonusWeeksHit > 0 ? `+${row.bonusWeeksHit * 10}` : "0"}
                                </span>

                                <span className="text-right font-semibold tabular-nums text-white">
                                  <RollingNumber
                                    value={row.splitPoints}
                                    decimals={row.splitPoints % 1 === 0 ? 0 : 1}
                                    localeInr
                                  />
                                </span>

                                <span className="text-right text-xs tabular-nums text-[#8a8f98]">
                                  <RollingNumber
                                    value={row.annualCompletionPct}
                                    decimals={1}
                                    suffix="%"
                                  />
                                </span>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    ) : null
                  )}
                </div>
              ) : (
                <div onMouseLeave={() => setHoveredStandingsRow(null)}>
                  <div className="grid grid-cols-[32px_minmax(0,1fr)_72px_58px] items-center gap-2 border-t border-white/[0.06] px-5 py-2 text-[11px] font-medium text-[#62666d] sm:grid-cols-[40px_minmax(0,1fr)_120px_92px_92px_76px] sm:gap-4 sm:px-6">
                    <span>Pos</span>
                    <span>Runner</span>
                    <span className="hidden sm:block">Division</span>
                    <span className="text-right">Logged</span>
                    <span className="hidden text-right sm:block">Target</span>
                    <span className="text-right">Year %</span>
                  </div>

                  <ul className="divide-y divide-white/[0.05] border-t border-white/[0.06]">
                    {chase.fullClubYearlyTable.map((row) => {
                      const dot = row.division === "LEAGUE_1" ? "#d4af37" : "#2dd4bf";
                      const rgb =
                        row.division === "LEAGUE_1" ? "212, 175, 55" : "45, 212, 191";
                      const isHovered = hoveredStandingsRow === `yr-${row.name}`;
                      return (
                        <li
                          key={row.name}
                          onMouseEnter={() => setHoveredStandingsRow(`yr-${row.name}`)}
                          className="group relative grid grid-cols-[32px_minmax(0,1fr)_72px_58px] items-center gap-2 px-5 py-2.5 text-sm transition-colors duration-150 sm:grid-cols-[40px_minmax(0,1fr)_120px_92px_92px_76px] sm:gap-4 sm:px-6"
                          style={
                            row.isMe
                              ? {
                                  backgroundImage: `linear-gradient(90deg, rgba(${rgb}, 0.1) 0%, rgba(255,255,255,0.03) 50%, rgba(255,255,255,0.015) 100%)`,
                                }
                              : isHovered
                              ? {
                                  backgroundImage: `linear-gradient(90deg, rgba(${rgb}, 0.065) 0%, rgba(255,255,255,0.02) 45%, transparent 100%)`,
                                }
                              : undefined
                          }
                        >
                          <span
                            aria-hidden="true"
                            className={`pointer-events-none absolute inset-y-1.5 left-0 w-[2px] rounded-r-full transition-[opacity,transform] duration-150 ${
                              row.isMe || isHovered
                                ? "scale-y-100 opacity-100"
                                : "scale-y-50 opacity-0"
                            }`}
                            style={{
                              backgroundColor: dot,
                              boxShadow: `0 0 8px ${dot}`,
                            }}
                          />
                          <span
                            className="font-mono text-xs tabular-nums"
                            style={{ color: row.isMe || isHovered ? dot : "#8a8f98" }}
                          >
                            {row.rank}
                          </span>

                          <div className="flex min-w-0 items-baseline gap-2">
                            <Link
                              href={`/runners/${encodeURIComponent(row.name)}`}
                              className={`truncate font-medium transition-[color,transform] duration-150 group-hover:translate-x-[1.5px] ${
                                row.isMe ? "text-white" : "text-[#d0d6e0] hover:text-white"
                              }`}
                            >
                              {row.name}
                            </Link>
                            {row.isMe && (
                              <span
                                className="shrink-0 text-[11px] font-medium"
                                style={{ color: dot }}
                              >
                                You
                              </span>
                            )}
                          </div>

                          <span className="hidden items-center gap-1.5 text-xs text-[#8a8f98] sm:inline-flex">
                            <span
                              className="h-1.5 w-1.5 rounded-full"
                              style={{ backgroundColor: dot }}
                            />
                            {row.divisionLabel}
                          </span>

                          <span className="text-right text-xs font-medium tabular-nums text-white sm:text-sm">
                            {fmtKm(row.yearlyKm)} km
                          </span>

                          <span className="hidden text-right text-xs tabular-nums text-[#8a8f98] sm:block">
                            {fmtKm(row.annualTarget)} km
                          </span>

                          <span className="text-right font-semibold tabular-nums text-white">
                            <RollingNumber value={row.completion} decimals={1} suffix="%" />
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>
          </SpotlightSurface>
          </motion.div>
        )}

        {/* ══════════════════════════════════════════════════════════════════ */}
        {/* TAB 2: TRAINING & HABITS (100% GOOGLE SHEETS)                      */}
        {/* ══════════════════════════════════════════════════════════════════ */}
        {activeTab === "training" && (
          <motion.div
            key="tab-training"
            initial={{ opacity: 0, y: reduceMotion ? 0 : motionTokens.distance.sm }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reduceMotion ? 0 : -motionTokens.distance.xs }}
            transition={{
              duration: reduceMotion ? 0 : motionTokens.duration.fast,
              ease: motionTokens.easing.smooth,
            }}
          >
          <SpotlightSurface
            as="section"
            accentRgb={accentRgb}
            radiusPx={340}
            className="mt-5 divide-y divide-white/[0.07] overflow-hidden rounded-2xl border border-white/[0.08]"
          >
            {/* 1. 52-Week Habit Bar */}
            <div className="relative z-10">
              <HabitBar52
                weeks={training.habitWeeks}
                currentWeek={topStrip.thisWeek.weekNum}
                lowestUnderTarget={training.lowestUnderTarget}
                accentHex={accentHex}
              />
            </div>

            {/* 2. Unified Weekly & Cumulative Chart */}
            <div className="relative z-10">
              <SheetMileageChart
                chartData={chartData}
                thresholdKm={topStrip.thisWeek.thresholdKm}
                splitId={topStrip.split.id}
                accentHex={accentHex}
              />
            </div>

            {/* 3. Pace & Consistency (4 Hairline Cells) */}
            <div className="relative z-10 grid grid-cols-2 divide-x divide-y divide-white/[0.07] sm:grid-cols-4 sm:divide-y-0">
              <div className="p-4 sm:p-5">
                <div className="text-xs text-[#8a8f98]">Needed per week</div>
                <div
                  className={`mt-1 text-xl font-semibold tracking-tight tabular-nums ${
                    weeklyTarget > 0 && neededPerWeek > weeklyTarget * 1.1
                      ? "text-rose-400"
                      : "text-white"
                  }`}
                >
                  {fmtKm(neededPerWeek)}{" "}
                  <span className="text-xs font-normal text-[#8a8f98]">km/wk</span>
                </div>
                <div className="mt-1 text-[11px] text-[#62666d]">To reach 100% by Dec 31</div>
              </div>

              <div className="p-4 sm:p-5">
                <div className="text-xs text-[#8a8f98]">Last 4 weeks</div>
                <div className="mt-1 text-xl font-semibold tracking-tight text-white tabular-nums">
                  {fmtKm(avgLast4)}{" "}
                  <span className="text-xs font-normal text-[#8a8f98]">km/wk</span>
                </div>
                <div className="mt-1 text-[11px] text-[#62666d] tabular-nums">
                  Target: {fmtKm(weeklyTarget)} km/wk
                </div>
              </div>

              <div className="p-4 sm:p-5">
                <div className="text-xs text-[#8a8f98]">Typical week</div>
                <div className="mt-1 text-xl font-semibold tracking-tight text-white tabular-nums">
                  {fmtKm(training.weekQuality.medianActiveKm)}{" "}
                  <span className="text-xs font-normal text-[#8a8f98]">km</span>
                </div>
                <div className="mt-1 text-[11px] text-[#62666d] tabular-nums">
                  {bestWeek ? `Best: ${fmtKm(bestWeek.km)} km (W${bestWeek.weekNum})` : "Median active week"}
                </div>
              </div>

              <div className="p-4 sm:p-5">
                <div className="text-xs text-[#8a8f98]">Projected finish</div>
                <div className="mt-1 text-xl font-semibold tracking-tight text-white tabular-nums">
                  {projectedDateFmt}
                </div>
                <div className="mt-1 truncate text-[11px] text-[#62666d]" title={projectionNote}>
                  {projectionNote || "100% unlocks base pot"}
                </div>
              </div>
            </div>

            {/* 4. Week Quality Breakdown + Monthly Totals */}
            <div className="relative z-10 grid grid-cols-1 divide-y divide-white/[0.07] lg:grid-cols-2 lg:divide-x lg:divide-y-0">
              {/* Week Quality ("Consistent vs. Binge") */}
              <div className="p-5 sm:p-6">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-sm font-semibold tracking-tight text-white">
                    Week quality
                  </h3>
                  <span className="text-xs tabular-nums text-[#8a8f98]">
                    {weeklyTarget > 0 ? `${targetHitRate.toFixed(0)}% hit rate` : `${activeWeeks} active wks`}
                  </span>
                </div>

                {/* Stacked Bar */}
                <div className="mt-3 flex h-2.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                  {training.weekQuality.hitCount > 0 && (
                    <div
                      className="h-full bg-emerald-500"
                      style={{ width: `${training.weekQuality.hitPct}%` }}
                    />
                  )}
                  {training.weekQuality.solidCount > 0 && (
                    <div
                      className="h-full"
                      style={{
                        width: `${training.weekQuality.solidPct}%`,
                        backgroundColor: accentHex,
                      }}
                    />
                  )}
                  {training.weekQuality.lightCount > 0 && (
                    <div
                      className="h-full bg-white/30"
                      style={{ width: `${training.weekQuality.lightPct}%` }}
                    />
                  )}
                  {training.weekQuality.zeroCount > 0 && (
                    <div
                      className="h-full bg-rose-400/55"
                      style={{ width: `${training.weekQuality.zeroPct}%` }}
                    />
                  )}
                </div>

                <div className="mt-3 grid grid-cols-2 gap-y-2 text-xs tabular-nums text-[#8a8f98]">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-emerald-500" />
                    <span>
                      Target hit: <strong className="font-medium text-white">{training.weekQuality.hitCount}</strong> wks
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: accentHex }}
                    />
                    <span>
                      Solid (50–99%): <strong className="font-medium text-white">{training.weekQuality.solidCount}</strong> wks
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-white/35" />
                    <span>
                      Light (&lt;50%): <strong className="font-medium text-white">{training.weekQuality.lightCount}</strong> wks
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-rose-400/70" />
                    <span>
                      Zero (0 km): <strong className="font-medium text-white">{zeroWeeks}</strong> wks
                    </span>
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-1 border-t border-white/[0.06] pt-3 text-xs tabular-nums text-[#8a8f98]">
                  <span>
                    Active streak (&gt;0 km):{" "}
                    <strong className="font-medium text-white">{runStreak} wks</strong>
                  </span>
                  <span>
                    Weekly target streak:{" "}
                    <strong className="font-medium text-emerald-400">
                      {challengeSummary?.currentTargetStreak ?? 0} wks
                    </strong>
                  </span>
                </div>
              </div>

              {/* Monthly Totals (Jan -> Dec) */}
              <div className="p-5 sm:p-6">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-sm font-semibold tracking-tight text-white">
                    Monthly mileage
                  </h3>
                  <span className="text-xs text-[#8a8f98]">Derived from weekly sheet logs</span>
                </div>

                <div className="mt-4 grid grid-cols-12 items-end gap-1.5">
                  {training.monthlyTotals.map((m, mIdx) => {
                    const hPct = m.km > 0 ? Math.max(8, Math.round((m.km / maxMonthKm) * 100)) : 3;
                    return (
                      <div key={m.month} className="flex flex-col items-center gap-1.5">
                        <div className="flex h-24 w-full items-end justify-center rounded bg-white/[0.025] p-0.5">
                          <motion.span
                            initial={reduceMotion ? false : { scaleY: 0 }}
                            animate={{ scaleY: 1 }}
                            transition={{
                              duration: reduceMotion ? 0 : motionTokens.duration.normal,
                              ease: motionTokens.easing.smooth,
                              delay: reduceMotion ? 0 : mIdx * 0.02,
                            }}
                            className="w-full origin-bottom rounded-[2px]"
                            style={{
                              height: `${hPct}%`,
                              backgroundColor:
                                m.km > 0 ? accentHex : "rgba(255,255,255,0.06)",
                              opacity: m.isFuture ? 0.35 : 0.85,
                            }}
                            title={`${m.month}: ${fmtKm(m.km)} km`}
                          />
                        </div>
                        <span className="text-[10px] text-[#8a8f98]">{m.month}</span>
                        <span className="text-[10px] tabular-nums text-[#62666d]">
                          {m.km > 0 ? Math.round(m.km) : "—"}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* 5. Entry Benchmarks (from Onboarding_2027) */}
            <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 px-5 py-4 text-xs sm:px-6">
              <span className="font-medium text-[#8a8f98]">2026 entry benchmarks</span>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-1.5 tabular-nums">
                <span>
                  <span className="text-[#8a8f98]">5K PB: </span>
                  <strong className="font-medium text-white">
                    {training.benchmarks.pb5k ?? "—"}
                  </strong>
                  {training.benchmarks.pb5kPace && (
                    <span className="ml-1 text-[#8a8f98]">({training.benchmarks.pb5kPace})</span>
                  )}
                </span>
                <span>
                  <span className="text-[#8a8f98]">10K PB: </span>
                  <strong className="font-medium text-white">
                    {training.benchmarks.pb10k ?? "—"}
                  </strong>
                  {training.benchmarks.pb10kPace && (
                    <span className="ml-1 text-[#8a8f98]">({training.benchmarks.pb10kPace})</span>
                  )}
                </span>
              </div>
            </div>
          </SpotlightSurface>
          </motion.div>
        )}

        {/* ══════════════════════════════════════════════════════════════════ */}
        {/* TAB 3: SPLITS & MONEY                                              */}
        {/* ══════════════════════════════════════════════════════════════════ */}
        {activeTab === "money" && (
          <motion.div
            key="tab-money"
            initial={{ opacity: 0, y: reduceMotion ? 0 : motionTokens.distance.sm }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: reduceMotion ? 0 : -motionTokens.distance.xs }}
            transition={{
              duration: reduceMotion ? 0 : motionTokens.duration.fast,
              ease: motionTokens.easing.smooth,
            }}
          >
          <SpotlightSurface
            as="section"
            accentRgb={accentRgb}
            radiusPx={340}
            className="mt-5 divide-y divide-white/[0.07] overflow-hidden rounded-2xl border border-white/[0.08]"
          >
            {/* 1. Three-Split Table */}
            <div className="relative z-10">
              <div className="flex flex-wrap items-baseline justify-between gap-2 px-5 py-4 sm:px-6">
                <h2 className="text-sm font-semibold tracking-tight text-white">
                  Three-split season
                </h2>
                <span className="text-xs text-[#8a8f98]">
                  Split points reset after each Deadline Day; yearly km never resets
                </span>
              </div>

              {/* Desktop Table Header */}
              <div className="hidden grid-cols-[1.15fr_1fr_56px_84px_80px_84px_1.1fr] items-center gap-3 border-t border-white/[0.06] px-6 py-2 text-[11px] font-medium text-[#62666d] sm:grid">
                <span>Split</span>
                <span>Division</span>
                <span className="text-right">Pos</span>
                <span className="text-right">Floored km</span>
                <span className="text-right">Bonuses</span>
                <span className="text-right">Split pts</span>
                <span className="text-right">Status</span>
              </div>

              <ul className="divide-y divide-white/[0.06] border-t border-white/[0.06]">
                {splitsAndMoney.splits.map((sp) => {
                  const spAccent = sp.division === "LEAGUE_1" ? "#d4af37" : "#2dd4bf";
                  return (
                    <li
                      key={sp.id}
                      className={`px-5 py-3.5 sm:px-6 ${
                        sp.status === "UPCOMING" ? "opacity-60" : ""
                      }`}
                      style={
                        sp.status === "LIVE"
                          ? { backgroundColor: "rgba(255,255,255,0.025)" }
                          : undefined
                      }
                    >
                      {/* Desktop Row */}
                      <div className="hidden grid-cols-[1.15fr_1fr_56px_84px_80px_84px_1.1fr] items-center gap-3 text-sm sm:grid">
                        <div>
                          <div className="font-medium text-white">
                            {sp.label} · {sp.months}
                          </div>
                          <div className="text-[11px] text-[#8a8f98]">
                            Deadline{" "}
                            <span className="text-amber-200/90 underline decoration-amber-400/60 underline-offset-2">
                              {sp.deadlineLabel}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 text-xs text-[#d0d6e0]">
                          <span
                            className="h-1.5 w-1.5 rounded-full"
                            style={{ backgroundColor: spAccent }}
                          />
                          {sp.divisionLabel}
                        </div>

                        <span className="text-right font-mono text-xs tabular-nums text-[#d0d6e0]">
                          {sp.position ? `#${sp.position}` : "—"}
                        </span>

                        <span className="text-right text-xs tabular-nums text-[#8a8f98]">
                          {sp.flooredKm}
                        </span>

                        <span className="text-right text-xs tabular-nums text-[#8a8f98]">
                          +{sp.weeklyBonusPoints}
                        </span>

                        <span className="text-right font-semibold tabular-nums text-white">
                          {fmtKm(sp.splitPoints)}
                        </span>

                        <span
                          className={`text-right text-xs font-medium ${outcomeTextClass(
                            sp.outcomeTone
                          )}`}
                        >
                          {sp.outcomeLabel}
                        </span>
                      </div>

                      {/* Mobile Row */}
                      <div className="space-y-1.5 sm:hidden">
                        <div className="flex items-baseline justify-between gap-2">
                          <span className="text-sm font-medium text-white">
                            {sp.label} · {sp.months}
                          </span>
                          <span className="text-sm font-semibold tabular-nums text-white">
                            {fmtKm(sp.splitPoints)}{" "}
                            <span className="text-xs font-normal text-[#8a8f98]">pts</span>
                          </span>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#8a8f98]">
                          <span>
                            <span style={{ color: spAccent }}>{sp.divisionLabel}</span> ·{" "}
                            {sp.flooredKm} km + {sp.bonusWeeksHit}×10 ·{" "}
                            <span className="text-amber-200/90 underline decoration-amber-400/60 underline-offset-2">
                              {sp.deadlineLabel}
                            </span>
                          </span>
                          <span className={`font-medium ${outcomeTextClass(sp.outcomeTone)}`}>
                            {sp.outcomeLabel}
                          </span>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>

            {/* 2. Fines & Bonuses */}
            <div className="relative z-10 p-5 sm:p-6">
              <div className="flex flex-wrap items-baseline justify-between gap-3">
                <div>
                  <h2 className="text-sm font-semibold tracking-tight text-white">
                    Fines &amp; bonuses
                  </h2>
                  <p className="mt-0.5 text-xs text-[#8a8f98]">
                    Next settlement on Deadline Day:{" "}
                    <span className="text-amber-200/90 underline decoration-amber-400/60 underline-offset-2">
                      {splitsAndMoney.money.nextDeadlineLabel}
                    </span>
                  </p>
                </div>

                <div className="flex items-center gap-3 text-xs font-medium">
                  <Link href="/challenges" className="text-[#d0d6e0] hover:text-white">
                    Challenges →
                  </Link>
                  <Link href="/pot" className="text-[#d0d6e0] hover:text-white">
                    Club pot →
                  </Link>
                </div>
              </div>

              {/* 4-Column Money Strip */}
              <div className="mt-4 grid grid-cols-2 gap-4 border-y border-white/[0.06] py-4 sm:grid-cols-4">
                <div>
                  <div className="text-xs text-[#8a8f98]">Net balance</div>
                  <div
                    className={`mt-1 text-2xl font-semibold tracking-tight tabular-nums ${
                      splitsAndMoney.money.netBalanceInr > 0
                        ? "text-emerald-400"
                        : splitsAndMoney.money.netBalanceInr < 0
                        ? "text-rose-400"
                        : "text-white"
                    }`}
                  >
                    {splitsAndMoney.money.netBalanceInr > 0
                      ? "+"
                      : splitsAndMoney.money.netBalanceInr < 0
                      ? "−"
                      : ""}
                    ₹{Math.abs(splitsAndMoney.money.netBalanceInr).toLocaleString("en-IN")}
                  </div>
                </div>

                <div>
                  <div className="text-xs text-[#8a8f98]">Bonuses earned</div>
                  <div className="mt-1 text-xl font-semibold tabular-nums text-emerald-400">
                    +₹{splitsAndMoney.money.bonusesEarnedInr.toLocaleString("en-IN")}
                  </div>
                </div>

                <div>
                  <div className="text-xs text-[#8a8f98]">Zero-week fines</div>
                  <div
                    className={`mt-1 text-xl font-semibold tabular-nums ${
                      splitsAndMoney.money.zeroWeekFinesInr > 0 ? "text-rose-400" : "text-white"
                    }`}
                  >
                    ₹{splitsAndMoney.money.zeroWeekFinesInr.toLocaleString("en-IN")}
                  </div>
                  <div className="text-[11px] text-[#62666d] tabular-nums">
                    {splitsAndMoney.money.zeroWeekPairsCount} back-to-back zero{" "}
                    {splitsAndMoney.money.zeroWeekPairsCount === 1 ? "pair" : "pairs"} (₹250 each)
                  </div>
                </div>

                <div>
                  <div className="text-xs text-[#8a8f98]">Relegation fines</div>
                  <div
                    className={`mt-1 text-xl font-semibold tabular-nums ${
                      splitsAndMoney.money.relegationFinesInr > 0 ? "text-rose-400" : "text-white"
                    }`}
                  >
                    ₹{splitsAndMoney.money.relegationFinesInr.toLocaleString("en-IN")}
                  </div>
                  <div className="text-[11px] text-[#62666d]">₹250 per relegation</div>
                </div>
              </div>

              {/* Unlocked Bonuses + Next Milestones */}
              <div className="mt-4 grid grid-cols-1 gap-6 lg:grid-cols-2">
                <div>
                  <div className="text-xs font-medium text-[#8a8f98]">Bonuses unlocked</div>
                  {splitsAndMoney.unlockedBonuses.length > 0 ? (
                    <ul className="mt-2.5 space-y-2 text-xs">
                      {splitsAndMoney.unlockedBonuses.map((u, i) => (
                        <li
                          key={`${u.challengeId}-${u.splitId ?? "m"}-${i}`}
                          className="flex items-center justify-between gap-2 text-[#d0d6e0]"
                        >
                          <span>
                            {u.splitId ? (
                              <span className="mr-1.5 font-mono text-[11px] text-[#62666d]">
                                S{u.splitId}
                              </span>
                            ) : null}
                            {u.title}
                          </span>
                          <span className="shrink-0 font-medium tabular-nums text-emerald-400">
                            {u.cashInr > 0 ? `+₹${u.cashInr}` : "Unlocked"}
                          </span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-xs text-[#62666d] leading-relaxed">
                      None yet. Hit your weekly target 4 weeks in a row within a split for +₹150,
                      or finish Top 3 in Premier League for ₹1,000 / ₹750 / ₹500.
                    </p>
                  )}
                </div>

                <div>
                  <div className="text-xs font-medium text-[#8a8f98]">Next targets</div>
                  <div className="mt-2.5 space-y-3">
                    {splitsAndMoney.nextMilestones.map((m) => (
                      <div key={m.id}>
                        <div className="flex items-baseline justify-between gap-2 text-xs tabular-nums">
                          <span className="text-[#d0d6e0]">{m.title}</span>
                          <span className="text-[#8a8f98]">
                            {fmtKm(m.current)} / {fmtKm(m.target)} {m.unit} ·{" "}
                            <span className="text-emerald-400">{m.rewardLabel}</span>
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                          <motion.div
                            initial={reduceMotion ? false : { scaleX: 0 }}
                            animate={{ scaleX: 1 }}
                            transition={{
                              duration: reduceMotion ? 0 : motionTokens.duration.slow,
                              ease: motionTokens.easing.smooth,
                            }}
                            className="h-full origin-left rounded-full"
                            style={{ width: `${m.pct}%`, backgroundColor: accentHex }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* 3. Year-End Pot Check */}
            <div className="relative z-10 grid grid-cols-1 divide-y divide-white/[0.07] text-xs sm:grid-cols-2 sm:divide-x sm:divide-y-0">
              <div className="flex items-center justify-between gap-3 px-5 py-3.5 sm:px-6">
                <span className="text-[#8a8f98]">Base pot (100% yearly target)</span>
                <span
                  className={`font-medium ${
                    runner.completion >= 100 || splitsAndMoney.money.onTrackForBasePot
                      ? "text-emerald-400"
                      : "text-amber-300"
                  }`}
                >
                  {runner.completion >= 100
                    ? "Qualified"
                    : splitsAndMoney.money.onTrackForBasePot
                    ? "On pace"
                    : "Behind pace"}
                </span>
              </div>

              <div className="flex items-center justify-between gap-3 px-5 py-3.5 sm:px-6">
                <span className="text-[#8a8f98]">
                  Premier League podium (₹1k/₹750/₹500 split · 50/30/20% year-end)
                </span>
                <span
                  className="font-medium"
                  style={{
                    color: splitsAndMoney.money.podiumEligibleDivision ? "#d4af37" : "#8a8f98",
                  }}
                >
                  {splitsAndMoney.money.podiumEligibleDivision
                    ? "In Premier League"
                    : "Finish Split 3 in Premier League"}
                </span>
              </div>
            </div>
          </SpotlightSurface>
          </motion.div>
        )}
        </AnimatePresence>
      </div>

      {/* Desktop-only Floating Music Pill (mobile uses AudioRoot's global pill) */}
      <div className="pointer-events-none fixed bottom-6 right-6 z-[90] hidden sm:block">
        <div className="pointer-events-auto rounded-full border border-white/10 bg-black/70 p-1 shadow-2xl backdrop-blur-xl transition-colors hover:border-white/20">
          <NowPlaying />
        </div>
      </div>
    </main>
  );
}
