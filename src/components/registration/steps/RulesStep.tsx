"use client";

import React, { useMemo, useState } from "react";
import StepHeading from "../StepHeading";
import SplitExplainerModal from "@/components/SplitExplainerModal";
import { AUDIT_DATES, RULES, formatClosingDate, type RuleItem } from "@/lib/registration";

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

type RuleGroup = {
  category: string;
  items: Array<{ rule: RuleItem; index: number }>;
};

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
  const pct = Math.round((count / Math.max(1, RULES.length)) * 100);

  const groups = useMemo<RuleGroup[]>(() => {
    const out: RuleGroup[] = [];
    RULES.forEach((rule, index) => {
      const last = out[out.length - 1];
      if (last && last.category === rule.category) {
        last.items.push({ rule, index });
      } else {
        out.push({ category: rule.category, items: [{ rule, index }] });
      }
    });
    return out;
  }, []);

  return (
    <div>
      <StepHeading eyebrow="03 / Rules" focusOnMount={focusOnMount}>
        Ground <span className="reg-accent">rules</span>
      </StepHeading>

      <p className="reg-copy mb-6">
        Nothing crazy—just read through and tick each one off so everyone&apos;s playing by the same rules all year.
      </p>

      {/* Last Date for Registration + Mandatory Deadline Dates Callout */}
      <div className="mx-auto mb-5 max-w-2xl space-y-2.5 text-left">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-white/[0.1] bg-white/[0.03] px-4 py-3 shadow-[inset_0_1px_0_rgba(255,255,255,0.06)]">
          <span className="reg-label text-[10px] text-white">
            Last date for registration
          </span>
          <p className="font-mono text-xs font-semibold uppercase tracking-[0.06em] text-neutral-200">
            Closes {formatClosingDate()}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-cyan-400/25 bg-cyan-950/20 px-4 py-3 shadow-[inset_0_1px_0_rgba(165,243,252,0.12)]">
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

        {/* Tactile Clause Acceptance Progress Bar */}
        <div className="rounded-2xl border border-white/[0.08] bg-black/45 px-4 py-3 shadow-[inset_0_2px_5px_rgba(0,0,0,0.5)]">
          <div className="mb-2 flex items-center justify-between gap-2 text-xs">
            <span className="font-mono text-[10.5px] font-bold uppercase tracking-[0.16em] text-neutral-300">
              Athlete Agreement
            </span>
            <span
              className={`reg-num font-mono text-[11px] font-bold ${
                all ? "text-emerald-300" : "text-cyan-200"
              }`}
            >
              {all ? `All ${RULES.length} clauses signed ✓` : `${count} of ${RULES.length} signed`}
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.07]">
            <div
              className={`h-full rounded-full transition-[width,background-color] duration-300 ease-out ${
                all ? "bg-emerald-400" : "bg-cyan-400"
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>
        </div>
      </div>

      <SplitExplainerModal open={splitModalOpen} onClose={() => setSplitModalOpen(false)} />

      {/* Elevated Category-Card Deck */}
      <div className="reg-rules mx-auto max-w-2xl space-y-4">
        {groups.map((group, gIdx) => {
          const checkedInGroup = group.items.filter(({ index }) => accepted[index]).length;
          const groupComplete = checkedInGroup === group.items.length;

          return (
            <section
              key={group.category}
              className={`overflow-hidden rounded-2xl border transition-colors duration-200 ${
                groupComplete
                  ? "border-emerald-500/30 bg-emerald-950/[0.08]"
                  : "border-white/[0.09] bg-black/40"
              } shadow-[inset_0_1px_0_rgba(255,255,255,0.06),0_12px_28px_-10px_rgba(0,0,0,0.65)]`}
            >
              <div className="flex items-center justify-between gap-3 border-b border-white/[0.07] bg-white/[0.02] px-4 py-2.5 sm:px-5">
                <span className="font-mono text-[10.5px] font-bold uppercase tracking-[0.16em] text-white">
                  {String(gIdx + 1).padStart(2, "0")} · {group.category}
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider ${
                    groupComplete
                      ? "bg-emerald-400/15 text-emerald-300"
                      : "bg-white/[0.06] text-neutral-400"
                  }`}
                >
                  {groupComplete
                    ? "Signed ✓"
                    : `${checkedInGroup}/${group.items.length}`}
                </span>
              </div>

              <ul className="divide-y divide-white/[0.06]">
                {group.items.map(({ rule, index }) => {
                  const isChecked = accepted[index] ?? false;
                  const isTooltipOpen = openTooltipTitle === rule.title;

                  return (
                    <li key={rule.title}>
                      <label
                        className={`flex min-h-[68px] cursor-pointer items-start gap-3.5 p-4 transition-colors duration-150 sm:gap-4 sm:px-5 ${
                          isChecked
                            ? "bg-emerald-500/[0.04] hover:bg-emerald-500/[0.07]"
                            : "hover:bg-white/[0.035]"
                        }`}
                      >
                        <input
                          type="checkbox"
                          className="peer sr-only"
                          checked={isChecked}
                          onChange={() => toggle(index)}
                        />
                        <span
                          aria-hidden="true"
                          className={`mt-0.5 flex h-6 w-6 flex-none items-center justify-center rounded-lg border font-mono text-xs font-bold transition-[background-color,border-color,box-shadow,transform] duration-150 peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-white peer-active:scale-95 ${
                            isChecked
                              ? "border-emerald-300 bg-emerald-400 text-neutral-950 shadow-[0_0_14px_rgba(52,211,153,0.35)]"
                              : "border-white/20 bg-black/50 shadow-[inset_0_2px_4px_rgba(0,0,0,0.6)]"
                          }`}
                        >
                          <svg
                            width="13"
                            height="13"
                            viewBox="0 0 14 14"
                            fill="none"
                            className={`transition-[opacity,transform] duration-200 ease-[cubic-bezier(0.2,0,0,1)] ${
                              isChecked ? "scale-100 opacity-100" : "scale-50 opacity-0"
                            }`}
                          >
                            <path
                              d="M3 7.2L5.8 10L11.2 4.2"
                              stroke="currentColor"
                              strokeWidth="2.1"
                              strokeLinecap="round"
                              strokeLinejoin="round"
                            />
                          </svg>
                        </span>

                        <span className="flex flex-1 flex-col gap-1.5">
                          <span className="flex flex-wrap items-center gap-2">
                            <span
                              className={`font-mono text-xs font-bold uppercase tracking-[0.07em] transition-colors sm:text-[13.5px] ${
                                isChecked ? "text-white" : "text-neutral-100"
                              }`}
                            >
                              {String(index + 1).padStart(2, "0")} · {rule.title}
                            </span>

                            {rule.title === "Points System" ? (
                              <span className="group relative inline-flex">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    setSplitModalOpen(true);
                                  }}
                                  className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-cyan-400/40 bg-cyan-950/60 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-cyan-200 transition-[background-color,transform] duration-150 hover:bg-cyan-900/70 active:scale-[0.96]"
                                >
                                  <span>▶ See how it works</span>
                                </button>
                                <span
                                  role="tooltip"
                                  className="pointer-events-none absolute left-0 top-full z-40 mt-2 hidden w-60 rounded-xl border border-white/15 bg-neutral-950/95 p-3 text-xs font-normal normal-case tracking-normal text-neutral-200 opacity-0 shadow-2xl backdrop-blur-xl transition-opacity group-hover:opacity-100 sm:block"
                                >
                                  Click for an interactive example of splits, +10 bonuses, and rounding down.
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
                                  className="inline-flex cursor-pointer items-center gap-1 rounded-full border border-cyan-400/40 bg-cyan-950/60 px-2.5 py-1 text-[10px] font-black uppercase tracking-wider text-cyan-200 transition-[background-color,transform] duration-150 hover:bg-cyan-900/70 active:scale-[0.96]"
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

                          <span className="reg-copy text-[13px] leading-relaxed">
                            {renderRuleDesc(rule.desc)}
                          </span>
                        </span>
                      </label>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>

      <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
        <button type="button" onClick={onBack} className="reg-btn reg-btn-ghost">
          Back
        </button>
        <button
          type="button"
          onClick={onContinue}
          disabled={!all}
          className="reg-btn reg-btn-primary min-w-[230px]"
        >
          <span>Continue to Buy-in</span>
          <span aria-hidden="true">→</span>
        </button>
      </div>
    </div>
  );
}
