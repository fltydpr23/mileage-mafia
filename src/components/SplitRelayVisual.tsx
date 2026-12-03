"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { AUDIT_DATES, WEEKLY_BONUS_POINTS } from "@/lib/registration";

/**
 * Split Points explainer.
 * - No autoplay: opens on the finished result.
 * - One scrubber (t = 0..4) drives everything, so it can be dragged forward/back.
 * - "Distance / + Bonus" switch shows the twist: Binge runs more km, Consistent still wins.
 */

const EXAMPLE_YEARLY_KM = 800;
const TARGET_KM = Math.round((EXAMPLE_YEARLY_KM / 52) * 10) / 10; // 15.4
const MAX_SCALE = 110;
const r1 = (n: number) => Math.round(n * 10) / 10;
const fmt = (n: number) => String(r1(n));
const REPLAY_MS = 5600;

interface Runner {
  id: string;
  name: string;
  note: string;
  weeks: readonly number[];
}

const RUNNERS: readonly Runner[] = [
  { id: "consistent", name: "Consistent", note: `${TARGET_KM} km every week`, weeks: [TARGET_KM, TARGET_KM, TARGET_KM, TARGET_KM] },
  { id: "binge", name: "Binge & Zero", note: "Random bursts, empty weeks", weeks: [40, 0, 30, 0] },
];

const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

function standing(runner: Runner, t: number) {
  let km = 0;
  let bonuses = 0;
  const weeks = runner.weeks.map((wKm, i) => {
    const shown = wKm * clamp01(t - i);
    const hit = wKm >= TARGET_KM && shown >= TARGET_KM;
    km += Math.floor(shown + 1e-9);
    if (hit) bonuses += 1;
    return { shown, hit, wKm, pts: Math.floor(shown + 1e-9) };
  });
  return { weeks, km, bonuses };
}

function Ring({ shown, hit, started }: { shown: number; hit: boolean; started: boolean }) {
  const r = 17;
  const c = 2 * Math.PI * r;
  const pct = clamp01(shown / TARGET_KM);
  return (
    <div className="relative h-11 w-11 sm:h-12 sm:w-12">
      <svg viewBox="0 0 44 44" className="h-full w-full -rotate-90">
        <circle cx="22" cy="22" r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="4" />
        <circle
          cx="22"
          cy="22"
          r={r}
          fill="none"
          stroke={hit ? "#34d399" : "rgba(255,255,255,0.85)"}
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - pct)}
          style={{ opacity: started ? 1 : 0, transition: "stroke 200ms ease-out" }}
        />
      </svg>
      <span
        className={`absolute inset-0 flex items-center justify-center text-[11px] font-semibold tabular-nums ${
          started ? "text-white" : "text-neutral-600"
        }`}
      >
        {started ? fmt(shown) : "–"}
      </span>
    </div>
  );
}

