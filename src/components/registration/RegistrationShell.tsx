import type { ReactNode } from "react";
import Link from "next/link";
import Backdrop from "./Backdrop";
import Countdown from "./Countdown";
import { regFontVariables } from "./fonts";
import { DossierAtmosphere } from "@/components/DossierPrimitives";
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
  if (status === "closed") return "Registration closed";
  if (status === "closing-soon") {
    const { days } = getTimeLeft(serverNow);
    if (days === 0) return "Closes today";
    return `Closes in ${days} ${days === 1 ? "day" : "days"}`;
  }
  return "Registration open";
}

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

function FactCell({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-1 px-3 py-3.5 text-center">
      <dt className="reg-label">{label}</dt>
      <dd className="reg-num text-sm font-semibold text-[var(--reg-fg)]">{value}</dd>
    </div>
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
  summary?: { name: string; pledge: number };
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

      <div className="relative z-10 mx-auto w-full max-w-[900px] px-4 py-6 sm:px-6 lg:py-10">
        <div className="reg-frame">
          <header className="reg-bar reg-line-b flex flex-wrap items-center justify-between gap-4 px-5 py-4 sm:px-6">
            <div className="flex items-center gap-3.5 text-left">
              <div className="flex flex-col items-start gap-0.5">
                <div className="flex items-center gap-2">
                  <span className="reg-dot" data-live={live} aria-hidden="true" />
                  <span className="text-[10px] font-black uppercase tracking-[0.24em] text-cyan-400">
                    {statusLabel(status, serverNow)} · Season 2027
                  </span>
                </div>
                <span className="text-lg font-black uppercase tracking-tight text-white sm:text-xl">
                  Mileage Mafia
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Link
                href="/waiting-room"
                className="rounded-full border border-white/10 bg-black/40 px-3.5 py-1.5 text-[10px] font-black uppercase tracking-[0.16em] text-neutral-300 transition-colors hover:border-white/25 hover:text-white"
              >
                Starting Grid
              </Link>
              <Link
                href="/leaderboard"
                className="rounded-full bg-white px-3.5 py-1.5 text-[10px] font-black uppercase tracking-[0.16em] text-neutral-950 transition-colors hover:bg-neutral-200"
              >
                ← Standings
              </Link>
            </div>
          </header>

          <aside aria-label="Event details">
            {showCountdown && status !== "closed" ? (
              <>
                <div className="reg-subbar reg-line-b flex flex-wrap items-center justify-between gap-2 px-5 py-2 sm:px-6">
                  <p className="reg-label text-[10px]">Entry Window</p>
                  <p className="reg-label text-[10px] text-[var(--reg-fg)]">
                    Closes {formatClosingDate()}
                  </p>
                </div>
                <div className="reg-line-b">
                  <Countdown serverNow={serverNow} />
                </div>
              </>
            ) : null}

            <dl className="reg-row-grid reg-line-b grid-cols-2 sm:grid-cols-4">
              <FactCell label="Buy-in" value={inr(ENTRY_FEE)} />
              <FactCell label="Prize pot" value={inr(POT_SHARE)} />
              <FactCell label="Club upkeep" value={inr(CLUB_SHARE)} />
              <FactCell label="Min. target" value={`${MIN_PLEDGE_KM} km`} />
            </dl>
          </aside>

          {stepRail ? <div className="reg-line-b">{stepRail}</div> : null}

          <main className="reg-stage flex min-h-[460px] flex-col justify-center px-5 py-10 sm:px-10 sm:py-12 lg:px-14 lg:py-14">
            {children}
          </main>

          {summary ? (
            <footer className="reg-subbar reg-line-t flex flex-wrap items-center justify-between gap-4 px-5 py-3 sm:px-6">
              <p className="reg-label">
                Runner:{" "}
                <span className="font-semibold text-[var(--reg-fg)]">{summary.name.trim() || "—"}</span>
              </p>
              <p className="reg-label">
                2027 Pledge:{" "}
                <span className="reg-num font-semibold text-[var(--reg-fg)]">
                  {summary.pledge > 0 ? `${summary.pledge.toLocaleString("en-IN")} km` : "—"}
                </span>
                {summary.pledge > 0 ? (
                  <span className="reg-muted"> · {(summary.pledge / 52).toFixed(1)} km/wk</span>
                ) : null}
              </p>
            </footer>
          ) : null}
        </div>
      </div>
    </div>
  );
}
