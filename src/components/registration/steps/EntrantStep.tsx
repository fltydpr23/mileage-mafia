"use client";

import type { FormEvent } from "react";
import StepHeading from "../StepHeading";

export default function EntrantStep({
  name,
  setName,
  isVeteran,
  setIsVeteran,
  pb5k,
  setPb5k,
  pb10k,
  setPb10k,
  onContinue,
  focusOnMount,
}: {
  name: string;
  setName: (v: string) => void;
  isVeteran: boolean | null;
  setIsVeteran: (v: boolean) => void;
  pb5k: string;
  setPb5k: (v: string) => void;
  pb10k: string;
  setPb10k: (v: string) => void;
  onContinue: () => void;
  focusOnMount: boolean;
}) {
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (name.trim() && isVeteran !== null) onContinue();
  };

  return (
    <form onSubmit={submit} noValidate>
      <StepHeading eyebrow="01 / Entrant" focusOnMount={focusOnMount}>
        2027 <span className="reg-accent">entry</span>
      </StepHeading>

      <div className="mx-auto max-w-md space-y-6">
        <div>
          <label htmlFor="reg-name" className="reg-label mb-2.5 block">
            Name on the leaderboard
          </label>
          <input
            id="reg-name"
            name="name"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={40}
            autoComplete="nickname"
            enterKeyHint="next"
            placeholder="e.g. Adhi"
            aria-describedby="reg-name-hint"
            className="reg-input block"
            autoFocus={!focusOnMount}
          />
          <p id="reg-name-hint" className="reg-copy mt-2.5">
            This is how you'll appear all year across telemetry and leaderboards.
          </p>
        </div>

        <div>
          <label className="reg-label mb-2.5 block">
            Have you participated in Mileage Mafia before?
          </label>
          <div className="grid grid-cols-2 gap-3" role="radiogroup" aria-label="Participation history">
            <button
              type="button"
              role="radio"
              aria-checked={isVeteran === true}
              onClick={() => setIsVeteran(true)}
              className={`flex min-h-[54px] flex-col items-center justify-center border px-4 py-3 transition-colors ${
                isVeteran === true
                  ? "border-[var(--reg-accent)] bg-[var(--reg-surface)] text-[var(--reg-fg)] shadow-[inset_0_0_0_1px_var(--reg-accent)]"
                  : "border-[var(--reg-line)] bg-transparent text-[var(--reg-muted)] hover:border-[var(--reg-field)] hover:text-[var(--reg-fg)]"
              }`}
            >
              <span className="font-bold uppercase tracking-[0.08em] text-xs">Yes · Veteran</span>
              <span className="text-[10px] opacity-70">Returning runner</span>
            </button>

            <button
              type="button"
              role="radio"
              aria-checked={isVeteran === false}
              onClick={() => setIsVeteran(false)}
              className={`flex min-h-[54px] flex-col items-center justify-center border px-4 py-3 transition-colors ${
                isVeteran === false
                  ? "border-[var(--reg-accent)] bg-[var(--reg-surface)] text-[var(--reg-fg)] shadow-[inset_0_0_0_1px_var(--reg-accent)]"
                  : "border-[var(--reg-line)] bg-transparent text-[var(--reg-muted)] hover:border-[var(--reg-field)] hover:text-[var(--reg-fg)]"
              }`}
            >
              <span className="font-bold uppercase tracking-[0.08em] text-xs">No · Debutant</span>
              <span className="text-[10px] opacity-70">First season</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 pt-1">
          <div>
            <label htmlFor="reg-pb5k" className="reg-label mb-2 block">
              5K PB <span className="opacity-60">(optional)</span>
            </label>
            <input
              id="reg-pb5k"
              name="pb5k"
              type="text"
              value={pb5k}
              onChange={(e) => setPb5k(e.target.value)}
              maxLength={16}
              placeholder="e.g. 24:30"
              className="reg-input reg-num block"
            />
          </div>
          <div>
            <label htmlFor="reg-pb10k" className="reg-label mb-2 block">
              10K PB <span className="opacity-60">(optional)</span>
            </label>
            <input
              id="reg-pb10k"
              name="pb10k"
              type="text"
              value={pb10k}
              onChange={(e) => setPb10k(e.target.value)}
              maxLength={16}
              placeholder="e.g. 51:00"
              className="reg-input reg-num block"
            />
          </div>
        </div>
      </div>

      <div className="mt-10 flex justify-center">
        <button
          type="submit"
          disabled={!name.trim() || isVeteran === null}
          className="reg-btn reg-btn-primary"
        >
          Continue
        </button>
      </div>
    </form>
  );
}

