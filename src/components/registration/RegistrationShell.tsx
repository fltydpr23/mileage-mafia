import type { ReactNode } from "react";
import Link from "next/link";
import Backdrop from "./Backdrop";
import Countdown from "./Countdown";
import { regFontVariables } from "./fonts";
import { DossierAtmosphere } from "@/components/DossierPrimitives";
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

function AthleteCredentialPass({
  name,
  pledge,
  isVeteran,
}: {
  name: string;
  pledge: number;
  isVeteran?: boolean | null;
}) {
  const trimmed = name.trim();
  const seed = trimmed ? get2026SeedRank(trimmed) : null;
  const isPremierReserved = seed !== null && seed <= 6;
  const hasName = trimmed.length > 0;

  const accentHex = isPremierReserved ? "#d4af37" : hasName ? "#2dd4bf" : "#9ca3af";
  const borderCls = isPremierReserved
    ? "border-[#d4af37]/30 bg-[#d4af37]/[0.07]"
    : hasName
    ? "border-[#2dd4bf]/25 bg-[#2dd4bf]/[0.06]"
    : "border-white/[0.08] bg-black/35";

  const divisionTitle = isPremierReserved
    ? `Premier League Seat Reserved · '26 Seed #${seed}`
    : seed !== null
    ? `Challengers Division · '26 Seed #${seed} Veteran`
    : hasName
    ? `Challengers Division · ${isVeteran ? "Returning Veteran" : "Season 03 Contender"}`
    : "2027 Athlete Credential Pass";

  const weeklyKm = pledge > 0 ? (pledge / 52).toFixed(1) : null;

  return (
    <footer
      aria-label="Live athlete credential pass"
      className={`border-t px-4 py-3.5 transition-colors duration-300 sm:px-6 ${borderCls}`}
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden="true"
            className="h-2.5 w-2.5 shrink-0 rounded-full transition-colors duration-300"
            style={{
              backgroundColor: accentHex,
              boxShadow: hasName ? `0 0 10px ${accentHex}99` : "none",
            }}
          />
          <div className="min-w-0 text-left">
            <div
              className="truncate font-mono text-[10px] font-bold uppercase tracking-[0.16em]"
              style={{ color: accentHex }}
            >
              {divisionTitle}
            </div>
            <div className="truncate text-sm font-semibold text-white">
              {hasName ? trimmed : "Type your name to preview your 2027 division"}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-3 border-t border-white/[0.06] pt-2 text-left sm:border-t-0 sm:pt-0 sm:text-right">
          <div>
            <div className="font-mono text-[9.5px] font-bold uppercase tracking-[0.18em] text-neutral-400">
              2027 Target
            </div>
            <div className="reg-num text-sm font-bold text-white">
              {pledge > 0 ? `${pledge.toLocaleString("en-IN")} km` : "—"}
              {weeklyKm ? (
                <span className="ml-1.5 font-normal text-neutral-400">
                  · {weeklyKm} km/wk
                </span>
              ) : null}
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

  return (
    <div
      className={`reg-root lg:flex lg:flex-col lg:justify-center ${regFontVariables}`}
      data-stage3d={stage3d ? "on" : "off"}
    >
      <Backdrop activeIndex={stepIndex} />
      <DossierAtmosphere auraColor="#a5f3fc" />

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
              href="/waiting-room"
              className="rounded-full border border-white/12 bg-black/50 px-3.5 py-2 text-[10px] font-black uppercase tracking-[0.16em] text-neutral-200 backdrop-blur-md transition-[border-color,background-color,transform] duration-150 hover:border-white/30 hover:bg-white/10 hover:text-white active:scale-[0.96]"
            >
              Starting Grid
            </Link>
            <Link
              href="/leaderboard"
              className="rounded-full bg-white px-3.5 py-2 text-[10px] font-black uppercase tracking-[0.16em] text-neutral-950 shadow-[0_6px_18px_rgba(255,255,255,0.18)] transition-[background-color,transform] duration-150 hover:bg-neutral-200 active:scale-[0.96]"
            >
              ← Standings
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
            <AthleteCredentialPass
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
