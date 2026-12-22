import type { ReactNode } from "react";
import Link from "next/link";
import Backdrop from "./Backdrop";
import Countdown from "./Countdown";
import { regFontVariables } from "./fonts";
import {
  getRunnerAura,
  hasKnownHouseAura,
} from "@/components/season2026/runnerAura";
import { get2026SeedRank } from "@/lib/league2027";
import {
  CLUB_SHARE,
  ENTRY_FEE,
  MIN_PLEDGE_KM,
  POT_SHARE,
  formatClosingDate,
  getTimeLeft,
  type RegistrationStatus,
} from "@/lib/registration";

function statusLabel(status: RegistrationStatus, serverNow: number) {
  if (status === "closed") return "Registrations closed";
  if (status === "closing-soon") {
    const { days } = getTimeLeft(serverNow);
    if (days === 0) return "Closes today";
    return `Closes in ${days} ${days === 1 ? "day" : "days"}`;
  }
  return "Registrations 2027";
}

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

function DivisionPreviewDock({
  name,
  pledge,
  isVeteran,
}: {
  name: string;
  pledge: number;
  isVeteran?: boolean | null;
}) {
  const trimmed = name.trim();
  const hasName = trimmed.length > 0;
  const seed = hasName ? get2026SeedRank(trimmed) : null;
  const isPremier = seed !== null && seed <= 6;
  const isSeededChallenger = seed !== null && seed > 6;

  // Visual theme transitions smoothly as the runner types their name:
  // Idle (calm slate) -> Challengers / Debutant (electric teal) -> Premier Top 6 (24k brushed gold)
  const theme = isPremier
    ? {
        accentHex: "#f5d77a",
        badgeText: "Premier League · Split 01",
        subText: `2026 Seed #${seed} · Top-6 seat reserved`,
        cardBg:
          "radial-gradient(120% 140% at 0% 0%, rgba(245, 215, 122, 0.18) 0%, rgba(212, 175, 55, 0.05) 48%, rgba(8, 10, 14, 0.92) 100%)",
        rimGradient:
          "linear-gradient(90deg, rgba(245,215,122,0.12) 0%, rgba(255,251,235,0.88) 26%, rgba(245,215,122,0.22) 75%, transparent 100%)",
        borderColor: "rgba(245, 215, 122, 0.38)",
        emblemBg:
          "linear-gradient(160deg, rgba(254, 240, 138, 0.28) 0%, rgba(161, 98, 7, 0.22) 100%)",
        emblemBorder: "rgba(254, 240, 138, 0.55)",
        pillBg: "rgba(245, 215, 122, 0.13)",
        pillBorder: "rgba(245, 215, 122, 0.34)",
        glow: "0 14px 36px -14px rgba(245, 215, 122, 0.32), inset 0 1px 0 rgba(255, 251, 235, 0.35)",
      }
    : hasName
    ? {
        accentHex: "#5eead4",
        badgeText: "Challengers League · Split 01",
        subText: isSeededChallenger
          ? `2026 Seed #${seed} · Call-up standby`
          : isVeteran
          ? "Returning veteran · Fighting for promotion"
          : "Season 03 contender · Opening grid",
        cardBg:
          "radial-gradient(120% 140% at 0% 0%, rgba(45, 212, 191, 0.17) 0%, rgba(20, 184, 166, 0.05) 48%, rgba(8, 10, 14, 0.92) 100%)",
        rimGradient:
          "linear-gradient(90deg, rgba(94,234,212,0.12) 0%, rgba(204,251,241,0.85) 26%, rgba(45,212,191,0.20) 75%, transparent 100%)",
        borderColor: "rgba(94, 234, 212, 0.34)",
        emblemBg:
          "linear-gradient(160deg, rgba(94, 234, 212, 0.24) 0%, rgba(15, 118, 110, 0.22) 100%)",
        emblemBorder: "rgba(94, 234, 212, 0.48)",
        pillBg: "rgba(45, 212, 191, 0.12)",
        pillBorder: "rgba(94, 234, 212, 0.32)",
        glow: "0 14px 36px -14px rgba(45, 212, 191, 0.28), inset 0 1px 0 rgba(204, 251, 241, 0.28)",
      }
    : {
        accentHex: "#a5f3fc",
        badgeText: "2027 Starting Grid",
        subText: "Top 6 from 2026 start in Premier · Everyone else battles in Challengers",
        cardBg:
          "linear-gradient(180deg, rgba(16, 19, 26, 0.86) 0%, rgba(8, 10, 14, 0.94) 100%)",
        rimGradient:
          "linear-gradient(90deg, transparent 0%, rgba(165,243,252,0.32) 30%, transparent 100%)",
        borderColor: "rgba(255, 255, 255, 0.10)",
        emblemBg:
          "linear-gradient(180deg, rgba(255, 255, 255, 0.07) 0%, rgba(255, 255, 255, 0.02) 100%)",
        emblemBorder: "rgba(255, 255, 255, 0.14)",
        pillBg: "rgba(255, 255, 255, 0.05)",
        pillBorder: "rgba(255, 255, 255, 0.11)",
        glow: "inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 10px 26px -14px rgba(0, 0, 0, 0.75)",
      };

  const weeklyKm = pledge > 0 ? (pledge / 52).toFixed(1) : null;
  const monogram = hasName ? trimmed.slice(0, 2).toUpperCase() : "27";

  return (
    <footer
      aria-label="2027 division preview"
      className="border-t border-white/[0.07] bg-black/30 p-3 sm:p-4"
    >
      {/* Concentric outer reg-frame (22px) - 6px/8px inset -> 16px inner machined dock */}
      <div
        style={{
          background: theme.cardBg,
          borderColor: theme.borderColor,
          boxShadow: theme.glow,
        }}
        className="relative overflow-hidden rounded-2xl border px-3.5 py-3.5 transition-[border-color,box-shadow] duration-300 sm:px-5 sm:py-4"
      >
        {/* Top metallic specular highlight line */}
        <span
          aria-hidden="true"
          style={{ background: theme.rimGradient }}
          className="pointer-events-none absolute inset-x-0 top-0 h-[1.5px]"
        />

        <div className="flex flex-col gap-3.5 sm:flex-row sm:items-center sm:justify-between">
          {/* Left: Sculpted Seed / Monogram Tile + Live Division Readout */}
          <div className="flex min-w-0 items-center gap-3.5">
            <div
              aria-hidden="true"
              style={{
                background: theme.emblemBg,
                borderColor: theme.emblemBorder,
                color: theme.accentHex,
              }}
              className="flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-xl border shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_6px_16px_-6px_rgba(0,0,0,0.7)] transition-[border-color,color] duration-300"
            >
              {seed !== null ? (
                <>
                  <span className="font-mono text-[8.5px] font-bold uppercase tracking-[0.14em] opacity-80">
                    Seed
                  </span>
                  <span className="reg-num text-base font-black leading-none">
                    #{seed}
                  </span>
                </>
              ) : (
                <span className="reg-num text-sm font-black tracking-tight">
                  {monogram}
                </span>
              )}
            </div>

            <div className="min-w-0 flex-1 text-left">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  style={{
                    backgroundColor: theme.pillBg,
                    borderColor: theme.pillBorder,
                    color: theme.accentHex,
                  }}
                  className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-[0.14em] transition-colors duration-300"
                >
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 rounded-full"
                    style={{
                      backgroundColor: theme.accentHex,
                      boxShadow: hasName ? `0 0 8px ${theme.accentHex}` : "none",
                    }}
                  />
                  {theme.badgeText}
                </span>
              </div>

              <div className="mt-1.5 truncate text-[15px] font-bold tracking-tight text-white sm:text-base">
                {hasName
                  ? trimmed
                  : "Type your name to preview your 2027 division"}
              </div>

              <div className="mt-0.5 truncate text-xs text-neutral-400">
                {theme.subText}
              </div>
            </div>
          </div>

          {/* Right: Recessed Hardware Telemetry Gauges (Annual Target + Weekly Pace) */}
          <div className="grid shrink-0 grid-cols-2 gap-2 sm:flex sm:items-center">
            <div className="rounded-xl border border-white/[0.08] bg-black/50 px-3 py-2 text-left shadow-[inset_0_2px_4px_rgba(0,0,0,0.6)] sm:min-w-[106px] sm:text-right">
              <div className="font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-neutral-400">
                2027 Goal
              </div>
              <div className="reg-num mt-0.5 text-sm font-black text-white">
                {pledge > 0 ? `${pledge.toLocaleString("en-IN")} km` : "—"}
              </div>
            </div>

            <div className="rounded-xl border border-white/[0.08] bg-black/50 px-3 py-2 text-left shadow-[inset_0_2px_4px_rgba(0,0,0,0.6)] sm:min-w-[104px] sm:text-right">
              <div className="font-mono text-[9px] font-bold uppercase tracking-[0.16em] text-neutral-400">
                Weekly Avg
              </div>
              <div
                style={{ color: hasName ? theme.accentHex : "#e5e7eb" }}
                className="reg-num mt-0.5 text-sm font-bold transition-colors duration-300"
              >
                {weeklyKm ? `${weeklyKm} km/wk` : "—"}
              </div>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

export default function RegistrationShell({
  status,
  serverNow,
  summary,
  stepRail,
  showCountdown = true,
  stage3d = false,
  stepIndex = 0,
  children,
}: {
  status: RegistrationStatus;
  serverNow: number;
  summary?: { name: string; pledge: number; isVeteran?: boolean | null };
  stepRail?: ReactNode;
  showCountdown?: boolean;
  /** True while the 3D bib is mounted: it becomes the page's single ambient loop. */
  stage3d?: boolean;
  /** Optional step index so the editorial backdrop subtly shifts stills as the runner progresses. */
  stepIndex?: number;
  children: ReactNode;
}) {
  const live = status !== "closed";
  const typedName = summary?.name?.trim() ?? "";
  const typedSeed = typedName ? get2026SeedRank(typedName) : null;

  const backdropAccentRgb: [number, number, number] = hasKnownHouseAura(
    typedName
  )
    ? getRunnerAura(typedName).shaderRgb
    : typedSeed !== null && typedSeed <= 6
    ? [0.95, 0.78, 0.3]
    : typedName.length > 0
    ? [0.18, 0.85, 0.76]
    : [0.24, 0.76, 0.95];

  return (
    <div
      className={`reg-root lg:flex lg:flex-col lg:justify-center ${regFontVariables}`}
      data-stage3d={stage3d ? "on" : "off"}
    >
      <Backdrop activeIndex={stepIndex} accentRgb={backdropAccentRgb} />

      <div className="relative z-10 mx-auto w-full max-w-[880px] px-4 py-5 sm:px-6 lg:py-9">
        {/* ── TOP NAVIGATION BAR ── */}
        <header className="mb-4 flex flex-wrap items-center justify-between gap-3 px-1">
          <div className="flex flex-col items-start gap-0.5 text-left">
            <div className="flex items-center gap-2">
              <span className="reg-dot" data-live={live} aria-hidden="true" />
              <span className="text-[10px] font-black uppercase tracking-[0.24em] text-cyan-300">
                {statusLabel(status, serverNow)} · Season 03
              </span>
            </div>
            <span className="text-lg font-black uppercase tracking-tight text-white sm:text-xl">
              Mileage Mafia
            </span>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/2026"
              className="inline-flex items-center gap-2 rounded-full border border-white/16 bg-white/[0.06] px-4 py-2 text-[10px] font-black uppercase tracking-[0.16em] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.18),0_8px_20px_-8px_rgba(0,0,0,0.65)] backdrop-blur-md transition-[border-color,background-color,transform] duration-150 hover:border-white/32 hover:bg-white/[0.12] active:scale-[0.96]"
            >
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_8px_rgba(103,232,249,0.9)]"
              />
              <span>2026 Wrapped</span>
            </Link>
          </div>
        </header>

        {/* ── PLANE 1: STANDALONE HERO CHRONOGRAPH CARD ── */}
        {showCountdown && status !== "closed" ? (
          <aside aria-label="Registration deadline countdown" className="reg-chrono mb-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.07] px-4 py-2.5 sm:px-5">
              <div className="flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full bg-cyan-300 shadow-[0_0_8px_rgba(103,232,249,0.9)]"
                />
                <p className="font-mono text-[10px] font-bold uppercase tracking-[0.2em] text-cyan-200">
                  Registration Window
                </p>
              </div>
              <p className="font-mono text-[10.5px] font-semibold text-neutral-200">
                Closes {formatClosingDate()}
              </p>
            </div>

            <Countdown serverNow={serverNow} />

            {/* Compact Event Spec Ribbon */}
            <dl className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 border-t border-white/[0.07] bg-black/35 px-4 py-2.5 text-[11px] sm:px-5">
              <div className="flex items-center gap-1.5">
                <dt className="font-mono uppercase tracking-wider text-neutral-400">Buy-in</dt>
                <dd className="reg-num font-bold text-white">{inr(ENTRY_FEE)}</dd>
              </div>
              <span aria-hidden="true" className="hidden text-neutral-700 sm:inline">
                ·
              </span>
              <div className="flex items-center gap-1.5">
                <dt className="font-mono uppercase tracking-wider text-neutral-400">Finisher pot</dt>
                <dd className="reg-num font-bold text-emerald-300">{inr(POT_SHARE)}</dd>
              </div>
              <span aria-hidden="true" className="hidden text-neutral-700 sm:inline">
                ·
              </span>
              <div className="flex items-center gap-1.5">
                <dt className="font-mono uppercase tracking-wider text-neutral-400">Upkeep</dt>
                <dd className="reg-num font-semibold text-neutral-300">{inr(CLUB_SHARE)}</dd>
              </div>
              <span aria-hidden="true" className="hidden text-neutral-700 sm:inline">
                ·
              </span>
              <div className="flex items-center gap-1.5">
                <dt className="font-mono uppercase tracking-wider text-neutral-400">Min target</dt>
                <dd className="reg-num font-bold text-white">{MIN_PLEDGE_KM} km</dd>
              </div>
            </dl>
          </aside>
        ) : null}

        {/* ── PLANE 2 & 3: ELEVATED STAGE CARD + LIVE CREDENTIAL PASS ── */}
        <div className="reg-frame">
          {stepRail}

          <main className="reg-stage flex min-h-[450px] flex-col justify-center px-5 py-9 sm:px-10 sm:py-11 lg:px-14 lg:py-12">
            {children}
          </main>

          {summary ? (
            <DivisionPreviewDock
              name={summary.name}
              pledge={summary.pledge}
              isVeteran={summary.isVeteran}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}
