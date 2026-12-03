"use client";

import React, { useRef } from "react";
import { motion, useInView } from "framer-motion";

/**
 * Canonical Runner's Dossier Syndicate Tier Palette ("Obsidian Glass & Muted Pastels").
 * Deep -900/-950 badge fills paired with soft -200 pastel text & ring strokes.
 */
export const DOSSIER_MAFIA_TIERS = [
  {
    minKm: 1800,
    name: "Godfather",
    badge: "bg-red-900/70 text-red-100 border-red-700/40",
    cardBg: "bg-red-900/15",
    borderHighlight: "border-red-500/35",
    accentBar: "bg-red-700",
    accentText: "text-red-200",
    ringColor: "#fecaca",
  },
  {
    minKm: 1000,
    name: "Underboss",
    badge: "bg-rose-950/80 text-rose-100 border-rose-700/35",
    cardBg: "bg-rose-950/15",
    borderHighlight: "border-rose-500/35",
    accentBar: "bg-rose-700",
    accentText: "text-rose-200",
    ringColor: "#fecdd3",
  },
  {
    minKm: 500,
    name: "Area Don",
    badge: "bg-amber-900/60 text-amber-100 border-amber-700/35",
    cardBg: "bg-amber-900/15",
    borderHighlight: "border-amber-500/35",
    accentBar: "bg-amber-600",
    accentText: "text-amber-200",
    ringColor: "#fde68a",
  },
  {
    minKm: 250,
    name: "Soldier",
    badge: "bg-emerald-950/80 text-emerald-100 border-emerald-700/30",
    cardBg: "bg-emerald-950/18",
    borderHighlight: "border-emerald-500/35",
    accentBar: "bg-emerald-600",
    accentText: "text-emerald-200",
    ringColor: "#a7f3d0",
  },
  {
    minKm: 0,
    name: "Associate",
    badge: "bg-neutral-800/80 text-neutral-200 border-neutral-600/35",
    cardBg: "bg-neutral-800/30",
    borderHighlight: "border-neutral-500/30",
    accentBar: "bg-neutral-500",
    accentText: "text-neutral-200",
    ringColor: "#e5e7eb",
  },
] as const;

export function getDossierTier(km: number) {
  return (
    DOSSIER_MAFIA_TIERS.find((t) => km >= t.minKm) ??
    DOSSIER_MAFIA_TIERS[DOSSIER_MAFIA_TIERS.length - 1]
  );
}

export const dossierFadeUp = {
  hidden: { opacity: 0, y: 20 },
  show: {
    opacity: 1,
    y: 0,
    transition: { type: "spring" as const, stiffness: 95, damping: 19 },
  },
};

export const dossierStagger = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.03 } },
};

/**
 * Signature Runner's Dossier background:
 * Matte #0a0a0a + 48px masked architectural grid + 7% soft top-center pastel aura.
 */
export function DossierAtmosphere({ auraColor = "#fecdd3" }: { auraColor?: string }) {
  return (
    <>
      <div
        className="pointer-events-none fixed inset-0 z-0"
        style={{
          backgroundImage:
            "linear-gradient(rgba(255,255,255,0.025) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.025) 1px, transparent 1px)",
          backgroundSize: "48px 48px",
          maskImage:
            "radial-gradient(ellipse 80% 60% at 50% 0%, black 40%, transparent 100%)",
          WebkitMaskImage:
            "radial-gradient(ellipse 80% 60% at 50% 0%, black 40%, transparent 100%)",
        }}
      />
      <div
        className="pointer-events-none fixed top-0 left-1/2 -translate-x-1/2 w-[820px] h-[500px] opacity-[0.07] blur-[120px] rounded-full transition-colors duration-700 z-0"
        style={{ background: auraColor }}
      />
    </>
  );
}

/**
 * Signature Dossier Section Label: 9px Geist Black uppercase tracking-[0.25em] flanked by hairlines.
 */
export function DossierSectionLabel({
  children,
  rightSlot,
}: {
  children: React.ReactNode;
  rightSlot?: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="text-[10px] font-black uppercase tracking-[0.25em] text-neutral-500 flex items-center gap-2.5 flex-1 min-w-0">
        <div className="h-px w-4 bg-white/15 shrink-0" />
        <span className="truncate">{children}</span>
        <div className="h-px flex-1 bg-white/5" />
      </div>
      {rightSlot ? <div className="shrink-0">{rightSlot}</div> : null}
    </div>
  );
}

export function DossierDivider() {
  return (
    <div className="h-px bg-gradient-to-r from-transparent via-white/[0.08] to-transparent" />
  );
}

export function DossierAnimatedBar({
  value,
  max = 100,
  colorClass = "bg-cyan-400",
}: {
  value: number;
  max?: number;
  colorClass?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-40px" });
  const pct = Math.max(0, Math.min(100, (value / Math.max(1, max)) * 100));

  return (
    <div ref={ref} className="h-1.5 bg-white/[0.06] rounded-full overflow-hidden w-full">
      <motion.div
        className={`h-full rounded-full ${colorClass}`}
        initial={{ width: 0 }}
        animate={inView ? { width: `${pct}%` } : { width: 0 }}
        transition={{ duration: 0.85, ease: [0.22, 1, 0.36, 1], delay: 0.08 }}
      />
    </div>
  );
}

export function DossierStatTile({
  label,
  value,
  sub,
  accentText,
  barValue,
  barMax,
  barColor,
  onClick,
}: {
  label: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
  accentText?: string;
  barValue?: number;
  barMax?: number;
  barColor?: string;
  onClick?: () => void;
}) {
  const Wrapper = onClick ? "button" : "div";
  return (
    <Wrapper
      type={onClick ? "button" : undefined}
      onClick={onClick}
      className={`text-left flex flex-col justify-between gap-2 p-3.5 sm:p-4 rounded-xl bg-black/30 border border-white/5 hover:border-white/10 transition-colors w-full ${
        onClick ? "cursor-pointer active:scale-[0.99]" : ""
      }`}
    >
      <div className="text-[9.5px] font-black uppercase tracking-[0.2em] text-neutral-500">
        {label}
      </div>
      <div
        className={`text-lg sm:text-xl font-black tracking-tight leading-tight tabular-nums ${
          accentText ?? "text-white"
        }`}
      >
        {value}
      </div>
      {sub ? (
        <div className="text-[10.5px] text-neutral-500 font-mono truncate w-full">
          {sub}
        </div>
      ) : null}
      {barValue !== undefined && barMax !== undefined ? (
        <DossierAnimatedBar
          value={barValue}
          max={barMax}
          colorClass={barColor ?? "bg-cyan-400"}
        />
      ) : null}
    </Wrapper>
  );
}