export default function SplitRelayVisual({ embedded = false }: { embedded?: boolean } = {}) {
  const reduce = useReducedMotion();
  const [t, setT] = useState(4);
  const [withBonus, setWithBonus] = useState(true);
  const [smooth, setSmooth] = useState(false);
  const raf = useRef<number | null>(null);
  const smoothTimer = useRef<number | null>(null);

  const stop = useCallback(() => {
    if (raf.current !== null) {
      cancelAnimationFrame(raf.current);
      raf.current = null;
    }
  }, []);

  useEffect(
    () => () => {
      stop();
      if (smoothTimer.current !== null) window.clearTimeout(smoothTimer.current);
    },
    [stop]
  );

  const replay = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    stop();
    setWithBonus(true);
    if (reduce) {
      setT(4);
      return;
    }
    setT(0);
    const start = performance.now();
    const tick = (now: number) => {
      const p = clamp01((now - start) / REPLAY_MS);
      setT(p * 4);
      if (p < 1) raf.current = requestAnimationFrame(tick);
      else raf.current = null;
    };
    raf.current = requestAnimationFrame(tick);
  };

  const jumpTo = (e: React.MouseEvent, value: number) => {
    e.preventDefault();
    e.stopPropagation();
    stop();
    setT(value);
  };

  const toggleBonus = (e: React.MouseEvent, value: boolean) => {
    e.preventDefault();
    e.stopPropagation();
    if (value === withBonus) return;
    stop();
    setSmooth(true);
    setWithBonus(value);
    if (smoothTimer.current !== null) window.clearTimeout(smoothTimer.current);
    smoothTimer.current = window.setTimeout(() => setSmooth(false), 700);
  };

  const data = RUNNERS.map((runner) => {
    const s = standing(runner, t);
    const km = r1(s.km);
    const bonusPts = s.bonuses * WEEKLY_BONUS_POINTS;
    const total = r1(km + (withBonus ? bonusPts : 0));
    return { runner, ...s, km, bonusPts, total };
  });

  const [a, b] = data;
  const leader = a.total === b.total ? null : a.total > b.total ? a : b;
  const trailer = leader === a ? b : a;
  const caption =
    t < 0.05
      ? "Drag the slider or press Replay."
      : leader
      ? withBonus
        ? `${leader.runner.name} leads ${fmt(leader.total)} to ${fmt(trailer.total)} points.`
        : `${leader.runner.name} is ahead on distance alone, ${fmt(leader.km)} km to ${fmt(trailer.km)} km.`
      : "Level so far.";
  const twist = t >= 3.99 && !withBonus ? "Now switch on bonuses." : t >= 3.99 && withBonus ? "Fewer kilometers, more points. Consistency is the only thing the Mafia respects." : "";

  const barTransition = smooth ? "width 520ms cubic-bezier(0.2,0,0,1)" : "none";

  return (
    <div
      className={
        embedded
          ? "text-left bg-[#0c0c0e] p-4 sm:p-6"
          : "text-left rounded-2xl border border-white/[0.08] bg-[#0c0c0e] p-4 sm:p-6"
      }
      aria-label={`How Split Points work: with an 800 km yearly target your weekly target is ${TARGET_KM} km. 1 km is 1 point, plus 10 bonus points each week you hit it`}
    >
      {/* Rule */}
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-2">
        <p className="text-[15px] sm:text-base font-semibold tracking-tight text-white">
          1 km = 1 point.{" "}
          <span className="text-neutral-400 font-medium">
            Hit your weekly target, get{" "}
            <span className="text-emerald-300">+{WEEKLY_BONUS_POINTS}</span>.
          </span>
          <span className="mt-1 block text-xs font-normal text-neutral-500">
            Example: a yearly target of {EXAMPLE_YEARLY_KM} km is {TARGET_KM} km a week.
          </span>
        </p>
        <button
          type="button"
          onClick={replay}
          className="shrink-0 min-h-[36px] rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-neutral-200 transition-[background-color,transform] duration-150 hover:bg-white/[0.08] active:scale-[0.96]"
        >
          Replay
        </button>
      </div>

      {/* Rounding rule */}
      <p className="mt-3 rounded-lg border border-white/[0.08] bg-white/[0.03] px-3 py-2 text-xs text-neutral-300">
        <span className="font-semibold text-white">Rounded down, always.</span> Run 14.7 km in a week and it
        counts as <span className="font-semibold text-white tabular-nums">14 pts</span>. Whole points only.
      </p>

      {/* Rings */}
      <div className="mt-5 space-y-4">
        {data.map(({ runner, weeks }) => (
          <div key={runner.id} className="grid grid-cols-1 sm:grid-cols-[132px_1fr] sm:items-center gap-2 sm:gap-4">
            <div>
              <div className="text-sm font-semibold text-white tracking-tight">{runner.name}</div>
              <div className="text-xs text-neutral-500">{runner.note}</div>
            </div>
            <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
              {weeks.map((w, i) => (
                <div key={i} className="flex flex-col items-center gap-1 sm:gap-1.5">
                  <Ring shown={w.shown} hit={w.hit} started={t > i + 0.001 || t >= 3.999} />
                  <span className="text-[10px] leading-tight tabular-nums text-neutral-500">
                    {t > i + 0.001 || t >= 3.999 ? `${w.pts} pts` : "\u00A0"}
                  </span>
                  <span
                    className="text-[11px] font-semibold tabular-nums text-emerald-300"
                    style={{
                      opacity: w.hit ? 1 : 0,
                      transform: w.hit ? "translateY(0) scale(1)" : "translateY(3px) scale(0.9)",
                      transition: "opacity 180ms ease-out, transform 220ms cubic-bezier(0.2,0,0,1)",
                    }}
                  >
                    +{WEEKLY_BONUS_POINTS}
                  </span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Scrubber */}
      <div className="mt-4">
        <div className="py-2">
          <input
            type="range"
            min={0}
            max={400}
            step={1}
            value={Math.round(t * 100)}
            onChange={(e) => {
              stop();
              setT(Number(e.target.value) / 100);
            }}
            aria-label="Scrub through four weeks"
            aria-valuetext={`Week ${Math.min(4, Math.max(1, Math.ceil(t)))} of 4`}
            className="split-scrub block w-full"
            style={{
              background: `linear-gradient(to right, rgba(255,255,255,0.85) ${t * 25}%, rgba(255,255,255,0.1) ${t * 25}%)`,
            }}
          />
        </div>
        <div className="grid grid-cols-4 text-center">
          {[1, 2, 3, 4].map((wk) => (
            <button
              key={wk}
              type="button"
              onClick={(e) => jumpTo(e, wk)}
              className={`min-h-[36px] py-1.5 text-[11px] font-medium tabular-nums transition-colors duration-150 ${
                Math.ceil(t - 0.0001) === wk ? "text-white" : "text-neutral-500 hover:text-neutral-300"
              }`}
            >
              Week {wk}
            </button>
          ))}
        </div>
      </div>

      {/* Totals */}
      <div className="mt-5 border-t border-white/[0.06] pt-4">
        <div className="flex items-center justify-between gap-3">
          <div
            className="inline-flex rounded-lg border border-white/[0.08] bg-white/[0.03] p-0.5"
            role="group"
            aria-label="Scoring view"
          >
            {[
              { label: "Distance only", value: false },
              { label: "+ Bonuses", value: true },
            ].map((opt) => (
              <button
                key={opt.label}
                type="button"
                aria-pressed={withBonus === opt.value}
                onClick={(e) => toggleBonus(e, opt.value)}
                className={`min-h-[34px] rounded-md px-3 py-1.5 text-xs font-medium transition-[background-color,color] duration-150 ${
                  withBonus === opt.value ? "bg-white/[0.12] text-white" : "text-neutral-400 hover:text-neutral-200"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 space-y-3">
          {data.map(({ runner, km, bonusPts, total }) => (
            <div key={runner.id}>
              <div className="mb-1.5 flex items-baseline justify-between">
                <span className="text-xs text-neutral-400">{runner.name}</span>
                <span className="text-sm tabular-nums text-neutral-400">
                  <span className="text-2xl font-semibold tracking-tight text-white">{fmt(total)}</span> pts
                </span>
              </div>
              <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-white/[0.06]">
                <div
                  className="h-full bg-neutral-300"
                  style={{ width: `${(km / MAX_SCALE) * 100}%`, transition: smooth ? barTransition : "none" }}
                />
                <div
                  className="h-full bg-emerald-400"
                  style={{
                    width: withBonus ? `${(bonusPts / MAX_SCALE) * 100}%` : "0%",
                    transition: barTransition,
                  }}
                />
              </div>
              <div className="mt-1 text-[11px] tabular-nums text-neutral-500">
                {fmt(km)} km{withBonus && bonusPts > 0 ? ` + ${bonusPts} bonus` : ""}
              </div>
            </div>
          ))}
        </div>

        <p className="mt-4 min-h-[2.5rem] text-sm text-neutral-200" aria-live="polite">
          {caption}{" "}
          {twist && <span className="text-neutral-400">{twist}</span>}
        </p>
      </div>

      <p className="mt-3 border-t border-white/[0.06] pt-3 text-[11px] text-neutral-500">
        Points reset each split on Deadline Day:{" "}
        {AUDIT_DATES.map((d, i) => (
          <React.Fragment key={d}>
            <span className="text-amber-200 underline decoration-amber-400/70 underline-offset-2">{d}</span>
            {i < AUDIT_DATES.length - 1 ? ", " : ". "}
          </React.Fragment>
        ))}
        Yearly km never resets.
      </p>

      <style>{`
        .split-scrub{-webkit-appearance:none;appearance:none;height:5px;border-radius:999px;outline:none;cursor:pointer;touch-action:none}
        .split-scrub::-webkit-slider-thumb{-webkit-appearance:none;appearance:none;width:22px;height:22px;border-radius:50%;background:#fff;border:0;box-shadow:0 1px 4px rgba(0,0,0,.5),0 0 0 1px rgba(0,0,0,.2);transition:transform 150ms cubic-bezier(.2,0,0,1)}
        .split-scrub:active::-webkit-slider-thumb{transform:scale(1.12)}
        .split-scrub::-moz-range-thumb{width:22px;height:22px;border-radius:50%;background:#fff;border:0;box-shadow:0 1px 4px rgba(0,0,0,.5)}
        .split-scrub:focus-visible{outline:2px solid rgba(255,255,255,.5);outline-offset:6px}
      `}</style>
    </div>
  );
}
