"use client";

import React, { useMemo, useRef } from "react";
import { motion } from "framer-motion";
import type { StationId } from "@/components/AudioProvider";

export type WheelOption = {
  id: StationId | "off";
  label: string;
  freq: string;
  genre: string;
  sampleTrack: string;
  accent: string;
};

export const WHEEL_OPTIONS: readonly WheelOption[] = [
  {
    id: "techno",
    label: "TECHNO BNKR",
    freq: "94.3 FM",
    genre: "Dark Synth · Techno",
    sampleTrack: "No Return — Artificial Intelligence",
    accent: "#22d3ee",
  },
  {
    id: "tamil",
    label: "TAMIL HEAT",
    freq: "101.7 FM",
    genre: "Kollywood · Mass Beats",
    sampleTrack: "Lokiverse — Anirudh",
    accent: "#f59e0b",
  },
  {
    id: "off",
    label: "RADIO OFF",
    freq: "MUTE",
    genre: "Silent Telemetry",
    sampleTrack: "Enter without audio",
    accent: "#71717a",
  },
  {
    id: "hiphop",
    label: "BEAST MODE",
    freq: "106.5 FM",
    genre: "Trap · Heavy 808s",
    sampleTrack: "HELICOPTER — A$AP Rocky",
    accent: "#ef4444",
  },
] as const;

interface RadioWheelProps {
  selectedIndex: number;
  onSelectIndex: (idx: number) => void;
  onConfirm: (idx: number) => void;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

/**
 * Builds an annular SVG wedge path between innerR and outerR.
 */
function describeDonutWedge(
  cx: number,
  cy: number,
  innerR: number,
  outerR: number,
  startAngle: number,
  endAngle: number
) {
  const outerStart = polarToCartesian(cx, cy, outerR, endAngle);
  const outerEnd = polarToCartesian(cx, cy, outerR, startAngle);
  const innerStart = polarToCartesian(cx, cy, innerR, endAngle);
  const innerEnd = polarToCartesian(cx, cy, innerR, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? "0" : "1";

  return [
    "M", outerStart.x, outerStart.y,
    "A", outerR, outerR, 0, largeArc, 0, outerEnd.x, outerEnd.y,
    "L", innerEnd.x, innerEnd.y,
    "A", innerR, innerR, 0, largeArc, 1, innerStart.x, innerStart.y,
    "Z",
  ].join(" ");
}

export default function RadioWheel({
  selectedIndex,
  onSelectIndex,
  onConfirm,
}: RadioWheelProps) {
  const wheelRef = useRef<HTMLDivElement>(null);
  const activeOption = WHEEL_OPTIONS[selectedIndex] ?? WHEEL_OPTIONS[0];

  const sectors = useMemo(() => {
    // 4 wedges centered at Top (0°), Right (90°), Bottom (180°), Left (270°)
    const gap = 4.5;
    const span = 90 - gap;
    return WHEEL_OPTIONS.map((opt, idx) => {
      const centerAngle = idx * 90;
      const startAngle = centerAngle - span / 2;
      const endAngle = centerAngle + span / 2;
      const path = describeDonutWedge(160, 160, 74, 148, startAngle, endAngle);
      const outerArc = describeDonutWedge(160, 160, 144, 150, startAngle, endAngle);
      const labelPos = polarToCartesian(160, 160, 111, centerAngle);
      return { opt, idx, path, outerArc, labelPos };
    });
  }, []);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch") return; // Touch uses direct tap
    const rect = wheelRef.current?.getBoundingClientRect();
    if (!rect) return;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = e.clientX - cx;
    const dy = e.clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist < 42) return; // Ignore center hub deadzone

    // Convert atan2 into clockwise degrees from 12 o'clock (0° = Top)
    let deg = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
    if (deg < 0) deg += 360;
    const sectorIdx = Math.round(deg / 90) % 4;
    if (sectorIdx !== selectedIndex) {
      onSelectIndex(sectorIdx);
    }
  };

