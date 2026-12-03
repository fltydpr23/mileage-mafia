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
        Read every clause and check it off so the whole starting grid runs under the same terms.
      </p>

      <div className="mx-auto mb-6 flex max-w-2xl items-center justify-between gap-3 border border-[var(--reg-field)] bg-[var(--reg-surface)] px-4 py-3 text-left">
        <span className="reg-label text-[10px] text-[var(--reg-fg)]">Cutoff</span>
        <p className="font-mono text-xs font-semibold uppercase tracking-[0.08em] text-[var(--reg-fg)]">
          Closes {formatClosingDate()}
        </p>
      </div>

      <ul className="reg-grid reg-rules mx-auto max-w-2xl">
        {RULES.map((rule, i) => {
          const showCategory = i === 0 || RULES[i - 1].category !== rule.category;
          return (
            <li key={rule.title}>
              {showCategory ? (
                <div className="reg-bar reg-line-b px-4 py-2.5">
                  <span className="reg-label text-[10px] font-bold text-[var(--reg-fg)]">
                    // {rule.category}
                  </span>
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
                  className={`mt-0.5 flex h-5 w-5 flex-none items-center justify-center border font-mono text-xs font-bold peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--reg-fg)] ${
                    accepted[i]
                      ? "border-[var(--reg-fg)] bg-[var(--reg-fg)] text-[var(--reg-bg)]"
                      : "border-[var(--reg-field)] bg-transparent"
                  }`}
                >
                  {accepted[i] ? "✓" : ""}
                </span>
                <span className="flex flex-col gap-1">
                  <span className="font-mono text-xs font-bold uppercase tracking-[0.08em] text-[var(--reg-fg)] sm:text-sm">
                    {String(i + 1).padStart(2, "0")} · {rule.title}
                  </span>
                  <span className="reg-copy text-[13px]">{rule.desc}</span>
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
