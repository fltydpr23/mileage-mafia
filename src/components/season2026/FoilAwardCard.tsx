"use client";

import React, { useCallback, useState } from "react";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import type { FoilThemeKey, Superlative2026Award } from "@/lib/snapshot2026";

type FoilPalette = {
  bezelGradient: string;
  surfaceGradient: string;
  accentHex: string;
  accentRgb: string;
  textGradient: string;
  pillBg: string;
  pillBorder: string;
  pillText: string;
  metalLabel: string;
};

const FOIL_PALETTES: Record<FoilThemeKey, FoilPalette> = {
  gold: {
    bezelGradient:
      "linear-gradient(135deg, rgba(254,243,199,0.85) 0%, rgba(212,175,55,0.55) 28%, rgba(40,32,14,0.85) 54%, rgba(245,215,122,0.75) 82%, rgba(120,88,18,0.6) 100%)",
    surfaceGradient:
      "radial-gradient(130% 90% at 15% 0%, rgba(212,175,55,0.18) 0%, rgba(22,19,12,0.94) 48%, rgba(8,9,12,0.98) 100%)",
    accentHex: "#f5d77a",
    accentRgb: "212, 175, 55",
    textGradient:
      "linear-gradient(180deg, #fffbeb 0%, #f5d77a 52%, #b8891e 100%)",
    pillBg: "rgba(212, 175, 55, 0.12)",
    pillBorder: "rgba(245, 215, 122, 0.34)",
    pillText: "#fde68a",
    metalLabel: "24K Brushed Gold",
  },
  platinum: {
    bezelGradient:
      "linear-gradient(135deg, rgba(255,255,255,0.9) 0%, rgba(148,163,184,0.5) 30%, rgba(24,28,36,0.9) 55%, rgba(226,232,240,0.78) 84%, rgba(71,85,105,0.6) 100%)",
    surfaceGradient:
      "radial-gradient(130% 90% at 15% 0%, rgba(226,232,240,0.16) 0%, rgba(16,19,26,0.94) 50%, rgba(8,9,12,0.98) 100%)",
    accentHex: "#e2e8f0",
    accentRgb: "203, 213, 225",
    textGradient:
      "linear-gradient(180deg, #ffffff 0%, #e2e8f0 55%, #94a3b8 100%)",
    pillBg: "rgba(226, 232, 240, 0.10)",
    pillBorder: "rgba(226, 232, 240, 0.30)",
    pillText: "#f1f5f9",
    metalLabel: "Anodized Titanium",
  },
  ember: {
    bezelGradient:
      "linear-gradient(135deg, rgba(254,215,170,0.86) 0%, rgba(249,115,22,0.58) 28%, rgba(42,16,12,0.9) 56%, rgba(251,146,60,0.75) 84%, rgba(154,52,18,0.6) 100%)",
    surfaceGradient:
      "radial-gradient(130% 90% at 15% 0%, rgba(249,115,22,0.18) 0%, rgba(24,14,13,0.95) 50%, rgba(8,9,12,0.98) 100%)",
    accentHex: "#fdba74",
    accentRgb: "249, 115, 22",
    textGradient:
      "linear-gradient(180deg, #fff7ed 0%, #fdba74 52%, #ea580c 100%)",
    pillBg: "rgba(249, 115, 22, 0.13)",
    pillBorder: "rgba(253, 186, 116, 0.34)",
    pillText: "#fed7aa",
    metalLabel: "Forged Copper & Ember",
  },
  emerald: {
    bezelGradient:
      "linear-gradient(135deg, rgba(209,250,229,0.86) 0%, rgba(16,185,129,0.55) 30%, rgba(10,32,25,0.9) 56%, rgba(110,231,183,0.72) 84%, rgba(6,95,70,0.65) 100%)",
    surfaceGradient:
      "radial-gradient(130% 90% at 15% 0%, rgba(16,185,129,0.17) 0%, rgba(11,22,19,0.95) 50%, rgba(8,9,12,0.98) 100%)",
    accentHex: "#6ee7b7",
    accentRgb: "16, 185, 129",
    textGradient:
      "linear-gradient(180deg, #ecfdf5 0%, #6ee7b7 54%, #10b981 100%)",
    pillBg: "rgba(16, 185, 129, 0.12)",
    pillBorder: "rgba(110, 231, 183, 0.32)",
    pillText: "#a7f3d0",
    metalLabel: "Gunmetal & Emerald Enamel",
  },
  cyan: {
    bezelGradient:
      "linear-gradient(135deg, rgba(224,242,254,0.9) 0%, rgba(34,211,238,0.58) 28%, rgba(10,26,36,0.9) 56%, rgba(165,243,252,0.78) 84%, rgba(14,116,144,0.65) 100%)",
    surfaceGradient:
      "radial-gradient(130% 90% at 15% 0%, rgba(34,211,238,0.18) 0%, rgba(11,19,26,0.95) 50%, rgba(8,9,12,0.98) 100%)",
    accentHex: "#67e8f9",
    accentRgb: "34, 211, 238",
    textGradient:
      "linear-gradient(180deg, #f0fdfa 0%, #a5f3fc 52%, #06b6d4 100%)",
    pillBg: "rgba(34, 211, 238, 0.12)",
    pillBorder: "rgba(165, 243, 252, 0.34)",
    pillText: "#a5f3fc",
    metalLabel: "Cobalt Chrome & Ice",
  },
  amethyst: {
    bezelGradient:
      "linear-gradient(135deg, rgba(243,232,255,0.88) 0%, rgba(192,132,252,0.55) 28%, rgba(28,16,42,0.9) 56%, rgba(216,180,254,0.75) 84%, rgba(107,33,168,0.6) 100%)",
    surfaceGradient:
      "radial-gradient(130% 90% at 15% 0%, rgba(192,132,252,0.18) 0%, rgba(20,14,28,0.95) 50%, rgba(8,9,12,0.98) 100%)",
    accentHex: "#d8b4fe",
    accentRgb: "192, 132, 252",
    textGradient:
      "linear-gradient(180deg, #faf5ff 0%, #e9d5ff 52%, #a855f7 100%)",
    pillBg: "rgba(192, 132, 252, 0.12)",
    pillBorder: "rgba(216, 180, 254, 0.32)",
    pillText: "#e9d5ff",
    metalLabel: "Smoked Amethyst Foil",
  },
};

