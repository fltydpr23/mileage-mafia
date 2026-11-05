"use client";

import { useEffect, useRef } from "react";

/**
 * Horizon grid floor with a slight horizontal parallax. Desktop only (CSS hides
 * it below 1024px). Writes one CSS variable, never React state.
 */
export default function Backdrop() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const mq = window.matchMedia("(min-width: 1024px) and (prefers-reduced-motion: no-preference)");
    let raf = 0;
    let nx = 0;

    const apply = () => {
      raf = 0;
      el.style.setProperty("--reg-mx", nx.toFixed(3));
    };
    const onMove = (e: PointerEvent) => {
      nx = (e.clientX / window.innerWidth) * 2 - 1;
      if (!raf) raf = requestAnimationFrame(apply);
    };
    const sync = () => {
      window.removeEventListener("pointermove", onMove);
      if (mq.matches) window.addEventListener("pointermove", onMove, { passive: true });
      else el.style.setProperty("--reg-mx", "0");
    };

    sync();
    mq.addEventListener("change", sync);
    return () => {
      mq.removeEventListener("change", sync);
      window.removeEventListener("pointermove", onMove);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div ref={ref} className="reg-floor" aria-hidden="true">
      <div className="reg-floor-plane" />
    </div>
  );
}

