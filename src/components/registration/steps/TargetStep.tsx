"use client";

import type { FormEvent } from "react";
import StepHeading from "../StepHeading";
import {
  LEAGUE_1_BONUS_FLOOR_KM,
  MAX_PLEDGE_KM,
  MIN_PLEDGE_KM,
  WEEKLY_BONUS_POINTS,
} from "@/lib/registration";

const PRESETS = [800, 1000, 1200, 1500, 2000];
const STEP_KM = 50;

export default function TargetStep({
  pledge,
  setPledge,
  onBack,
  onContinue,
  focusOnMount,
}: {
  pledge: string;
  setPledge: (v: string) => void;
  onBack: () => void;
  onContinue: () => void;
  focusOnMount: boolean;
}) {
  const value = parseInt(pledge, 10) || 0;
  const valid = value >= MIN_PLEDGE_KM && value <= MAX_PLEDGE_KM;

  const adjust = (delta: number) => {
    const current = parseInt(pledge, 10) || MIN_PLEDGE_KM;
    const next = Math.max(MIN_PLEDGE_KM, Math.min(MAX_PLEDGE_KM, current + delta));
    setPledge(String(next));
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (valid) onContinue();
  };

  return (
    <form onSubmit={submit} noValidate>
      <StepHeading eyebrow="02 / Target" focusOnMount={focusOnMount}>
        Yearly <span className="reg-accent">target</span>
      </StepHeading>

      <label htmlFor="reg-target" className="reg-label mb-3 block">
        Yearly target (km)
      </label>

      <div className="mx-auto flex max-w-xl items-end gap-3 sm:gap-4">
        <button
          type="button"
          className="reg-key"
          onClick={() => adjust(-STEP_KM)}
          disabled={value <= MIN_PLEDGE_KM}
          aria-label={`Decrease target by ${STEP_KM} km`}
        >
          −<small>{STEP_KM}</small>
        </button>

        <input
          id="reg-target"
          name="target"
          type="text"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete="off"
          value={pledge}
          onChange={(e) => {
            const digits = e.target.value.replace(/[^0-9]/g, "");
            if (digits.length <= 5) setPledge(digits);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowUp") {
              e.preventDefault();
              adjust(STEP_KM);
            }
            if (e.key === "ArrowDown") {
              e.preventDefault();
              adjust(-STEP_KM);
            }
          }}
          aria-invalid={!valid}
          aria-describedby={valid ? "reg-target-hint" : "reg-target-hint reg-target-error"}
          className="reg-numeral"
          autoFocus={!focusOnMount}
        />

        <button
          type="button"
          className="reg-key"
          onClick={() => adjust(STEP_KM)}
          disabled={value >= MAX_PLEDGE_KM}
          aria-label={`Increase target by ${STEP_KM} km`}
        >
          +<small>{STEP_KM}</small>
        </button>
      </div>

      <p id="reg-target-hint" className="reg-copy mt-3">
        Minimum {MIN_PLEDGE_KM} km. Locked after Friday, 15 January 2027.
      </p>
      {!valid ? (
        <p id="reg-target-error" className="mt-2 font-mono text-xs font-semibold text-[var(--reg-signal)]">
          Enter a target between {MIN_PLEDGE_KM} and {MAX_PLEDGE_KM} km.
        </p>
      ) : null}

      <div className="mt-6 flex flex-wrap justify-center gap-2" role="group" aria-label="Common targets">
        {PRESETS.map((p) => (
          <button
            key={p}
            type="button"
            className="reg-chip"
            aria-pressed={value === p}
            onClick={() => setPledge(String(p))}
          >
            {p.toLocaleString("en-IN")} km
          </button>
        ))}
      </div>

      <dl className="reg-grid mx-auto mt-8 max-w-md grid-cols-2 text-center">
        <div className="px-4 py-3.5">
          <dt className="reg-label">Weekly</dt>
          <dd className="reg-scoreboard mt-1 text-2xl font-black">
            {(value / 52).toFixed(1)} <span className="reg-muted font-mono text-xs font-normal">km</span>
          </dd>
        </div>
        <div className="px-4 py-3.5">
          <dt className="reg-label">Monthly</dt>
          <dd className="reg-scoreboard mt-1 text-2xl font-black">
            {(value / 12).toFixed(1)} <span className="reg-muted font-mono text-xs font-normal">km</span>
          </dd>
        </div>
        <div className="col-span-2 px-4 py-2.5 text-center">
          <p className="reg-label text-[10px]">
            Sunday bonus: hit {(value / 52).toFixed(1)} km/wk for +{WEEKLY_BONUS_POINTS} split pts ({LEAGUE_1_BONUS_FLOOR_KM} km/wk floor in Premier League)
          </p>
        </div>
      </dl>

      <div className="mt-10 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={onBack} className="reg-btn reg-btn-ghost">
          Back
        </button>
        <button type="submit" disabled={!valid} className="reg-btn reg-btn-primary">
          Continue
        </button>
      </div>
    </form>
  );
}

