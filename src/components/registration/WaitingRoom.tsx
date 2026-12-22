"use client";

import { useEffect, useState } from "react";
import { LEAGUE_1_SIZE } from "@/lib/registration";
import type { WaitingRoomEntrant, WaitingRoomSummary } from "@/lib/waitingRoom";

// Accent colours only: used for the marker, the bib number and the "you" edge.
const PREMIER_ACCENT = "#d4af37";
const CHALLENGER_ACCENT = "#2dd4bf";

// TODO: paste the 2026 leaderboard link here once it's ready (e.g. "/2026").
// While empty, the button shows as "coming soon".
const LEADERBOARD_2026_URL = "";

// Shared grid so header and rows always line up.
const GRID =
  "grid grid-cols-[32px_minmax(0,1fr)_66px_56px] items-center gap-x-2 sm:grid-cols-[52px_minmax(0,1fr)_96px_116px_116px] sm:gap-x-4";

function cleanPb(v: string | null | undefined): string | null {
  if (!v) return null;
  const trimmed = v.trim();
  if (!trimmed || trimmed === "—" || trimmed === "-") return null;
  return trimmed;
}

function EntrantRow({
  e,
  wanted,
  accent,
}: {
  e: WaitingRoomEntrant;
  wanted: string;
  accent: string;
}) {
  const isMe = Boolean(wanted && e.name.trim().toLowerCase() === wanted);
  const pb5 = cleanPb(e.pb5k);
  const pb10 = cleanPb(e.pb10k);
  const pbLine = [pb5 ? `5K ${pb5}` : null, pb10 ? `10K ${pb10}` : null].filter(Boolean).join(" · ");

  return (
    <li
      className={`${GRID} relative px-3 py-3 sm:px-5 sm:py-3.5`}
      style={isMe ? { backgroundColor: "rgba(255,255,255,0.035)" } : undefined}
    >
      {isMe ? (
        <span aria-hidden="true" className="absolute inset-y-0 left-0 w-[2px]" style={{ backgroundColor: accent }} />
      ) : null}

      <span className="font-mono text-xs font-semibold tabular-nums" style={{ color: accent }}>
        {String(e.entryNo).padStart(3, "0")}
      </span>

      <div className="min-w-0">
        <div className="flex items-baseline gap-1.5 sm:gap-2">
          <span className="truncate text-[14px] font-semibold tracking-tight text-white sm:text-[15px]">{e.name}</span>
          {isMe ? (
            <span className="shrink-0 text-[11px] font-semibold" style={{ color: accent }}>
              You
            </span>
          ) : null}
        </div>
        <div className="mt-0.5 truncate text-[11px] text-neutral-500">
          <span className="sm:hidden">{e.isVet ? "Veteran" : "Debutant"}</span>
          {e.seed2026 != null ? (
            <span className="sm:inline">
              <span className="sm:hidden"> · </span>&apos;26 #{e.seed2026}
            </span>
          ) : null}
          {pbLine ? (
            <span className="tabular-nums">
              {e.seed2026 != null ? " · " : <span className="sm:hidden"> · </span>}
              {pbLine}
            </span>
          ) : null}
        </div>
      </div>

      <span className="hidden text-xs font-medium text-neutral-300 sm:block">{e.isVet ? "Veteran" : "Debutant"}</span>

      <span className="whitespace-nowrap text-right text-[13px] font-semibold tabular-nums text-white sm:text-sm">
        {e.pledgeKm.toLocaleString("en-IN")}
        <span className="ml-0.5 text-[10px] font-normal text-neutral-500 sm:ml-1 sm:text-[11px]">km</span>
      </span>

      <span className="whitespace-nowrap text-right text-[13px] tabular-nums text-neutral-300 sm:text-sm">
        {e.weeklyTarget}
        <span className="ml-0.5 text-[10px] text-neutral-500 sm:ml-1 sm:text-[11px]">km</span>
      </span>
    </li>
  );
}

function ColumnHeader() {
  const base = "text-[10px] font-semibold uppercase tracking-[0.12em] text-neutral-500";
  return (
    <div className={`${GRID} border-t border-white/[0.06] px-3 py-2 sm:px-5`}>
      <span className={base}>Bib</span>
      <span className={base}>Runner</span>
      <span className={`${base} hidden sm:block`}>Status</span>
      <span className={`${base} text-right`}>
        <span className="sm:hidden" title="Yearly Target">YT</span>
        <span className="hidden sm:inline">Yearly Target</span>
      </span>
      <span className={`${base} text-right`}>
        <span className="sm:hidden" title="Weekly Target">WT</span>
        <span className="hidden sm:inline">Weekly Target</span>
      </span>
    </div>
  );
}