  return (
    <div className="flex flex-col items-center gap-4 select-none">
      {/* Radial Wheel Container */}
      <div
        ref={wheelRef}
        onPointerMove={handlePointerMove}
        className="relative w-[264px] h-[264px] sm:w-[320px] sm:h-[320px] max-w-full"
      >
        <svg viewBox="0 0 320 320" className="w-full h-full overflow-visible">
          {/* Outer subtle dial ring */}
          <circle
            cx="160"
            cy="160"
            r="154"
            fill="none"
            stroke="rgba(255,255,255,0.06)"
            strokeWidth="1"
            strokeDasharray="3 5"
          />

          {sectors.map(({ opt, idx, path, outerArc, labelPos }) => {
            const isSelected = idx === selectedIndex;
            return (
              <g
                key={opt.id}
                onClick={() => {
                  if (isSelected) {
                    onConfirm(idx);
                  } else {
                    onSelectIndex(idx);
                  }
                }}
                className="cursor-pointer"
              >
                <path
                  d={path}
                  fill={
                    isSelected
                      ? "rgba(255,255,255,0.11)"
                      : "rgba(15,15,18,0.86)"
                  }
                  stroke={
                    isSelected ? opt.accent : "rgba(255,255,255,0.09)"
                  }
                  strokeWidth={isSelected ? 1.75 : 1}
                  style={{
                    transition: "fill 140ms ease, stroke 140ms ease",
                    filter: isSelected
                      ? `drop-shadow(0 0 14px ${opt.accent}45)`
                      : "none",
                  }}
                />
                {isSelected && (
                  <path d={outerArc} fill={opt.accent} opacity={0.95} />
                )}

                {/* Station Label inside wedge */}
                <text
                  x={labelPos.x}
                  y={labelPos.y - 4}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill={isSelected ? "#ffffff" : "#a1a1aa"}
                  fontSize="10"
                  fontWeight="800"
                  letterSpacing="0.09em"
                  style={{ pointerEvents: "none" }}
                >
                  {opt.label}
                </text>
                <text
                  x={labelPos.x}
                  y={labelPos.y + 11}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fill={isSelected ? opt.accent : "#52525b"}
                  fontSize="8.5"
                  fontWeight="700"
                  letterSpacing="0.14em"
                  style={{ pointerEvents: "none" }}
                >
                  {opt.freq}
                </text>
              </g>
            );
          })}
        </svg>

        {/* Center GTA-Style Hub */}
        <motion.button
          type="button"
          whileTap={{ scale: 0.95 }}
          onClick={() => onConfirm(selectedIndex)}
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[112px] h-[112px] sm:w-[132px] sm:h-[132px] rounded-full bg-[#09090b] border border-white/15 hover:border-white/35 flex flex-col items-center justify-center text-center px-2.5 sm:px-3 shadow-[0_0_30px_rgba(0,0,0,0.85)] cursor-pointer transition-colors"
          style={{
            boxShadow: `0 0 28px ${activeOption.accent}22, inset 0 0 18px rgba(255,255,255,0.03)`,
          }}
        >
          <span
            className="text-[9px] font-bold tracking-[0.22em] uppercase"
            style={{ color: activeOption.accent }}
          >
            {activeOption.freq}
          </span>
          <span className="text-xs font-black tracking-wider text-white uppercase mt-1 leading-tight">
            {activeOption.label}
          </span>
          <span className="text-[9px] text-zinc-400 mt-1 line-clamp-1 max-w-full">
            {activeOption.genre}
          </span>
          <span
            className="mt-2 px-2.5 py-0.5 rounded-full text-[9px] font-black tracking-[0.16em] uppercase"
            style={{
              background: activeOption.accent,
              color: activeOption.id === "off" ? "#fff" : "#09090b",
            }}
          >
            Tune In →
          </span>
        </motion.button>
      </div>

      {/* Now Playing Preview Strip */}
      <div className="text-center space-y-1">
        <div className="text-[10px] text-zinc-300 tracking-wider uppercase font-bold">
          {activeOption.sampleTrack}
        </div>
        <div className="text-[9px] text-zinc-500 uppercase tracking-[0.2em]">
          Aim / Tap wedge or press Enter to launch
        </div>
      </div>
    </div>
  );
}
