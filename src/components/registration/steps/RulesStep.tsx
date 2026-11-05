"use client";

import StepHeading from "../StepHeading";
import { RULES, formatClosingDate } from "@/lib/registration";

export default function RulesStep({
  accepted,
  toggle,
  onBack,
  onContinue,
  focusOnMount,
}: {
  accepted: boolean[];
  toggle: (i: number) => void;
  serverNow?: number;
  onBack: () => void;
  onContinue: () => void;
  focusOnMount: boolean;
}) {
  const count = accepted.filter(Boolean).length;
  const all = count === RULES.length;

  return (
    <div>
      <StepHeading eyebrow="03 / Rules" focusOnMount={focusOnMount}>
        Ground <span className="reg-accent">rules</span>
      </StepHeading>

      <p className="reg-copy mb-6">
        Read each rule and tick it so everyone starts on the same page.
      </p>

      <div className="mx-auto mb-6 max-w-2xl border border-[var(--reg-accent)] bg-[var(--reg-surface)] px-4 py-3">
        <p className="text-xs font-bold uppercase tracking-[0.06em] sm:text-sm">
          Registration closes {formatClosingDate()}
        </p>
      </div>

      <ul className="reg-grid reg-rules mx-auto max-w-2xl">
        {RULES.map((rule, i) => {
          const showCategory = i === 0 || RULES[i - 1].category !== rule.category;
          return (
            <li key={rule.title}>
              {showCategory ? (
                <div className="reg-scan reg-line-b px-4 py-2">
                  <span className="reg-label font-bold text-[var(--reg-accent)]">[ {rule.category} ]</span>
                </div>
              ) : null}
              <label className="flex min-h-[64px] cursor-pointer items-start gap-4 p-4 transition-colors hover:bg-[var(--reg-elevated)]">
                <input
                  type="checkbox"
                  className="peer sr-only"
                  checked={accepted[i] ?? false}
                  onChange={() => toggle(i)}
                />
                <span
                  aria-hidden="true"
                  className={`mt-0.5 flex h-5 w-5 flex-none items-center justify-center border text-xs font-bold peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--reg-accent)] ${
                    accepted[i]
                      ? "border-[var(--reg-accent)] bg-[var(--reg-accent)] text-[#111210]"
                      : "border-[var(--reg-field)]"
                  }`}
                >
                  {accepted[i] ? "✓" : ""}
                </span>
                <span className="flex flex-col gap-1">
                  <span className="reg-num text-sm font-bold uppercase tracking-[0.06em]">
                    {String(i + 1).padStart(2, "0")} {rule.title}
                  </span>
                  <span className="reg-copy">{rule.desc}</span>
                </span>
              </label>
            </li>
          );
        })}
      </ul>

      <p className="reg-label reg-num mt-4">
        {count} of {RULES.length} accepted
      </p>

      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={onBack} className="reg-btn reg-btn-ghost">
          Back
        </button>
        <button type="button" onClick={onContinue} disabled={!all} className="reg-btn reg-btn-primary">
          Continue
        </button>
      </div>
    </div>
  );
}

