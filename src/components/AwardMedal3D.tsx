"use client";

import React, { useId } from "react";
import Link from "next/link";
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "motion/react";
import { springs } from "@/lib/motion-tokens";

export type MedalSilhouette =
  | "shield"
  | "crest8"
  | "hexagon"
  | "octagon"
  | "crown12"
  | "sunburst"
  | "teardrop"
  | "diamond"
  | "coin"
  | "doublerim"
  | "trophy"
  | "chronograph52";

export type MedalVisualTheme = {
  silhouette: MedalSilhouette;
  metalName: string;
  auraHex: string;
  auraRgb: string;
  rimStops: [string, string, string, string, string];
  enamelStops: [string, string];
  emblemPrimary: string;
  emblemSecondary: string;
};

export const AWARD_VISUAL_THEMES: Record<string, MedalVisualTheme> = {
  double_tap: {
    silhouette: "shield",
    metalName: "Brushed Silver & Forest Enamel",
    auraHex: "#34d399",
    auraRgb: "52, 211, 153",
    rimStops: ["#f8fafc", "#94a3b8", "#e2e8f0", "#475569", "#cbd5e1"],
    enamelStops: ["#0f2e22", "#06140f"],
    emblemPrimary: "#6ee7b7",
    emblemSecondary: "#e2e8f0",
  },
  monthly_grinder: {
    silhouette: "crest8",
    metalName: "Gunmetal & Emerald Enamel",
    auraHex: "#10b981",
    auraRgb: "16, 185, 129",
    rimStops: ["#d1fae5", "#64748b", "#cbd5e1", "#334155", "#94a3b8"],
    enamelStops: ["#0b3b2c", "#041611"],
    emblemPrimary: "#34d399",
    emblemSecondary: "#a7f3d0",
  },
  six_week_stride: {
    silhouette: "hexagon",
    metalName: "Anodized Titanium & Cobalt Cyan",
    auraHex: "#22d3ee",
    auraRgb: "34, 211, 238",
    rimStops: ["#ecfeff", "#67e8f9", "#e2e8f0", "#0e7490", "#bae6fd"],
    enamelStops: ["#0a2e3d", "#05121a"],
    emblemPrimary: "#67e8f9",
    emblemSecondary: "#ffffff",
  },
  iron_eight: {
    silhouette: "octagon",
    metalName: "Forged Steel & Electric Ice",
    auraHex: "#38bdf8",
    auraRgb: "56, 189, 248",
    rimStops: ["#f0f9ff", "#7dd3fc", "#f8fafc", "#1e3a8a", "#bae6fd"],
    enamelStops: ["#0c2348", "#050c1a"],
    emblemPrimary: "#7dd3fc",
    emblemSecondary: "#e0f2fe",
  },
  centurion_split: {
    silhouette: "crown12",
    metalName: "24K Champagne Gold & Obsidian",
    auraHex: "#d4af37",
    auraRgb: "212, 175, 55",
    rimStops: ["#fef3c7", "#d4af37", "#fde68a", "#785812", "#f3d06b"],
    enamelStops: ["#1f1809", "#090806"],
    emblemPrimary: "#fde68a",
    emblemSecondary: "#d4af37",
  },
  birthday_miles: {
    silhouette: "sunburst",
    metalName: "Rose Gold & Midnight Pearl",
    auraHex: "#f472b6",
    auraRgb: "244, 114, 182",
    rimStops: ["#ffe4e6", "#f4a29e", "#fecdd3", "#883937", "#fbcfe8"],
    enamelStops: ["#2a121f", "#0e060b"],
    emblemPrimary: "#fbcfe8",
    emblemSecondary: "#fda4af",
  },
  monsoon_survival: {
    silhouette: "teardrop",
    metalName: "Storm Slate & Electric Teal",
    auraHex: "#2dd4bf",
    auraRgb: "45, 212, 191",
    rimStops: ["#ccfbf1", "#5eead4", "#cbd5e1", "#115e59", "#99f6e4"],
    enamelStops: ["#082f2c", "#041212"],
    emblemPrimary: "#5eead4",
    emblemSecondary: "#ccfbf1",
  },
  giant_killer: {
    silhouette: "diamond",
    metalName: "Burnished Copper-Gold & Crimson",
    auraHex: "#fb7185",
    auraRgb: "251, 113, 133",
    rimStops: ["#fef08a", "#f97316", "#fecdd3", "#881337", "#fdba74"],
    enamelStops: ["#310b16", "#110408"],
    emblemPrimary: "#fda4af",
    emblemSecondary: "#fde047",
  },
  first_500: {
    silhouette: "coin",
    metalName: "Polished Bronze & Charcoal",
    auraHex: "#d97706",
    auraRgb: "217, 119, 6",
    rimStops: ["#ffedd5", "#d97706", "#fed7aa", "#78350f", "#f59e0b"],
    enamelStops: ["#241407", "#0c0703"],
    emblemPrimary: "#fed7aa",
    emblemSecondary: "#f59e0b",
  },
  first_1000: {
    silhouette: "doublerim",
    metalName: "Sterling Silver & Midnight",
    auraHex: "#cbd5e1",
    auraRgb: "203, 213, 225",
    rimStops: ["#ffffff", "#94a3b8", "#f1f5f9", "#334155", "#e2e8f0"],
    enamelStops: ["#151c28", "#07090e"],
    emblemPrimary: "#f8fafc",
    emblemSecondary: "#94a3b8",
  },
  first_1500: {
    silhouette: "trophy",
    metalName: "24K Gold & Deep Obsidian",
    auraHex: "#eab308",
    auraRgb: "234, 179, 8",
    rimStops: ["#fef9c3", "#eab308", "#fef08a", "#713f12", "#facc15"],
    enamelStops: ["#1d1605", "#070603"],
    emblemPrimary: "#fef08a",
    emblemSecondary: "#eab308",
  },
  unbroken_52: {
    silhouette: "chronograph52",
    metalName: "Prismatic Platinum & Black Diamond",
    auraHex: "#a78bfa",
    auraRgb: "167, 139, 250",
    rimStops: ["#ffffff", "#c4b5fd", "#f5f3ff", "#312e81", "#ddd6fe"],
    enamelStops: ["#171230", "#05040c"],
    emblemPrimary: "#f5f3ff",
    emblemSecondary: "#a78bfa",
  },
};

