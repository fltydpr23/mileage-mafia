import type { ReactNode } from "react";
import Backdrop from "./Backdrop";
import Countdown from "./Countdown";
import { regFontVariables } from "./fonts";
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
      <dd className="reg-num text-sm font-bold">{value}</dd>
    </div>
  );
}

function CornerMark({ className }: { className: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 11 11"
      fill="none"
      className={`reg-cross ${className}`}
    >
      <path d="M5.5 0V11M0 5.5H11" stroke="currentColor" strokeWidth="1" />
    </svg>
  );
}

export default function RegistrationShell({
  status,
  serverNow,
  summary,
  stepRail,
  showCountdown = true,
  stage3d = false,
  children,
}: {
  status: RegistrationStatus;
  serverNow: number;
  summary?: { name: string; pledge: number };
  stepRail?: ReactNode;
  showCountdown?: boolean;
  /** True while the 3D bib is mounted: it becomes the page's single ambient loop. */
  stage3d?: boolean;
  children: ReactNode;
}) {
  const live = status !== "closed";

  return (
    <div
      className={`reg-root lg:flex lg:flex-col lg:justify-center ${regFontVariables}`}
      data-stage3d={stage3d ? "on" : "off"}
    >
      <Backdrop />
      <div className="reg-grain" aria-hidden="true" />

      <div className="relative z-10 mx-auto w-full max-w-[880px] px-4 py-6 sm:px-6 lg:py-10">
        <div className="reg-frame">
          <CornerMark className="left-[-6px] top-[-6px]" />
          <CornerMark className="right-[-6px] top-[-6px]" />
          <CornerMark className="bottom-[-6px] left-[-6px]" />
          <CornerMark className="bottom-[-6px] right-[-6px]" />

          <header className="reg-scan reg-line-b flex flex-wrap items-center justify-between gap-4 px-5 py-3.5 sm:px-6">
            <div className="flex flex-col items-start gap-0.5 text-left">
              <span className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--reg-fg)] sm:text-sm">
                Mileage Mafia ®
              </span>
              <span className="reg-label">Season 3</span>
            </div>
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.08em]">
              <span className="reg-dot" data-live={live} aria-hidden="true" />
              <span>{statusLabel(status, serverNow)}</span>
            </p>
          </header>

          <aside aria-label="Event details">
            {showCountdown && status !== "closed" ? (
              <>
                <div className="reg-line-b px-4 py-2 text-center sm:px-6">
                  <p className="reg-label">[ Closes {formatClosingDate()} ]</p>
                </div>
                <div className="reg-line-b">
                  <Countdown serverNow={serverNow} />
                </div>
              </>
            ) : null}

            <dl className="reg-row-grid reg-line-b grid-cols-2 sm:grid-cols-4">
              <FactCell label="Entry fee" value={inr(ENTRY_FEE)} />
              <FactCell label="Prize pot" value={inr(POT_SHARE)} />
              <FactCell label="Hosting & upkeep" value={inr(CLUB_SHARE)} />
              <FactCell label="Minimum" value={`${MIN_PLEDGE_KM} km`} />
            </dl>
          </aside>

          {stepRail ? <div className="reg-line-b">{stepRail}</div> : null}

          <main className="reg-stage flex min-h-[460px] flex-col justify-center px-5 py-10 sm:px-10 sm:py-12 lg:px-14 lg:py-14">
            {children}
          </main>

          {summary ? (
            <footer className="reg-line-t flex flex-wrap items-center justify-between gap-4 px-5 py-3 sm:px-6">
              <p className="reg-label">
                Entrant:{" "}
                <span className="font-bold text-[var(--reg-fg)]">{summary.name.trim() || "—"}</span>
              </p>
              <p className="reg-label">
                Target:{" "}
                <span className="reg-num font-bold text-[var(--reg-fg)]">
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
