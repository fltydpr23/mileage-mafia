"use client";

import React, { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { motionTokens } from "@/lib/motion-tokens";

export type WordSegment = {
  text: string;
  italic?: boolean;
  className?: string;
};

/**
 * Buttermax / Spotify Wrapped Masked Line-by-Line Word Riser.
 * Words rise cleanly out of invisible horizontal baselines with crisp staggered timing,
 * turning every headline into a choreographed entrance rather than static text.
 */
export function KineticWords({
  segments,
  delay = 0,
  stagger = 0.065,
  className = "",
  as = "h2",
}: {
  segments: readonly WordSegment[];
  delay?: number;
  stagger?: number;
  className?: string;
  as?: "h1" | "h2" | "h3" | "p";
}) {
  const reduceMotion = useReducedMotion();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Flatten segments into individual words preserving italic/className flags
  const words: { word: string; italic?: boolean; className?: string }[] = [];
  for (const seg of segments) {
    const parts = seg.text.trim().split(/\s+/).filter(Boolean);
    for (const p of parts) {
      words.push({ word: p, italic: seg.italic, className: seg.className });
    }
  }

  const Tag = as;

  if (reduceMotion || !mounted) {
    return (
      <Tag className={className}>
        {words.map((w, idx) => (
          <React.Fragment key={`${w.word}-${idx}`}>
            <span className={`${w.italic ? "italic" : ""} ${w.className ?? ""}`}>
              {w.word}
            </span>
            {idx < words.length - 1 ? " " : ""}
          </React.Fragment>
        ))}
      </Tag>
    );
  }

  return (
    <Tag className={className}>
      {words.map((w, idx) => (
        <React.Fragment key={`${w.word}-${idx}`}>
          <span className="inline-block overflow-hidden align-bottom pb-[0.08em] -mb-[0.08em]">
            <motion.span
              initial={{ y: "110%", opacity: 0 }}
              animate={{ y: "0%", opacity: 1 }}
              transition={{
                duration: motionTokens.duration.slow,
                delay: delay + idx * stagger,
                ease: motionTokens.easing.smooth,
              }}
              className={`inline-block ${w.italic ? "italic" : ""} ${
                w.className ?? ""
              }`}
            >
              {w.word}
            </motion.span>
          </span>
          {idx < words.length - 1 ? " " : ""}
        </React.Fragment>
      ))}
    </Tag>
  );
}

/**
 * Dramatic 3-Stage Odometer Ramp (starts visibly around startFrom, builds through 500 -> 1,000 -> ...,
 * then decelerates smoothly onto the final figure so you actually feel the distance climb).
 */
export function SlowRampCounter({
  value,
  startFrom = 350,
  durationMs = 2150,
  decimals = 0,
  prefix = "",
  suffix = "",
  className = "",
}: {
  value: number;
  startFrom?: number;
  durationMs?: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  className?: string;
}) {
  const reduceMotion = useReducedMotion();
  const safeValue = Number.isFinite(value) ? value : 0;
  const initialVal = Math.min(startFrom, Math.floor(safeValue * 0.25));
  const [display, setDisplay] = useState<number>(
    reduceMotion ? safeValue : initialVal
  );

  useEffect(() => {
    if (reduceMotion) {
      setDisplay(safeValue);
      return;
    }

    const from = Math.min(startFrom, Math.floor(safeValue * 0.25));
    setDisplay(from);
    const start = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / durationMs);
      // Custom Buttermax S-ramp with long dramatic tail deceleration:
      // Readable climb across 500..1500 in the first 35%, rapid surge mid-way, slow settle on final digits
      const eased =
        t < 0.3
          ? 0.18 * (t / 0.3)
          : 0.18 + 0.82 * (1 - Math.pow(1 - (t - 0.3) / 0.7, 3.8));
      const next = from + (safeValue - from) * eased;
      setDisplay(next);
      if (t < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        setDisplay(safeValue);
      }
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [safeValue, startFrom, durationMs, reduceMotion]);

  const formatted =
    decimals > 0
      ? display.toFixed(decimals)
      : Math.round(display).toLocaleString("en-IN");

  return (
    <span className={className}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}
