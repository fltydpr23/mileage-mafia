"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useReducedMotion } from "motion/react";

interface SpotlightSurfaceProps {
  children: React.ReactNode;
  className?: string;
  accentRgb?: string; // e.g. "212, 175, 55" or "45, 212, 191"
  sheen?: boolean;
  href?: string;
  as?: "div" | "section" | "nav";
  ariaLabel?: string;
  radiusPx?: number;
}

/**
 * Machined anodized smoked-glass surface with:
 * - Overhead top-edge 1px specular rim
 * - Pointer-tracked 1px radial border illumination (zero React re-renders)
 * - Optional inner surface light sheen for elevated spotlight cards
 */
export function SpotlightSurface({
  children,
  className = "",
  accentRgb = "255, 255, 255",
  sheen = false,
  href,
  as = "div",
  ariaLabel,
  radiusPx = 240,
}: SpotlightSurfaceProps) {
  const handlePointerMove = useCallback((e: React.PointerEvent<HTMLElement>) => {
    const el = e.currentTarget;
    const rect = el.getBoundingClientRect();
    el.style.setProperty("--spot-x", `${(e.clientX - rect.left).toFixed(1)}px`);
    el.style.setProperty("--spot-y", `${(e.clientY - rect.top).toFixed(1)}px`);
    el.style.setProperty("--spot-alpha", "1");
  }, []);

  const handlePointerLeave = useCallback((e: React.PointerEvent<HTMLElement>) => {
    e.currentTarget.style.setProperty("--spot-alpha", "0");
  }, []);

  const style = {
    "--spot-rgb": accentRgb,
    "--spot-r": `${radiusPx}px`,
  } as React.CSSProperties;

  const baseClass = `mm-obsidian-glass relative ${sheen ? "mm-obsidian-sheen" : ""} ${className}`;

  const overlayLayers = (
    <>
      <span aria-hidden="true" className="mm-spotlight-border pointer-events-none" />
      {sheen && (
        <span aria-hidden="true" className="mm-spotlight-fill pointer-events-none" />
      )}
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        aria-label={ariaLabel}
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        style={style}
        className={baseClass}
      >
        {overlayLayers}
        {children}
      </Link>
    );
  }

  const Tag = as;
  return (
    <Tag
      aria-label={ariaLabel}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      style={style}
      className={baseClass}
    >
      {overlayLayers}
      {children}
    </Tag>
  );
}

interface RollingNumberProps {
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  localeInr?: boolean;
  durationMs?: number;
  animateOnMount?: boolean;
  className?: string;
}

/**
 * SSR-safe, 60fps interpolated telemetry number counter.
 * Renders the exact server value initially (preventing hydration mismatch or 0-flash),
 * and smoothly rolls digits whenever `value` changes (e.g. switching Splits or Divisions).
 */
export function RollingNumber({
  value,
  decimals = 0,
  prefix = "",
  suffix = "",
  localeInr = false,
  durationMs = 320,
  animateOnMount = false,
  className,
}: RollingNumberProps) {
  const reduceMotion = useReducedMotion();
  const safeTarget = Number.isFinite(value) ? value : 0;
  const [display, setDisplay] = useState<number>(safeTarget);
  const currentRef = useRef<number>(safeTarget);
  const mountedOnceRef = useRef<boolean>(false);

  useEffect(() => {
    if (reduceMotion) {
      currentRef.current = safeTarget;
      setDisplay(safeTarget);
      mountedOnceRef.current = true;
      return;
    }

    let from = currentRef.current;
    if (!mountedOnceRef.current) {
      mountedOnceRef.current = true;
      if (animateOnMount && safeTarget !== 0) {
        from = 0;
      } else {
        currentRef.current = safeTarget;
        setDisplay(safeTarget);
        return;
      }
    }

    if (Math.abs(safeTarget - from) < 0.0001) {
      currentRef.current = safeTarget;
      setDisplay(safeTarget);
      return;
    }

    const start = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      // Apple/Linear quintic ease-out
      const eased = 1 - Math.pow(1 - t, 4);
      const next = from + (safeTarget - from) * eased;
      currentRef.current = next;
      setDisplay(next);
      if (t < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        currentRef.current = safeTarget;
        setDisplay(safeTarget);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [safeTarget, durationMs, animateOnMount, reduceMotion]);

  const formatted = (() => {
    if (decimals > 0) {
      return display.toFixed(decimals);
    }
    const rounded = Math.round(display);
    return localeInr ? rounded.toLocaleString("en-IN") : String(rounded);
  })();

  if (className) {
    return (
      <span className={className}>
        {prefix}
        {formatted}
        {suffix}
      </span>
    );
  }

  return (
    <>
      {prefix}
      {formatted}
      {suffix}
    </>
  );
}