const LOCKED_THEME: Omit<MedalVisualTheme, "silhouette" | "metalName"> = {
  auraHex: "#64748b",
  auraRgb: "100, 116, 139",
  rimStops: ["#4b5260", "#22262e", "#383d48", "#13151a", "#2d323c"],
  enamelStops: ["#12141a", "#090a0d"],
  emblemPrimary: "#3e4452",
  emblemSecondary: "#282c36",
};

export function getAwardTheme(challengeId: string): MedalVisualTheme {
  return (
    AWARD_VISUAL_THEMES[challengeId] ?? {
      silhouette: "coin",
      metalName: "Brushed Titanium",
      auraHex: "#38bdf8",
      auraRgb: "56, 189, 248",
      rimStops: ["#f8fafc", "#94a3b8", "#e2e8f0", "#475569", "#cbd5e1"],
      enamelStops: ["#111827", "#06080d"],
      emblemPrimary: "#e2e8f0",
      emblemSecondary: "#94a3b8",
    }
  );
}

/** Generates regular / scalloped polygon SVG path centered at (120, 120). */
function polygonPath(sides: number, r: number, rotationDeg = -90): string {
  const pts: string[] = [];
  for (let i = 0; i < sides; i++) {
    const a = ((rotationDeg + (360 / sides) * i) * Math.PI) / 180;
    const x = 120 + r * Math.cos(a);
    const y = 120 + r * Math.sin(a);
    pts.push(`${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return `${pts.join(" ")} Z`;
}

function starCrownPath(points: number, rOuter: number, rInner: number): string {
  const pts: string[] = [];
  const total = points * 2;
  for (let i = 0; i < total; i++) {
    const r = i % 2 === 0 ? rOuter : rInner;
    const a = ((-90 + (360 / total) * i) * Math.PI) / 180;
    const x = 120 + r * Math.cos(a);
    const y = 120 + r * Math.sin(a);
    pts.push(`${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return `${pts.join(" ")} Z`;
}

function renderSilhouetteLayers(
  silhouette: MedalSilhouette,
  rimGradUrl: string,
  innerRimUrl: string,
  enamelUrl: string
) {
  switch (silhouette) {
    case "shield":
      return (
        <>
          <path
            d="M120 18 L200 46 L200 116 C200 168 164 204 120 222 C76 204 40 168 40 116 L40 46 Z"
            fill={rimGradUrl}
          />
          <path
            d="M120 28 L190 53 L190 115 C190 161 158 193 120 210 C82 193 50 161 50 115 L50 53 Z"
            fill={innerRimUrl}
          />
          <path
            d="M120 35 L183 58 L183 114 C183 156 154 185 120 201 C86 185 57 156 57 114 L57 58 Z"
            fill={enamelUrl}
          />
        </>
      );

    case "hexagon":
      return (
        <>
          <path d={polygonPath(6, 102, -90)} fill={rimGradUrl} strokeLinejoin="round" />
          <path d={polygonPath(6, 91, -90)} fill={innerRimUrl} />
          <path d={polygonPath(6, 84, -90)} fill={enamelUrl} />
        </>
      );

    case "octagon":
      return (
        <>
          <path d={polygonPath(8, 102, -67.5)} fill={rimGradUrl} />
          <path d={polygonPath(8, 91, -67.5)} fill={innerRimUrl} />
          <path d={polygonPath(8, 84, -67.5)} fill={enamelUrl} />
        </>
      );

    case "crest8":
      return (
        <>
          <path d={starCrownPath(8, 103, 94)} fill={rimGradUrl} />
          <circle cx="120" cy="120" r="85" fill={innerRimUrl} />
          <circle cx="120" cy="120" r="78" fill={enamelUrl} />
        </>
      );

    case "crown12":
      return (
        <>
          <path d={starCrownPath(12, 104, 95)} fill={rimGradUrl} />
          <circle cx="120" cy="120" r="86" fill={innerRimUrl} />
          <circle cx="120" cy="120" r="79" fill={enamelUrl} />
        </>
      );

    case "sunburst":
      return (
        <>
          <path d={starCrownPath(16, 103, 96)} fill={rimGradUrl} />
          <circle cx="120" cy="120" r="87" fill={innerRimUrl} />
          <circle cx="120" cy="120" r="80" fill={enamelUrl} />
        </>
      );

    case "teardrop":
      return (
        <>
          <path
            d="M120 18 C156 58 198 98 198 142 C198 186 163 220 120 220 C77 220 42 186 42 142 C42 98 84 58 120 18 Z"
            fill={rimGradUrl}
          />
          <path
            d="M120 31 C151 67 187 101 187 141 C187 179 157 209 120 209 C83 209 53 179 53 141 C53 101 89 67 120 31 Z"
            fill={innerRimUrl}
          />
          <path
            d="M120 40 C148 73 180 104 180 141 C180 175 153 202 120 202 C87 202 60 175 60 141 C60 104 92 73 120 40 Z"
            fill={enamelUrl}
          />
        </>
      );

    case "diamond":
      return (
        <>
          <path
            d="M92 22 L148 22 L218 92 L218 148 L148 218 L92 218 L22 148 L22 92 Z"
            fill={rimGradUrl}
          />
          <path
            d="M96 32 L144 32 L208 96 L208 144 L144 208 L96 208 L32 144 L32 96 Z"
            fill={innerRimUrl}
          />
          <path
            d="M99 39 L141 39 L201 99 L201 141 L141 201 L99 201 L39 141 L39 99 Z"
            fill={enamelUrl}
          />
        </>
      );

    case "trophy":
      return (
        <>
          <path d={starCrownPath(10, 104, 96)} fill={rimGradUrl} />
          <path d={polygonPath(10, 88, -90)} fill={innerRimUrl} />
          <circle cx="120" cy="120" r="79" fill={enamelUrl} />
        </>
      );

    case "chronograph52":
      return (
        <>
          <path d={starCrownPath(26, 104, 98)} fill={rimGradUrl} />
          <circle cx="120" cy="120" r="90" fill={innerRimUrl} />
          <circle cx="120" cy="120" r="84" fill={rimGradUrl} />
          <circle cx="120" cy="120" r="78" fill={enamelUrl} />
        </>
      );

    case "doublerim":
      return (
        <>
          <circle cx="120" cy="120" r="102" fill={rimGradUrl} />
          <circle cx="120" cy="120" r="91" fill={innerRimUrl} />
          <circle cx="120" cy="120" r="85" fill={rimGradUrl} />
          <circle cx="120" cy="120" r="78" fill={enamelUrl} />
        </>
      );

    case "coin":
    default:
      return (
        <>
          <circle cx="120" cy="120" r="101" fill={rimGradUrl} />
          <circle cx="120" cy="120" r="90" fill={innerRimUrl} />
          <circle cx="120" cy="120" r="83" fill={enamelUrl} />
        </>
      );
  }
}

function renderCenterEmblem(
  challengeId: string,
  primary: string,
  secondary: string,
  rimGradUrl: string
) {
  switch (challengeId) {
    case "double_tap":
      return (
        <g>
          {/* Twin interlocking precision chevrons */}
          <path
            d="M82 114 L120 76 L158 114"
            fill="none"
            stroke={primary}
            strokeWidth="12"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M82 146 L120 108 L158 146"
            fill="none"
            stroke={secondary}
            strokeWidth="12"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <text
            x="120"
            y="177"
            textAnchor="middle"
            fill={primary}
            fontSize="17"
            fontWeight="800"
            fontFamily="ui-monospace, SFMono-Regular, monospace"
            letterSpacing="2"
          >
            2×WK
          </text>
        </g>
      );

    case "monthly_grinder":
      return (
        <g>
          {/* 4-segment closed Apple-Watch activity ring */}
          <circle
            cx="120"
            cy="120"
            r="46"
            fill="none"
            stroke={primary}
            strokeWidth="12"
            strokeDasharray="62 10.2"
            strokeLinecap="round"
          />
          <circle
            cx="120"
            cy="120"
            r="30"
            fill="none"
            stroke={secondary}
            strokeOpacity="0.35"
            strokeWidth="2"
          />
          <text
            x="120"
            y="128"
            textAnchor="middle"
            fill="#ffffff"
            fontSize="26"
            fontWeight="800"
            fontFamily="system-ui, -apple-system, sans-serif"
          >
            4W
          </text>
        </g>
      );

    case "six_week_stride":
      return (
        <g>
          {/* 6-lane stadium track curves + bold 6 */}
          {[56, 47, 38].map((r, i) => (
            <circle
              key={r}
              cx="120"
              cy="120"
              r={r}
              fill="none"
              stroke={i === 0 ? primary : secondary}
              strokeOpacity={0.85 - i * 0.24}
              strokeWidth="3.5"
              strokeDasharray="180 40"
              transform={`rotate(${-35 + i * 22} 120 120)`}
            />
          ))}
          <text
            x="120"
            y="133"
            textAnchor="middle"
            fill={primary}
            fontSize="44"
            fontWeight="800"
            fontFamily="system-ui, -apple-system, sans-serif"
          >
            6
          </text>
          <text
            x="120"
            y="153"
            textAnchor="middle"
            fill={secondary}
            fillOpacity="0.8"
            fontSize="11"
            fontWeight="700"
            fontFamily="ui-monospace, SFMono-Regular, monospace"
            letterSpacing="2.5"
          >
            WEEKS
          </text>
        </g>
      );

    case "iron_eight":
      return (
        <g>
          {/* Sculpted continuous figure-8 loop */}
          <circle
            cx="120"
            cy="95"
            r="24"
            fill="none"
            stroke={rimGradUrl}
            strokeWidth="12"
          />
          <circle
            cx="120"
            cy="143"
            r="27"
            fill="none"
            stroke={primary}
            strokeWidth="12"
          />
          <circle cx="120" cy="95" r="24" fill="none" stroke={secondary} strokeWidth="3" />
        </g>
      );

    case "centurion_split":
      return (
        <g>
          {/* 12-ray crown star + embossed XII / 12 */}
          <path
            d={starCrownPath(12, 62, 46)}
            fill="none"
            stroke={secondary}
            strokeWidth="2.5"
            strokeOpacity="0.65"
          />
          <path
            d="M84 142 C76 122 82 96 98 84 M156 142 C164 122 158 96 142 84"
            fill="none"
            stroke={primary}
            strokeWidth="4.5"
            strokeLinecap="round"
          />
          <text
            x="120"
            y="129"
            textAnchor="middle"
            fill={primary}
            fontSize="38"
            fontWeight="800"
            fontFamily="system-ui, -apple-system, sans-serif"
            letterSpacing="-1"
          >
            12
          </text>
          <text
            x="120"
            y="150"
            textAnchor="middle"
            fill={secondary}
            fontSize="11"
            fontWeight="700"
            fontFamily="ui-monospace, SFMono-Regular, monospace"
            letterSpacing="2.2"
          >
            TITAN
          </text>
        </g>
      );

    case "birthday_miles":
      return (
        <g>
          {/* 8-point compass / spark star */}
          <path
            d={starCrownPath(8, 56, 22)}
            fill={rimGradUrl}
            stroke={primary}
            strokeWidth="2"
          />
          <circle cx="120" cy="120" r="10" fill={primary} />
        </g>
      );

    case "monsoon_survival":
      return (
        <g>
          {/* Sculpted droplet + diagonal rain streaks */}
          <path
            d="M120 78 C136 101 150 119 150 138 C150 155 137 168 120 168 C103 168 90 155 90 138 C90 119 104 101 120 78 Z"
            fill="none"
            stroke={primary}
            strokeWidth="8"
          />
          <path
            d="M112 138 C112 146 117 152 125 153"
            fill="none"
            stroke={secondary}
            strokeWidth="4"
            strokeLinecap="round"
          />
        </g>
      );

    case "giant_killer":
      return (
        <g>
          {/* Precision lightning bolt */}
          <path
            d="M130 68 L92 126 L121 126 L110 172 L150 112 L121 112 Z"
            fill={secondary}
            stroke={primary}
            strokeWidth="3"
            strokeLinejoin="round"
          />
        </g>
      );

    case "first_500":
    case "first_1000":
    case "first_1500": {
      const label =
        challengeId === "first_500"
          ? "500"
          : challengeId === "first_1000"
          ? "1000"
          : "1500";
      const fontSize = label.length === 3 ? "42" : "34";
      return (
        <g>
          <path
            d="M84 92 L120 70 L156 92"
            fill="none"
            stroke={secondary}
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <text
            x="120"
            y="132"
            textAnchor="middle"
            fill={primary}
            fontSize={fontSize}
            fontWeight="800"
            fontFamily="system-ui, -apple-system, sans-serif"
            letterSpacing="-1.5"
          >
            {label}
          </text>
          <text
            x="120"
            y="156"
            textAnchor="middle"
            fill={secondary}
            fontSize="12"
            fontWeight="700"
            fontFamily="ui-monospace, SFMono-Regular, monospace"
            letterSpacing="3"
          >
            KM FIRST
          </text>
        </g>
      );
    }

    case "unbroken_52":
      return (
        <g>
          {/* 52-week precision chronograph tick ring (circumference 2*pi*58 ≈ 364.4 -> 364.4/52 ≈ 7.01) */}
          <circle
            cx="120"
            cy="120"
            r="58"
            fill="none"
            stroke={secondary}
            strokeWidth="5"
            strokeDasharray="2.2 4.808"
            strokeOpacity="0.9"
          />
          {/* Inner diamond facet */}
          <path
            d="M120 72 L162 120 L120 168 L78 120 Z"
            fill="none"
            stroke={secondary}
            strokeOpacity="0.4"
            strokeWidth="2"
          />
          <text
            x="120"
            y="129"
            textAnchor="middle"
            fill={primary}
            fontSize="42"
            fontWeight="800"
            fontFamily="system-ui, -apple-system, sans-serif"
            letterSpacing="-1.5"
          >
            52
          </text>
          <text
            x="120"
            y="149"
            textAnchor="middle"
            fill={secondary}
            fontSize="9.5"
            fontWeight="800"
            fontFamily="ui-monospace, SFMono-Regular, monospace"
            letterSpacing="2.2"
          >
            UNBROKEN
          </text>
        </g>
      );

    default:
      return <circle cx="120" cy="120" r="34" fill={primary} />;
  }
}

export type MedalUnlockerItem = {
  runnerId?: string;
  name: string;
  whenLabel: string;
  detail: string;
};

interface AwardMedalSvgProps {
  challengeId: string;
  unlocked: boolean;
  className?: string;
}

export function AwardMedalSvg({
  challengeId,
  unlocked,
  className = "h-full w-full",
}: AwardMedalSvgProps) {
  const uid = useId().replace(/:/g, "");
  const baseTheme = getAwardTheme(challengeId);
  const palette = unlocked ? baseTheme : { ...LOCKED_THEME, silhouette: baseTheme.silhouette };

  const rimId = `rim-${uid}`;
  const innerRimId = `inrim-${uid}`;
  const enamelId = `enamel-${uid}`;
  const sheenId = `sheen-${uid}`;

  return (
    <svg
      viewBox="0 0 240 240"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={rimId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor={palette.rimStops[0]} />
          <stop offset="26%" stopColor={palette.rimStops[1]} />
          <stop offset="50%" stopColor={palette.rimStops[2]} />
          <stop offset="76%" stopColor={palette.rimStops[3]} />
          <stop offset="100%" stopColor={palette.rimStops[4]} />
        </linearGradient>

        <linearGradient id={innerRimId} x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={palette.rimStops[3]} />
          <stop offset="55%" stopColor="#090a0f" />
          <stop offset="100%" stopColor={palette.rimStops[1]} />
        </linearGradient>

        <radialGradient id={enamelId} cx="38%" cy="30%" r="72%">
          <stop offset="0%" stopColor={palette.enamelStops[0]} />
          <stop offset="100%" stopColor={palette.enamelStops[1]} />
        </radialGradient>

        <linearGradient id={sheenId} x1="0%" y1="0%" x2="85%" y2="85%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity={unlocked ? "0.28" : "0.08"} />
          <stop offset="42%" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity={unlocked ? "0.08" : "0.02"} />
        </linearGradient>
      </defs>

      {/* Machined outer & inner bevels + deep enamel core */}
      {renderSilhouetteLayers(
        baseTheme.silhouette,
        `url(#${rimId})`,
        `url(#${innerRimId})`,
        `url(#${enamelId})`
      )}

      {/* Micro-lathed inner groove */}
      <circle
        cx="120"
        cy="120"
        r="68"
        fill="none"
        stroke={palette.emblemSecondary}
        strokeOpacity={unlocked ? "0.2" : "0.1"}
        strokeWidth="1.2"
        strokeDasharray="3 4"
      />

      {/* Sculpted center emblem */}
      <g opacity={unlocked ? 1 : 0.72}>
        {renderCenterEmblem(
          challengeId,
          palette.emblemPrimary,
          palette.emblemSecondary,
          `url(#${rimId})`
        )}
      </g>

      {/* Top-left crystal specular gloss */}
      <circle cx="120" cy="120" r="76" fill={`url(#${sheenId})`} pointerEvents="none" />
    </svg>
  );
}

interface HeroInteractiveMedalProps {
  challengeId: string;
  title: string;
  bountyLabel: string;
  stampLabel: string;
  unlocked: boolean;
  flipped: boolean;
  onToggleFlip: () => void;
  unlockers: MedalUnlockerItem[];
  onSelectRunner?: (runnerId: string) => void;
}

/**
 * Interactive 3D Pedestal Medallion:
 * - Pointer-tracked ±11° specular tilt via zero-re-render motion values
 * - Multi-plate preserve-3d coin rim thickness
 * - Tap-to-rotate 180° Y-axis spring flip revealing the engraved unlocked-runners reverse face
 */
export function HeroInteractiveMedal({
  challengeId,
  title,
  bountyLabel,
  stampLabel,
  unlocked,
  flipped,
  onToggleFlip,
  unlockers,
  onSelectRunner,
}: HeroInteractiveMedalProps) {
  const reduceMotion = useReducedMotion();
  const theme = getAwardTheme(challengeId);

  const ptrX = useMotionValue(0);
  const ptrY = useMotionValue(0);
  const smoothX = useSpring(ptrX, springs.gentle);
  const smoothY = useSpring(ptrY, springs.gentle);

  const tiltRotateX = useTransform(smoothY, [-0.5, 0.5], [11, -11]);
  const tiltRotateY = useTransform(smoothX, [-0.5, 0.5], [-12, 12]);
  const sheenX = useTransform(smoothX, [-0.5, 0.5], ["15%", "85%"]);
  const sheenY = useTransform(smoothY, [-0.5, 0.5], ["15%", "85%"]);
  const dynamicGlare = useMotionTemplate`radial-gradient(150px circle at ${sheenX} ${sheenY}, rgba(255,255,255,${
    unlocked ? "0.26" : "0.1"
  }), transparent 70%)`;

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (reduceMotion) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    ptrX.set((e.clientX - rect.left) / rect.width - 0.5);
    ptrY.set((e.clientY - rect.top) / rect.height - 0.5);
  };

  const resetPointer = () => {
    ptrX.set(0);
    ptrY.set(0);
  };

  const borderColor = unlocked
    ? `rgba(${theme.auraRgb}, 0.42)`
    : "rgba(255, 255, 255, 0.14)";

  return (
    <div
      className="relative mx-auto flex h-[252px] w-[252px] select-none items-center justify-center sm:h-[284px] sm:w-[284px]"
      style={{ perspective: "1200px" }}
      onPointerMove={handlePointerMove}
      onPointerLeave={resetPointer}
    >
      {/* Pedestal Floor Aura Reflection */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-5 h-12 w-48 rounded-full blur-2xl transition-colors duration-500"
        style={{
          backgroundColor: unlocked
            ? `rgba(${theme.auraRgb}, 0.34)`
            : "rgba(148, 163, 184, 0.12)",
        }}
      />

      {/* Outer Pointer-Tilt Gimbal */}
      <motion.div
        style={
          reduceMotion
            ? undefined
            : {
                rotateX: tiltRotateX,
                rotateY: tiltRotateY,
                transformStyle: "preserve-3d",
              }
        }
        className="relative h-full w-full"
      >
        {/* Inner 180° Y-Axis Flip Body */}
        <motion.div
          role="button"
          tabIndex={0}
          aria-pressed={flipped}
          aria-label={`${title} medal. ${
            flipped
              ? "Showing unlocked runners on back. Activate to flip to front."
              : "Activate to rotate medal and see runners who unlocked it."
          }`}
          onClick={onToggleFlip}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onToggleFlip();
            }
          }}
          animate={{ rotateY: flipped ? 180 : 0 }}
          transition={
            reduceMotion
              ? { duration: 0 }
              : { type: "spring", stiffness: 220, damping: 24, mass: 0.9 }
          }
          whileTap={reduceMotion ? undefined : { scale: 0.96 }}
          style={{ transformStyle: "preserve-3d" }}
          className="relative h-full w-full cursor-pointer rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
        >
          {/* Mid-plane coin thickness rim plates (visible mid-rotation) */}
          <div
            aria-hidden="true"
            style={{
              transform: "translateZ(-3px)",
              backfaceVisibility: "hidden",
            }}
            className="pointer-events-none absolute inset-4 rounded-full opacity-45 blur-[0.5px]"
          >
            <AwardMedalSvg challengeId={challengeId} unlocked={unlocked} />
          </div>

          {/* ── FRONT FACE: SCULPTED 3D MEDALLION ── */}
          <div
            style={{
              backfaceVisibility: "hidden",
              WebkitBackfaceVisibility: "hidden",
              transform: "translateZ(3px)",
            }}
            className="absolute inset-0 flex items-center justify-center drop-shadow-[0_24px_38px_rgba(0,0,0,0.75)]"
          >
            <AwardMedalSvg challengeId={challengeId} unlocked={unlocked} />
            {!reduceMotion && (
              <motion.div
                aria-hidden="true"
                style={{ background: dynamicGlare }}
                className="pointer-events-none absolute inset-6 rounded-full mix-blend-screen"
              />
            )}
          </div>

          {/* ── BACK FACE: LASER-ENGRAVED REVERSE ROSTER ── */}
          <div
            style={{
              backfaceVisibility: "hidden",
              WebkitBackfaceVisibility: "hidden",
              transform: "rotateY(180deg) translateZ(3px)",
              borderColor,
              boxShadow: unlocked
                ? `inset 0 1px 1px rgba(255,255,255,0.22), inset 0 0 28px rgba(${theme.auraRgb},0.14), 0 24px 44px rgba(0,0,0,0.8)`
                : "inset 0 1px 1px rgba(255,255,255,0.12), 0 24px 44px rgba(0,0,0,0.8)",
            }}
            className="absolute inset-2 flex flex-col items-center justify-between overflow-hidden rounded-full border-2 bg-gradient-to-b from-[#171a21] via-[#0d0f14] to-[#08090c] px-8 py-7 text-center sm:inset-2.5 sm:px-10 sm:py-8"
          >
            {/* Engraved inner lathe ring */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-2.5 rounded-full border border-dashed border-white/[0.08]"
            />

            {/* Top Stamp (inscribed within upper circle chord) */}
            <div className="relative z-10 flex max-w-[156px] flex-col items-center gap-0.5 sm:max-w-[182px]">
              <span
                className="rounded-full border px-2.5 py-0.5 font-mono text-[9.5px] font-semibold uppercase tracking-[0.12em]"
                style={{
                  borderColor,
                  color: unlocked ? theme.emblemPrimary : "#94a3b8",
                  backgroundColor: unlocked
                    ? `rgba(${theme.auraRgb}, 0.10)`
                    : "rgba(255,255,255,0.03)",
                }}
              >
                {bountyLabel}
              </span>
              <span className="mt-1 truncate text-[13px] font-semibold leading-tight tracking-tight text-white sm:text-sm">
                {title}
              </span>
              <span className="truncate font-mono text-[8.5px] uppercase tracking-[0.15em] text-[#8a8f98] sm:text-[9px]">
                {stampLabel}
              </span>
            </div>

            {/* Center Engraved Unlocked Runners + Week Achieved */}
            <div
              className="relative z-10 my-1 flex max-h-[96px] w-full max-w-[172px] flex-col items-center justify-center overflow-y-auto [scrollbar-width:none] sm:max-h-[114px] sm:max-w-[198px]"
              onClick={(e) => e.stopPropagation()}
            >
              {unlockers.length === 0 ? (
                <div className="space-y-0.5 py-1">
                  <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#8a8f98]">
                    Unclaimed So Far
                  </div>
                  <p className="text-[11px] leading-snug text-[#9aa1ad]">
                    No runner has locked this award yet.
                  </p>
                </div>
              ) : unlockers.length <= 3 ? (
                <div className="flex w-full flex-col gap-1.5">
                  {unlockers.map((u) => {
                    const rowInner = (
                      <>
                        <span className="truncate text-xs font-semibold text-white">
                          {u.name}
                        </span>
                        <span
                          className="shrink-0 font-mono text-[10.5px] font-semibold tabular-nums"
                          style={{ color: unlocked ? theme.emblemPrimary : "#cbd5e1" }}
                        >
                          {u.whenLabel}
                        </span>
                      </>
                    );

                    return u.runnerId && onSelectRunner ? (
                      <button
                        key={`${u.name}-${u.whenLabel}`}
                        type="button"
                        onClick={() => onSelectRunner(u.runnerId!)}
                        title={u.detail}
                        className="flex w-full cursor-pointer items-center justify-between gap-2 rounded-lg border border-white/12 bg-white/[0.06] px-3 py-1.5 text-left transition-[background-color,transform] duration-150 hover:bg-white/[0.13] active:scale-[0.97]"
                      >
                        {rowInner}
                      </button>
                    ) : (
                      <Link
                        key={`${u.name}-${u.whenLabel}`}
                        href={`/runners/${encodeURIComponent(u.name)}`}
                        title={u.detail}
                        className="flex w-full items-center justify-between gap-2 rounded-lg border border-white/12 bg-white/[0.06] px-3 py-1.5 text-left transition-colors hover:bg-white/[0.13]"
                      >
                        {rowInner}
                      </Link>
                    );
                  })}
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-center gap-1.5">
                  {unlockers.map((u) =>
                    u.runnerId && onSelectRunner ? (
                      <button
                        key={`${u.name}-${u.whenLabel}`}
                        type="button"
                        onClick={() => onSelectRunner(u.runnerId!)}
                        title={u.detail}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.06] px-2.5 py-1 text-[11px] font-medium text-white transition-[background-color,transform] duration-150 hover:bg-white/[0.14] active:scale-[0.96]"
                      >
                        <span>{u.name}</span>
                        <span
                          className="font-mono text-[10px] tabular-nums"
                          style={{ color: unlocked ? theme.emblemPrimary : "#94a3b8" }}
                        >
                          {u.whenLabel}
                        </span>
                      </button>
                    ) : (
                      <Link
                        key={`${u.name}-${u.whenLabel}`}
                        href={`/runners/${encodeURIComponent(u.name)}`}
                        title={u.detail}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-white/12 bg-white/[0.06] px-2.5 py-1 text-[11px] font-medium text-white transition-colors hover:bg-white/[0.14]"
                      >
                        <span>{u.name}</span>
                        <span className="font-mono text-[10px] tabular-nums text-[#94a3b8]">
                          {u.whenLabel}
                        </span>
                      </Link>
                    )
                  )}
                </div>
              )}
            </div>

            {/* Narrow Centered Bottom Flip Stamp (never clips against circular rim) */}
            <span className="relative z-10 font-mono text-[9px] uppercase tracking-[0.14em] text-[#8a8f98]">
              ↻ Flip
            </span>
          </div>
        </motion.div>
      </motion.div>
    </div>
  );
}
