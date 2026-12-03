"use client";

import React, { useState } from "react";
import StepHeading from "../StepHeading";
import SplitExplainerModal from "@/components/SplitExplainerModal";
import { AUDIT_DATES, RULES, formatClosingDate } from "@/lib/registration";

function renderRuleDesc(desc: string) {
  const parts = desc.split(/(April 30|August 31|December 31)/g);
  return parts.map((part, idx) =>
    part === "April 30" || part === "August 31" || part === "December 31" ? (
      <span
        key={idx}
        className="font-bold text-cyan-200 underline decoration-cyan-400/80 decoration-2 underline-offset-4"
      >
        {part}
      </span>
    ) : (
      <React.Fragment key={idx}>{part}</React.Fragment>
    )
  );
}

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
  const [openTooltipTitle, setOpenTooltipTitle] = useState<string | null>(null);
  const [splitModalOpen, setSplitModalOpen] = useState(false);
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

      {/* Cutoff + Mandatory Deadline Dates Callout */}
      <div className="mx-auto mb-6 max-w-2xl space-y-2 text-left">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--reg-field)] bg-[var(--reg-surface)] px-4 py-3">
          <span className="reg-label text-[10px] text-[var(--reg-fg)]">Cutoff</span>
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.08em] text-[var(--reg-fg)]">
            Closes {formatClosingDate()}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-cyan-500/30 bg-cyan-950/20 px-4 py-2.5">
          <span className="text-[10px] font-black uppercase tracking-[0.2em] text-cyan-300">
            Mandatory Deadline Dates
          </span>
          <p className="text-xs font-black tracking-wide text-white">
            {AUDIT_DATES.map((d, idx) => (
              <React.Fragment key={d}>
                <span className="underline decoration-cyan-400 decoration-2 underline-offset-4">
                  {d}
                </span>
                {idx < AUDIT_DATES.length - 1 ? (
                  <span className="mx-2 text-neutral-500">·</span>
                ) : null}
              </React.Fragment>
            ))}
          </p>
        </div>
      </div>

      <SplitExplainerModal open={splitModalOpen} onClose={() => setSplitModalOpen(false)} />

      <ul className="reg-grid reg-rules mx-auto max-w-2xl">
        {RULES.map((rule, i) => {
          const showCategory = i === 0 || RULES[i - 1].category !== rule.category;
          const isTooltipOpen = openTooltipTitle === rule.title;
          return (
            <li key={rule.title}>
              {showCategory ? (
                <div className="reg-bar reg-line-b px-4 py-2.5">
                  <span className="reg-label text-[10px] font-bold text-[var(--reg-fg)]">
                    // {rule.category}
                  </span>
                </div>
              ) : null}
              <label className="flex min-h-[64px] cursor-pointer items-start gap-3 p-3.5 transition-colors hover:bg-[var(--reg-elevated)] sm:gap-4 sm:p-4">
                <input
                  type="checkbox"
                  className="peer sr-only"
                  checked={accepted[i] ?? false}
                  onChange={() => toggle(i)}
                />
                <span
                  aria-hidden="true"
                  className={`mt-0.5 flex h-5 w-5 flex-none items-center justify-center rounded-md border font-mono text-xs font-bold peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--reg-fg)] ${
                    accepted[i]
                      ? "border-[var(--reg-fg)] bg-[var(--reg-fg)] text-[var(--reg-bg)]"
                      : "border-[var(--reg-field)] bg-transparent"
                  }`}
                >
                  {accepted[i] ? "✓" : ""}
                </span>
                <span className="flex flex-1 flex-col gap-1.5">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold uppercase tracking-[0.08em] text-[var(--reg-fg)] sm:text-sm">
                      {String(i + 1).padStart(2, "0")} · {rule.title}
                    </span>
                    {rule.title === "Hybrid Split Points" ? (
                      <span className="group relative inline-flex">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setSplitModalOpen(true);
                          }}
                          className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-cyan-400/40 bg-cyan-950/50 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-cyan-300 transition-transform duration-150 hover:bg-cyan-900/60 active:scale-[0.96]"
                        >
                          <span>▶ See how it works</span>
                        </button>
                        <span
                          role="tooltip"
                          className="pointer-events-none absolute left-0 top-full z-40 mt-2 hidden w-60 rounded-xl border border-white/15 bg-neutral-950/95 p-3 text-xs font-normal normal-case tracking-normal text-neutral-200 opacity-0 shadow-2xl backdrop-blur-xl transition-opacity group-hover:opacity-100 sm:block"
                        >
                          Click for a 20-second animated example of splits, bonuses and rounding down.
                        </span>
                      </span>
                    ) : null}
                    {rule.tooltip ? (
                      <span
                        className="group relative inline-flex"
                        onClick={(e) => {
                          e.preventDefault();
                          e.stopPropagation();
                          setOpenTooltipTitle(isTooltipOpen ? null : rule.title);
                        }}
                      >
                        <button
                          type="button"
                          className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-cyan-400/40 bg-cyan-950/50 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-cyan-300 hover:bg-cyan-900/60"
                          aria-expanded={isTooltipOpen}
                        >
                          <span>ⓘ Why Top 6?</span>
                        </button>
                        <span
                          role="tooltip"
                          className={`absolute left-0 top-full z-40 mt-2 hidden w-72 rounded-xl border border-white/15 bg-neutral-950/95 p-3 text-xs font-normal normal-case tracking-normal text-neutral-200 shadow-2xl backdrop-blur-xl transition-opacity sm:block ${
                            isTooltipOpen
                              ? "pointer-events-auto opacity-100"
                              : "pointer-events-none opacity-0 group-hover:opacity-100"
                          }`}
                        >
                          {rule.tooltip}
                        </span>
                      </span>
                    ) : null}
                  </span>
                  {rule.tooltip && isTooltipOpen ? (
                    <span
                      role="note"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                      }}
                      className="block rounded-xl border border-cyan-400/25 bg-neutral-950/90 p-3 text-xs leading-relaxed text-neutral-200 sm:hidden"
                    >
                      {rule.tooltip}
                    </span>
                  ) : null}
                  <span className="reg-copy text-[13px]">
                    {renderRuleDesc(rule.desc)}
                  </span>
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
