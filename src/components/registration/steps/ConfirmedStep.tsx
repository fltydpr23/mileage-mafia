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

  return (
    <div>
      <StepHeading eyebrow="05 / Confirmed" focusOnMount={focusOnMount}>
        Entry <span className="reg-accent">received</span>
      </StepHeading>

      <p className="reg-copy mb-8">
        We'll confirm your payment and lock you onto the Season 3 starting grid.
      </p>

      {/* The page's one celebratory moment: triggered by submit, never on load */}
      <motion.article
        aria-label="Your entry"
        initial={reduce ? false : { clipPath: "inset(0 0 100% 0)" }}
        animate={{ clipPath: "inset(0 0 0% 0)" }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="mx-auto mb-10 max-w-xl border border-[var(--reg-line)] border-t-2 border-t-[var(--reg-accent)] text-left"
      >
        <div className="flex items-end justify-between gap-4 px-5 pb-4 pt-5 reg-line-b">
          <div>
            <p className="reg-label">Entry no.</p>
            <p className="reg-scoreboard text-6xl font-black leading-none sm:text-7xl">
              {no}
            </p>
          </div>
          <p className="reg-label text-right">Season 3</p>
        </div>

        <dl className="reg-row-grid grid-cols-2">
          <div className="p-5">
            <dt className="reg-label">Runner</dt>
            <dd className="mt-1 break-words text-lg font-bold uppercase">{entry.name}</dd>
          </div>
          <div className="p-5">
            <dt className="reg-label">Yearly target</dt>
            <dd className="reg-num mt-1 text-lg font-bold">{entry.pledgeKm} km</dd>
          </div>
          <div className="p-5">
            <dt className="reg-label">Weekly</dt>
            <dd className="reg-num mt-1 text-lg font-bold">{entry.weeklyTarget} km</dd>
          </div>
          <div className="p-5">
            <dt className="reg-label">Payment</dt>
            <dd className="mt-1 text-lg font-bold">Awaiting confirmation</dd>
          </div>
          <div className="col-span-2 p-5">
            <dt className="reg-label">Submitted</dt>
            <dd className="reg-num mt-1 text-sm font-bold">{entry.timestamp} IST</dd>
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