function AwardCrestWatermark({
  id,
  color,
}: {
  id: string;
  color: string;
}) {
  // Precision geometric vector crests matching 2px/1.5px stroke discipline
  switch (id) {
    case "crown_champion":
      return (
        <svg viewBox="0 0 64 64" fill="none" className="h-24 w-24 opacity-[0.16]">
          <path
            d="M10 46L16 20L28 32L32 14L36 32L48 20L54 46H10Z"
            stroke={color}
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
          <path d="M12 52H52" stroke={color} strokeWidth="1.75" strokeLinecap="round" />
        </svg>
      );
    case "volume_overlord":
      return (
        <svg viewBox="0 0 64 64" fill="none" className="h-24 w-24 opacity-[0.16]">
          <circle cx="32" cy="32" r="21" stroke={color} strokeWidth="1.5" />
          <ellipse cx="32" cy="32" rx="10" ry="21" stroke={color} strokeWidth="1.5" />
          <path d="M11 32H53" stroke={color} strokeWidth="1.5" />
          <path d="M15 21H49M15 43H49" stroke={color} strokeWidth="1.2" strokeDasharray="2 3" />
        </svg>
      );
    case "peak_week_monster":
      return (
        <svg viewBox="0 0 64 64" fill="none" className="h-24 w-24 opacity-[0.18]">
          <path
            d="M35 8L15 36H31L27 56L49 27H33L35 8Z"
            stroke={color}
            strokeWidth="1.75"
            strokeLinejoin="round"
          />
        </svg>
      );
    case "iron_metronome":
      return (
        <svg viewBox="0 0 64 64" fill="none" className="h-24 w-24 opacity-[0.16]">
          <polygon
            points="32,8 52,20 52,44 32,56 12,44 12,20"
            stroke={color}
            strokeWidth="1.75"
          />
          <polygon
            points="32,17 44,24 44,40 32,47 20,40 20,24"
            stroke={color}
            strokeWidth="1.25"
          />
        </svg>
      );
    case "quota_hitman":
      return (
        <svg viewBox="0 0 64 64" fill="none" className="h-24 w-24 opacity-[0.16]">
          <circle cx="32" cy="32" r="20" stroke={color} strokeWidth="1.5" />
          <circle cx="32" cy="32" r="10" stroke={color} strokeWidth="1.5" />
          <path d="M32 6V16M32 48V58M6 32H16M48 32H58" stroke={color} strokeWidth="1.75" strokeLinecap="round" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 64 64" fill="none" className="h-24 w-24 opacity-[0.16]">
          <path
            d="M10 46L24 32L33 39L52 16"
            stroke={color}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M40 16H52V28"
            stroke={color}
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      );
  }
}

