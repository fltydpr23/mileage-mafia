"use client";

import React, { useEffect, useMemo, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { springs } from "@/lib/motion-tokens";
import type { Runner2026Record } from "@/lib/snapshot2026";
import { KineticWords } from "../KineticWords";
import { getRunnerAura } from "../runnerAura";

const MONTH_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

export default function Beat5RaceReplay({
  runners,
  effectiveWeek,
  onRunnerFocus,
  onAdvance,
}: {
  runners: Runner2026Record[];
  effectiveWeek: number;
  onRunnerFocus: (runnerId: string | null) => void;
  onAdvance: () => void;
}) {
  const reduceMotion = useReducedMotion();
  const [week, setWeek] = useState<number>(reduceMotion ? effectiveWeek : 1);
  const [playing, setPlaying] = useState<boolean>(!reduceMotion);

  useEffect(() => {
    if (!playing || reduceMotion) return;
    const timer = window.setInterval(() => {
      setWeek((prev) => {
        if (prev >= effectiveWeek) {
          setPlaying(false);
          return effectiveWeek;
        }
        return prev + 1;
      });
    }, 105);
    return () => window.clearInterval(timer);
  }, [playing, effectiveWeek, reduceMotion]);

  const monthTag =
    MONTH_SHORT[
      Math.min(11, Math.max(0, Math.floor(((week - 1) / 52) * 12)))
    ];

  const top6AtWeek = useMemo(() => {
    return [...runners]
      .map((r) => ({
        runner: r,
        kmNow: r.cumulativeKms[week - 1] ?? 0,
      }))
      .sort((a, b) => b.kmNow - a.kmNow)
      .slice(0, 6);
  }, [runners, week]);

  const leader = top6AtWeek[0]?.runner;
  const leaderKm = Math.max(20, top6AtWeek[0]?.kmNow ?? 20);

  // Shift background dynamically to whoever holds #1 at the current week!
  useEffect(() => {
    if (leader) onRunnerFocus(leader.id);
  }, [leader, onRunnerFocus]);

  const handleTogglePlay = () => {
    if (playing) {
      setPlaying(false);
    } else {
      if (week >= effectiveWeek) setWeek(1);
      setPlaying(true);
    }
  };

  return (
    <div className="flex h-full w-full flex-col justify-between px-4 py-4 sm:px-8 sm:py-6">
      <div className="flex items-center justify-between px-1 text-[11px] font-medium tracking-[0.16em] text-white/55 uppercase">
        <span>52-Week Replay</span>
        <span className="mm-liquid-pill rounded-full px-3 py-0.5 text-white tabular-nums">
          {monthTag} · Week {String(week).padStart(2, "0")}
        </span>
      </div>

      <div className="mx-auto my-auto flex w-full max-w-lg flex-col">
        <div className="flex items-end justify-between gap-3">
          <div>
            <KineticWords
              as="h2"
              delay={0.05}
              stagger={0.07}
              className="mm-wrapped-serif text-4xl leading-none text-white sm:text-5xl"
              segments={[
                { text: "How the year" },
                { text: "unfolded.", italic: true },
              ]}
            />
            <p className="mt-1.5 text-xs text-white/60 sm:text-sm">
              Cumulative distance race from January to December
            </p>
          </div>

          <button
            type="button"
            onClick={handleTogglePlay}
            className="mm-liquid-pill inline-flex min-h-[38px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold text-white transition-transform duration-150 active:scale-[0.96]"
          >
            <span>
              {playing ? "❚❚ Pause" : week >= effectiveWeek ? "↻ Replay" : "▶ Play"}
            </span>
          </button>
        </div>

        {/* Liquid Glass Overtake Tower */}
        <div className="mm-liquid-glass mt-5 space-y-3 rounded-[26px] p-4 sm:p-5">
          {top6AtWeek.map((entry, idx) => {
            const ratio = Math.max(0.06, Math.min(1, entry.kmNow / leaderKm));
            const barHex = getRunnerAura(entry.runner.id).accentHex;

            return (
              <motion.div
                key={entry.runner.id}
                layout={reduceMotion ? false : "position"}
                transition={springs.snappy}
                className="flex items-center gap-3"
              >
                <span className="mm-wrapped-serif italic w-4 shrink-0 text-base text-white/60 tabular-nums">
                  {idx + 1}
                </span>

                <div className="min-w-0 flex-1">
                  <div className="mb-1 flex items-baseline justify-between gap-2">
                    <span className="truncate text-sm font-semibold tracking-tight text-white">
                      {entry.runner.name}
                    </span>
                    <span className="shrink-0 text-xs font-bold text-white tabular-nums">
                      {Math.round(entry.kmNow).toLocaleString("en-IN")}{" "}
                      <span className="font-normal text-white/50">km</span>
                    </span>
                  </div>

                  <div className="h-2 w-full overflow-hidden rounded-full bg-white/[0.08]">
                    <div
                      style={{
                        transform: `scaleX(${ratio})`,
                        transformOrigin: "left center",
                        backgroundColor: barHex,
                        boxShadow: `0 0 14px ${barHex}80`,
                      }}
                      className="h-full w-full rounded-full transition-transform duration-100 ease-linear"
                    />
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Liquid Glass Week Scrubber */}
        <div className="mm-liquid-glass mt-3.5 rounded-[20px] px-4 py-3">
          <div className="mb-1 flex items-center justify-between text-[11px] font-medium text-white/55">
            <span>Jan</span>
            <span>Drag to scrub week</span>
            <span>Dec</span>
          </div>
          <input
            type="range"
            min={1}
            max={effectiveWeek}
            value={week}
            aria-label="Scrub 2026 week"
            onChange={(e) => {
              setPlaying(false);
              setWeek(Number(e.target.value));
            }}
            className="h-6 w-full cursor-pointer accent-white"
          />
        </div>
      </div>

      <div className="flex justify-center">
        <button
          type="button"
          onClick={onAdvance}
          className="mm-liquid-pill inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full px-6 py-2 text-xs font-semibold tracking-wide text-white transition-transform duration-150 active:scale-[0.96]"
        >
          <span>2026 Standings</span>
          <span aria-hidden="true">→</span>
        </button>
      </div>
    </div>
  );
}
