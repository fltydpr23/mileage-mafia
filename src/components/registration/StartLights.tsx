"use client";

import { useEffect, useState } from "react";

export const LIGHT_COUNT = 5;
export const LIGHT_STEP_MS = 240;
/** Time for all lights to come on. The flow waits at least this long before moving on. */
export const LIGHTS_TOTAL_MS = LIGHT_COUNT * LIGHT_STEP_MS;

/**
 * Five lights come on one by one while the entry saves, then go out together
 * when it's confirmed. It is the loading state and the page's one celebratory
 * moment, so the animation is tied to something real instead of decoration.
 */
export default function StartLights({
  status,
  instant,
}: {
  status: "counting" | "out";
  instant: boolean;
}) {
  const [lit, setLit] = useState(instant ? LIGHT_COUNT : 0);

  useEffect(() => {
    if (instant || status === "out") return;
    const id = setInterval(() => setLit((n) => Math.min(LIGHT_COUNT, n + 1)), LIGHT_STEP_MS);
    return () => clearInterval(id);
  }, [status, instant]);

  const shown = status === "out" ? 0 : lit;

  return (
    <div className="flex min-h-[360px] flex-col items-center justify-center gap-8 text-center">
      <p role="status" className="reg-label">
        [ {status === "out" ? "Entry received" : "Saving your entry"} ]
      </p>
      <ol className="flex gap-3 sm:gap-4" aria-hidden="true">
        {Array.from({ length: LIGHT_COUNT }, (_, i) => (
          <li key={i} className="reg-light" data-lit={i < shown} />
        ))}
      </ol>
    </div>
  );
}

