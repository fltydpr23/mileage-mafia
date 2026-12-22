"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import StepHeading from "../StepHeading";
import WaitingRoom from "../WaitingRoom";

export type EntryResult = {
  entryNo: number | null;
  name: string;
  pledgeKm: number;
  weeklyTarget: number;
  timestamp: string;
  pb5k?: string | null;
  pb10k?: string | null;
  seed2026?: number | null;
  openingTier?: "LEAGUE_1" | "SUB_LEAGUE";
};

export default function ConfirmedStep({
  entry,
  focusOnMount,
}: {
  entry: EntryResult;
  focusOnMount: boolean;
}) {
  const reduce = useReducedMotion();
  const no = entry.entryNo != null ? String(entry.entryNo).padStart(3, "0") : "—";
  const hasPbs = Boolean(entry.pb5k || entry.pb10k);

  return (
    <div>
      <StepHeading eyebrow="05 / Confirmed" focusOnMount={focusOnMount}>
        Entry <span className="reg-accent">received</span>
      </StepHeading>

      <p className="reg-copy mb-8">
        Your 2027 pledge is recorded. Once payment is verified, your bib is locked onto the Season 03 starting grid.
      </p>

      <motion.article
        aria-label="Your entry"
        initial={reduce ? false : { clipPath: "inset(0 0 100% 0)" }}
        animate={{ clipPath: "inset(0 0 0% 0)" }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="mx-auto mb-10 max-w-xl border border-[var(--reg-line)] border-t-2 border-t-[var(--reg-fg)] text-left"
      >
        <div className="flex items-end justify-between gap-4 px-5 pb-4 pt-5 reg-line-b bg-[var(--reg-surface)]">
          <div>
            <p className="reg-label">Starting Bib</p>
            <p className="reg-scoreboard mt-1 text-6xl font-black leading-none text-[var(--reg-fg)] sm:text-7xl">
              #{no}
            </p>
          </div>
          <div className="text-right">
            <p className="inline-flex items-center gap-2 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-[var(--reg-fg)]">
              <span className="h-1.5 w-1.5 bg-[var(--reg-signal)]" aria-hidden="true" />
              Season 03 // 2027
            </p>
          </div>
        </div>

        <dl className="reg-row-grid grid-cols-2">
          <div className="p-5">
            <dt className="reg-label">Runner</dt>
            <dd className="mt-1 break-words text-lg font-bold uppercase text-[var(--reg-fg)]">{entry.name}</dd>
          </div>
          <div className="p-5">
            <dt className="reg-label">2027 Target</dt>
            <dd className="reg-num mt-1 text-lg font-bold text-[var(--reg-fg)]">
              {entry.pledgeKm.toLocaleString("en-IN")} km
            </dd>
          </div>
          <div className="p-5">
            <dt className="reg-label">Weekly Pace</dt>
            <dd className="reg-num mt-1 text-lg font-bold text-[var(--reg-fg)]">{entry.weeklyTarget} km/wk</dd>
          </div>
          <div className="p-5">
            <dt className="reg-label">Opening Division</dt>
            <dd className="mt-1 font-mono text-xs font-bold uppercase tracking-[0.08em] text-[var(--reg-fg)]">
              {entry.openingTier === "LEAGUE_1"
                ? `Premier League · Seed #${entry.seed2026}`
                : "Challengers League · Opening Grid"}
            </dd>
          </div>
          <div className="col-span-2 p-5">
            <dt className="reg-label">Buy-in Status</dt>
            <dd className="mt-1 text-sm font-semibold text-[var(--reg-fg)]">Pending verification</dd>
          </div>
          {hasPbs ? (
            <div className="col-span-2 p-5">
              <dt className="reg-label">2026 Benchmarks</dt>
              <dd className="reg-num mt-1 text-sm font-semibold text-[var(--reg-fg)]">
                {entry.pb5k ? `'26 5K: ${entry.pb5k}` : ""}
                {entry.pb5k && entry.pb10k ? "  ·  " : ""}
                {entry.pb10k ? `'26 10K: ${entry.pb10k}` : ""}
              </dd>
            </div>
          ) : null}
          <div className="col-span-2 p-5">
            <dt className="reg-label">Filed</dt>
            <dd className="reg-num mt-1 text-xs font-semibold text-[var(--reg-muted)]">{entry.timestamp} IST</dd>
          </div>
        </dl>
      </motion.article>

      <WaitingRoom highlightName={entry.name} />

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/waiting-room" className="reg-btn reg-btn-primary">
          Open waiting room
        </Link>
        <Link href="/leaderboard" className="reg-btn reg-btn-ghost">
          2026 leaderboard
        </Link>
      </div>
    </div>
  );
}