export default function FoilAwardCard({
  award,
  onInspectRunner,
}: {
  award: Superlative2026Award;
  onInspectRunner: (runnerId: string) => void;
}) {
  const palette = FOIL_PALETTES[award.foil];
  const reduceMotion = useReducedMotion();
  const [flipped, setFlipped] = useState(false);

  const normX = useMotionValue(0.5);
  const normY = useMotionValue(0.5);

  const smoothX = useSpring(normX, { stiffness: 260, damping: 26, mass: 0.6 });
  const smoothY = useSpring(normY, { stiffness: 260, damping: 26, mass: 0.6 });

  const rotateX = useTransform(smoothY, [0, 1], [8.5, -8.5]);
  const rotateY = useTransform(smoothX, [0, 1], [-9.5, 9.5]);
  const glareX = useTransform(smoothX, [0, 1], ["12%", "88%"]);
  const glareY = useTransform(smoothY, [0, 1], ["10%", "90%"]);
  const sheenShift = useTransform(smoothX, [0, 1], ["-25%", "25%"]);

  const dynamicSpecular = useMotionTemplate`radial-gradient(280px circle at ${glareX} ${glareY}, rgba(255,255,255,0.22) 0%, rgba(${palette.accentRgb}, 0.12) 34%, transparent 72%)`;
  const anisotropicFoil = useMotionTemplate`linear-gradient(118deg, transparent 20%, rgba(${palette.accentRgb}, 0.12) 42%, rgba(255,255,255,0.22) 50%, rgba(${palette.accentRgb}, 0.08) 58%, transparent 80%)`;

  const handlePointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (reduceMotion) return;
      const rect = e.currentTarget.getBoundingClientRect();
      const px = Math.min(1, Math.max(0, (e.clientX - rect.left) / rect.width));
      const py = Math.min(1, Math.max(0, (e.clientY - rect.top) / rect.height));
      normX.set(px);
      normY.set(py);
    },
    [normX, normY, reduceMotion]
  );

  const handlePointerLeave = useCallback(() => {
    normX.set(0.5);
    normY.set(0.5);
  }, [normX, normY]);

  return (
    <div
      style={{ perspective: "1200px" }}
      className="group relative h-[338px] w-full select-none"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <motion.div
        style={
          reduceMotion
            ? undefined
            : {
                rotateX,
                rotateY,
                transformStyle: "preserve-3d",
              }
        }
        className="relative h-full w-full"
      >
        <motion.div
          role="button"
          tabIndex={0}
          aria-pressed={flipped}
          aria-label={`${award.title}: ${award.winnerName} (${award.heroStat} ${award.heroUnit}). Press to flip for top 3 contenders.`}
          onClick={() => setFlipped((f) => !f)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              setFlipped((f) => !f);
            }
          }}
          animate={{ rotateY: flipped ? 180 : 0 }}
          transition={
            reduceMotion
              ? { duration: 0 }
              : { type: "spring", stiffness: 230, damping: 25, mass: 0.85 }
          }
          whileTap={reduceMotion ? undefined : { scale: 0.965 }}
          style={{ transformStyle: "preserve-3d" }}
          className="relative h-full w-full cursor-pointer rounded-[24px] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
        >
          {/* ── FRONT FACE: BRUSHED FOIL COLLECTOR PLAQUE ── */}
          <div
            style={{
              backfaceVisibility: "hidden",
              WebkitBackfaceVisibility: "hidden",
              background: palette.bezelGradient,
              boxShadow: `0 26px 56px -18px rgba(0, 0, 0, 0.88), 0 0 36px -18px rgba(${palette.accentRgb}, 0.34)`,
            }}
            className="absolute inset-0 rounded-[24px] p-[1.5px]"
          >
            {/* Concentric Inner Enamel Well: 24px - 1.5px = 22.5px */}
            <div
              style={{ background: palette.surfaceGradient }}
              className="relative flex h-full w-full flex-col justify-between overflow-hidden rounded-[22.5px] p-5 sm:p-6"
            >
              {/* Top specular overhead rim */}
              <div
                aria-hidden="true"
                style={{
                  background: `linear-gradient(90deg, transparent 8%, rgba(${palette.accentRgb}, 0.65) 50%, transparent 92%)`,
                }}
                className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px]"
              />

              {/* Subtle machined micro-lines texture */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-[0.045]"
                style={{
                  backgroundImage:
                    "repeating-linear-gradient(135deg, rgba(255,255,255,0.6) 0px, rgba(255,255,255,0.6) 1px, transparent 1px, transparent 7px)",
                }}
              />

              {/* Pointer-reactive anisotropic foil sweep & radial specular glare */}
              {!reduceMotion && (
                <>
                  <motion.div
                    aria-hidden="true"
                    style={{
                      background: anisotropicFoil,
                      x: sheenShift,
                    }}
                    className="pointer-events-none absolute -inset-12 opacity-0 mix-blend-screen transition-opacity duration-300 group-hover:opacity-100"
                  />
                  <motion.div
                    aria-hidden="true"
                    style={{ background: dynamicSpecular }}
                    className="pointer-events-none absolute inset-0 opacity-60 mix-blend-screen transition-opacity duration-300 group-hover:opacity-100"
                  />
                </>
              )}

              {/* Engraved Vector Watermark in upper-right chamber */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-2 top-9 transition-transform duration-500 ease-out group-hover:scale-105"
              >
                <AwardCrestWatermark id={award.id} color={palette.accentHex} />
              </div>

              {/* Header: Code Stamp + Foil Metal Spec */}
              <div className="relative z-10 flex items-center justify-between gap-2">
                <span
                  style={{
                    backgroundColor: palette.pillBg,
                    borderColor: palette.pillBorder,
                    color: palette.pillText,
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 font-mono text-[9.5px] font-bold uppercase tracking-[0.16em]"
                >
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 rounded-full"
                    style={{
                      backgroundColor: palette.accentHex,
                      boxShadow: `0 0 8px ${palette.accentHex}`,
                    }}
                  />
                  {award.code}
                </span>
                <span className="font-mono text-[9px] font-semibold uppercase tracking-[0.16em] text-neutral-500">
                  {palette.metalLabel}
                </span>
              </div>

              {/* Center: Award Title & Winner Hero Stat */}
              <div className="relative z-10 my-auto pt-3">
                <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-neutral-400">
                  {award.category}
                </div>
                <h3 className="mt-0.5 text-lg font-black uppercase tracking-tight text-white sm:text-xl">
                  {award.title}
                </h3>

                <div className="mt-3 flex items-baseline gap-2.5">
                  <span
                    style={{
                      backgroundImage: palette.textGradient,
                      WebkitBackgroundClip: "text",
                      backgroundClip: "text",
                      color: "transparent",
                      fontFamily:
                        "var(--font-reg-numeral), var(--font-reg-sans), sans-serif",
                    }}
                    className="text-5xl font-black leading-none tracking-[-0.02em] tabular-nums drop-shadow-[0_6px_18px_rgba(0,0,0,0.65)] sm:text-[54px]"
                  >
                    {award.heroStat}
                  </span>
                  <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-neutral-300">
                    {award.heroUnit}
                  </span>
                </div>
              </div>

              {/* Footer: Winner Nameplate + Flip Cue */}
              <div className="relative z-10 border-t border-white/[0.08] pt-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="font-mono text-[9px] font-bold uppercase tracking-[0.18em] text-neutral-500">
                      2026 Holder
                    </div>
                    <div className="truncate text-base font-black uppercase tracking-wide text-white">
                      {award.winnerName}
                    </div>
                  </div>
                  <span className="shrink-0 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono text-[9.5px] font-semibold uppercase tracking-[0.14em] text-neutral-300 transition-colors duration-150 group-hover:border-white/25 group-hover:text-white">
                    Top 3 ↻
                  </span>
                </div>
                <p className="mt-1.5 line-clamp-2 text-[11.5px] leading-relaxed text-neutral-400">
                  {award.blurb}
                </p>
              </div>
            </div>
          </div>

          {/* ── BACK FACE: LASER-ENGRAVED TOP-3 CONTENDERS ── */}
          <div
            style={{
              backfaceVisibility: "hidden",
              WebkitBackfaceVisibility: "hidden",
              transform: "rotateY(180deg)",
              background: palette.bezelGradient,
              boxShadow: `0 26px 56px -18px rgba(0, 0, 0, 0.92), 0 0 32px -18px rgba(${palette.accentRgb}, 0.28)`,
            }}
            className="absolute inset-0 rounded-[24px] p-[1.5px]"
          >
            <div className="relative flex h-full w-full flex-col justify-between overflow-hidden rounded-[22.5px] bg-gradient-to-b from-[#14171f] via-[#0c0e13] to-[#08090c] p-5 sm:p-6">
              {/* Inner engraved dashed framing */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-3 rounded-[14px] border border-dashed border-white/[0.07]"
              />

              <div className="relative z-10 flex items-start justify-between gap-2">
                <div>
                  <div
                    style={{ color: palette.accentHex }}
                    className="font-mono text-[9.5px] font-bold uppercase tracking-[0.18em]"
                  >
                    {award.code} · PODIUM TAPE
                  </div>
                  <h4 className="mt-0.5 text-base font-black uppercase tracking-tight text-white">
                    {award.title}
                  </h4>
                </div>
                <span className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 font-mono text-[9px] uppercase tracking-[0.14em] text-neutral-400">
                  ↻ Front
                </span>
              </div>

              {/* Top 3 Contender Wells (concentric rounded-[12px] inside 22.5px w/ ~12px inset) */}
              <div
                className="relative z-10 my-auto space-y-2 py-2"
                onClick={(e) => e.stopPropagation()}
              >
                {award.contenders.map((c, idx) => (
                  <button
                    key={`${award.id}-${c.runnerId}`}
                    type="button"
                    onClick={() => onInspectRunner(c.runnerId)}
                    className="flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-[12px] border border-white/[0.08] bg-black/45 px-3 py-2 text-left shadow-[inset_0_1px_0_rgba(255,255,255,0.06)] transition-[background-color,border-color,transform] duration-150 hover:border-white/25 hover:bg-white/[0.07] active:scale-[0.98]"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        style={{
                          color: idx === 0 ? palette.accentHex : "#94a3b8",
                        }}
                        className="w-5 shrink-0 font-mono text-xs font-black tabular-nums"
                      >
                        #{idx + 1}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-xs font-bold uppercase tracking-wide text-white">
                          {c.name}
                        </div>
                        <div className="truncate font-mono text-[10px] text-neutral-400">
                          {c.subLabel}
                        </div>
                      </div>
                    </div>
                    <span
                      style={{
                        color: idx === 0 ? palette.pillText : "#e2e8f0",
                      }}
                      className="shrink-0 font-mono text-xs font-bold tabular-nums"
                    >
                      {c.valueLabel}
                    </span>
                  </button>
                ))}
              </div>

              <div className="relative z-10 flex items-center justify-between border-t border-white/[0.07] pt-2.5 font-mono text-[9.5px] uppercase tracking-[0.14em] text-neutral-500">
                <span>Tap runner to open dossier</span>
                <span>Season 02</span>
              </div>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}
