"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Step title. Receives focus on mount (after the first navigation) so keyboard
 * and screen-reader users land on the new step instead of a stale position.
 */
export default function StepHeading({
  eyebrow,
  children,
  focusOnMount,
}: {
  eyebrow: string;
  children: ReactNode;
  focusOnMount: boolean;
}) {
  const ref = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (focusOnMount) ref.current?.focus({ preventScroll: true });
  }, [focusOnMount]);

  return (
    <div className="mb-8">
      <div className="mb-3.5 inline-flex items-center gap-2.5">
        <span aria-hidden="true" className="h-[1px] w-4 bg-white/15" />
        <p className="text-[10px] font-black uppercase tracking-[0.25em] text-cyan-400">
          {eyebrow.replace(/\s*\/\s*/g, " · ")}
        </p>
        <span aria-hidden="true" className="h-[1px] w-4 bg-white/15" />
      </div>
      <h1 ref={ref} tabIndex={-1} className="reg-display">
        {children}
      </h1>
    </div>
  );
}
