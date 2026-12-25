"use client";

import React, { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { motionTokens } from "@/lib/motion-tokens";

export type SleekDropdownOption<T extends string | number> = {
  value: T;
  label: string;
  sublabel?: string;
  badge?: string;
  dotColor?: string;
};

interface SleekDropdownProps<T extends string | number> {
  value: T;
  onChange: (value: T) => void;
  options: readonly SleekDropdownOption<T>[];
  prefixLabel?: string;
  ariaLabel: string;
  align?: "left" | "right";
  minMenuWidthPx?: number;
  className?: string;
  buttonClassName?: string;
}

export default function SleekDropdown<T extends string | number>({
  value,
  onChange,
  options,
  prefixLabel,
  ariaLabel,
  align = "left",
  minMenuWidthPx = 220,
  className = "",
  buttonClassName = "",
}: SleekDropdownProps<T>) {
  const reduceMotion = useReducedMotion();
  const listboxId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  const selectedOption =
    options.find((o) => o.value === value) ?? options[0];

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        setOpen(false);
      } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const curIdx = options.findIndex((o) => o.value === value);
        const delta = e.key === "ArrowDown" ? 1 : -1;
        const nextIdx =
          (Math.max(0, curIdx) + delta + options.length) % options.length;
        onChange(options[nextIdx].value);
      }
    };

    window.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [open, options, value, onChange]);

  return (
    <div ref={rootRef} className={`relative inline-block text-left ${className}`}>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listboxId}
        onClick={() => setOpen((o) => !o)}
        className={`inline-flex min-h-[38px] cursor-pointer items-center justify-between gap-2.5 rounded-xl border px-3.5 py-1.5 text-xs font-medium transition-[background-color,border-color,transform] duration-150 active:scale-[0.96] ${
          open
            ? "border-white/25 bg-white/[0.08] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.14)]"
            : "border-white/[0.1] bg-white/[0.035] text-[#f7f8f8] shadow-[inset_0_1px_0_rgba(255,255,255,0.07)] hover:border-white/[0.18] hover:bg-white/[0.06]"
        } ${buttonClassName}`}
      >
        <span className="flex min-w-0 items-center gap-2">
          {prefixLabel ? (
            <>
              <span className="text-[11px] font-normal text-[#8a8f98]">
                {prefixLabel}
              </span>
              <span aria-hidden="true" className="text-[#4b5059]">
                /
              </span>
            </>
          ) : null}

          {selectedOption?.dotColor ? (
            <span
              aria-hidden="true"
              className="h-1.5 w-1.5 shrink-0 rounded-full"
              style={{
                backgroundColor: selectedOption.dotColor,
                boxShadow: `0 0 8px ${selectedOption.dotColor}88`,
              }}
            />
          ) : null}

          <span className="truncate font-semibold text-white">
            {selectedOption?.label}
          </span>

          {selectedOption?.sublabel ? (
            <span className="hidden truncate text-[11px] font-normal text-[#8a8f98] sm:inline">
              {selectedOption.sublabel}
            </span>
          ) : null}

          {selectedOption?.badge ? (
            <span className="rounded-full bg-white/[0.08] px-1.5 py-0.5 text-[10.5px] font-medium tabular-nums text-[#d0d6e0]">
              {selectedOption.badge}
            </span>
          ) : null}
        </span>

        <svg
          width="13"
          height="13"
          viewBox="0 0 16 16"
          fill="none"
          aria-hidden="true"
          className={`shrink-0 text-[#8a8f98] transition-transform duration-200 ${
            open ? "rotate-180 text-white" : ""
          }`}
        >
          <path
            d="M4.25 6.25L8 10L11.75 6.25"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      <AnimatePresence>
        {open && (
          <motion.ul
            id={listboxId}
            role="listbox"
            aria-label={ariaLabel}
            initial={
              reduceMotion ? { opacity: 0 } : { opacity: 0, y: -5, scale: 0.98 }
            }
            animate={
              reduceMotion ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }
            }
            exit={
              reduceMotion ? { opacity: 0 } : { opacity: 0, y: -4, scale: 0.985 }
            }
            transition={{
              duration: reduceMotion ? 0 : motionTokens.duration.fast,
              ease: motionTokens.easing.sharp,
            }}
            style={{ minWidth: `${minMenuWidthPx}px` }}
            className={`absolute z-50 mt-1.5 max-h-[280px] overflow-y-auto rounded-2xl bg-[#0e1015]/95 p-1.5 backdrop-blur-2xl [scrollbar-color:rgba(255,255,255,0.16)_transparent] [scrollbar-width:thin] shadow-[0_0_0_1px_rgba(255,255,255,0.11),inset_0_1px_0_rgba(255,255,255,0.09),0_22px_50px_-10px_rgba(0,0,0,0.88)] ${
              align === "right" ? "right-0" : "left-0"
            }`}
          >
            {options.map((opt) => {
              const selected = opt.value === value;
              return (
                <li key={String(opt.value)} role="option" aria-selected={selected}>
                  <button
                    type="button"
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                    }}
                    className={`flex w-full cursor-pointer items-center justify-between gap-3 rounded-[10px] px-3 py-2 text-left text-xs transition-colors duration-100 ${
                      selected
                        ? "bg-white/[0.09] font-semibold text-white"
                        : "font-medium text-[#d0d6e0] hover:bg-white/[0.045] hover:text-white"
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      {opt.dotColor ? (
                        <span
                          aria-hidden="true"
                          className="h-1.5 w-1.5 shrink-0 rounded-full"
                          style={{ backgroundColor: opt.dotColor }}
                        />
                      ) : null}
                      <span className="truncate">{opt.label}</span>
                      {opt.sublabel ? (
                        <span className="truncate text-[11px] font-normal text-[#8a8f98]">
                          {opt.sublabel}
                        </span>
                      ) : null}
                    </span>

                    <span className="flex shrink-0 items-center gap-2">
                      {opt.badge ? (
                        <span
                          className={`rounded-full px-1.5 py-0.5 text-[10.5px] font-medium tabular-nums ${
                            selected
                              ? "bg-emerald-500/15 text-emerald-300"
                              : "bg-white/[0.05] text-[#8a8f98]"
                          }`}
                        >
                          {opt.badge}
                        </span>
                      ) : null}

                      <svg
                        width="13"
                        height="13"
                        viewBox="0 0 14 14"
                        fill="none"
                        aria-hidden="true"
                        className={selected ? "text-white opacity-100" : "opacity-0"}
                      >
                        <path
                          d="M3 7.2L5.8 10L11.2 4.2"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </span>
                  </button>
                </li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
