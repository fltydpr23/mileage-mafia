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
      <p className="reg-label mb-4">[ {eyebrow} ]</p>
      <h1 ref={ref} tabIndex={-1} className="reg-display">
        {children}
      </h1>
    </div>
  );
}