function LeagueCard({
  title,
  accent,
  right,
  entrants,
  wanted,
}: {
  title: string;
  accent: string;
  right?: React.ReactNode;
  entrants: WaitingRoomEntrant[];
  wanted: string;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-white/[0.08] bg-[#0b0b0c]">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5 px-3 py-3 sm:px-5 sm:py-3.5">
        <div className="flex items-center gap-3">
          <span aria-hidden="true" className="h-4 w-[3px] rounded-full" style={{ backgroundColor: accent }} />
          <h3 className="text-sm font-bold uppercase tracking-[0.14em] text-white">{title}</h3>
        </div>
        {right}
      </div>
      {entrants.length > 0 ? (
        <>
          <ColumnHeader />
          <ul className="divide-y divide-white/[0.06] border-t border-white/[0.06]">
            {entrants.map((e) => (
              <EntrantRow key={`${e.entryNo}-${e.name}`} e={e} wanted={wanted} accent={accent} />
            ))}
          </ul>
        </>
      ) : null}
    </div>
  );
}

export default function WaitingRoom({
  initialData,
  highlightName,
}: {
  initialData?: WaitingRoomSummary | null;
  highlightName?: string;
}) {
  const [data, setData] = useState<WaitingRoomSummary | null>(initialData ?? null);
  const [loading, setLoading] = useState(!initialData);

  useEffect(() => {
    if (initialData) return;
    let cancelled = false;
    fetch("/api/onboarding-2027", { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => {
        if (!cancelled && json?.ok) {
          setData(json as WaitingRoomSummary);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [initialData]);

  const wanted = (highlightName ?? "").trim().toLowerCase();

  const league1Entrants = (data?.entrants ?? [])
    .filter((e) => e.openingTier === "LEAGUE_1")
    .sort((a, b) => (a.seed2026 ?? 99) - (b.seed2026 ?? 99));

  const subLeagueEntrants = (data?.entrants ?? []).filter((e) => e.openingTier !== "LEAGUE_1");

  const l1Cap = data?.league1Capacity ?? LEAGUE_1_SIZE;

  const buttonClass =
    "inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-neutral-200 transition-[background-color,transform] duration-150 active:scale-[0.96]";

  return (
    <section aria-label="2027 Waiting Room Roster" className="reg-left mx-auto w-full max-w-3xl">
      <div className="mb-4 flex justify-end">
        {LEADERBOARD_2026_URL ? (
          <a href={LEADERBOARD_2026_URL} className={`${buttonClass} hover:bg-white/[0.08]`}>
            2026 Leaderboard <span aria-hidden="true">→</span>
          </a>
        ) : (
          <button type="button" disabled className={`${buttonClass} cursor-default opacity-60`}>
            2026 Leaderboard · Coming soon
          </button>
        )}
      </div>

      {loading ? (
        <p className="reg-label py-8 text-center">Loading starting grid…</p>
      ) : !data || data.entrants.length === 0 ? (
        <p className="reg-label py-8 text-center">No entries yet.</p>
      ) : (
        <div className="space-y-4">
          <LeagueCard
            title="Premier League"
            accent={PREMIER_ACCENT}
            entrants={league1Entrants}
            wanted={wanted}
            right={
              <span className="flex shrink-0 items-center gap-2 whitespace-nowrap sm:gap-2.5">
                <span className="flex items-center gap-1" aria-hidden="true">
                  {Array.from({ length: l1Cap }).map((_, i) => (
                    <span
                      key={i}
                      className="h-1.5 w-1.5 rounded-full"
                      style={{
                        backgroundColor: i < league1Entrants.length ? PREMIER_ACCENT : "rgba(255,255,255,0.14)",
                      }}
                    />
                  ))}
                </span>
                <span className="text-xs font-medium tabular-nums text-neutral-400">
                  <span className="font-semibold" style={{ color: PREMIER_ACCENT }}>
                    {league1Entrants.length}/{l1Cap}
                  </span>{" "}
                  seats locked
                </span>
              </span>
            }
          />

          <LeagueCard
            title="Challengers League"
            accent={CHALLENGER_ACCENT}
            entrants={subLeagueEntrants}
            wanted={wanted}
          />
        </div>
      )}
    </section>
  );
}
