"use client";

import { useEffect, useState } from "react";
import { LEAGUE_1_SIZE } from "@/lib/registration";
import type { WaitingRoomEntrant, WaitingRoomSummary } from "@/lib/waitingRoom";

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

function cleanPb(v: string | null | undefined): string | null {
  if (!v) return null;
  const trimmed = v.trim();
  if (!trimmed || trimmed === "—" || trimmed === "-") return null;
  return trimmed;
}

function EntrantRow({
  e,
  wanted,
}: {
  e: WaitingRoomEntrant;
  wanted: string;
}) {
  const isMe = Boolean(wanted && e.name.trim().toLowerCase() === wanted);
  const pb5 = cleanPb(e.pb5k);
  const pb10 = cleanPb(e.pb10k);
  const delta =
    e.isVet && e.target2026
      ? e.pledgeKm - e.target2026
      : null;

  return (
    <div
      className={`relative grid grid-cols-1 gap-2 px-4 py-3.5 sm:grid-cols-[64px_1.35fr_1.25fr_1fr] sm:items-center sm:gap-4 ${
        isMe ? "!bg-[var(--reg-elevated)]" : ""
      }`}
    >
      {isMe ? (
        <span aria-hidden="true" className="absolute inset-y-0 left-0 w-[3px] bg-[var(--reg-fg)]" />
      ) : null}

      <div className="flex items-center justify-between sm:block">
        <span className="reg-num text-xs font-bold text-[var(--reg-muted)]">
          #{String(e.entryNo).padStart(3, "0")}
        </span>
        <span className="reg-num text-sm font-bold text-[var(--reg-fg)] sm:hidden">
          {e.pledgeKm.toLocaleString("en-IN")} km
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-bold uppercase tracking-[0.04em] text-[var(--reg-fg)]">
          {e.name}
        </span>
        {e.seed2026 != null ? (
          <span className="border border-[var(--reg-fg)]/45 bg-[var(--reg-fg)]/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--reg-fg)]">
            &apos;26 #{e.seed2026}
          </span>
        ) : e.isVet ? (
          <span className="border border-[var(--reg-fg)]/45 bg-[var(--reg-fg)]/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--reg-fg)]">
            Veteran
          </span>
        ) : (
          <span className="border border-[var(--reg-line)] bg-[var(--reg-surface)] px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] text-[var(--reg-muted)]">
            Debutant
          </span>
        )}
        {isMe ? (
          <span className="bg-[var(--reg-fg)] px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--reg-bg)]">
            You
          </span>
        ) : null}
      </div>

      <div className="flex flex-col gap-0.5">
        <span className="reg-num text-xs text-[var(--reg-fg)]">
          {e.isVet && e.km2026 != null
            ? `2026: ${e.km2026.toLocaleString("en-IN")} km`
            : "Season 03 debut"}
        </span>
        {pb5 || pb10 ? (
          <span className="reg-label text-[10px]">
            {pb5 ? `'26 5K ${pb5}` : ""}
            {pb5 && pb10 ? " · " : ""}
            {pb10 ? `'26 10K ${pb10}` : ""}
          </span>
        ) : (
          <span className="reg-label text-[10px] opacity-60">No &apos;26 PBs listed</span>
        )}
      </div>

      <div className="hidden flex-col items-end text-right sm:flex">
        <span className="reg-num text-sm font-bold text-[var(--reg-fg)]">
          {e.pledgeKm.toLocaleString("en-IN")} km
        </span>
        <span className="reg-label text-[10px]">
          {e.weeklyTarget} km/wk
          {delta != null && delta !== 0
            ? ` · ${delta > 0 ? `+${delta}` : delta} vs '26`
            : ""}
        </span>
      </div>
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

  const subLeagueEntrants = (data?.entrants ?? []).filter(
    (e) => e.openingTier !== "LEAGUE_1"
  );

  const l1Cap = data?.league1Capacity ?? LEAGUE_1_SIZE;
  const openL1Seats = Math.max(0, l1Cap - league1Entrants.length);

  return (
    <section aria-label="2027 Waiting Room Roster" className="reg-left mx-auto w-full max-w-3xl">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="reg-label font-bold text-[var(--reg-fg)]">
          Season 03 // Two-Tier Starting Grid
        </p>
        {data ? (
          <p className="reg-label reg-num">
            {data.totalEntrants} {data.totalEntrants === 1 ? "runner" : "runners"} locked in
          </p>
        ) : null}
      </div>

      {data ? (
        <dl className="reg-grid mb-6 grid-cols-2 sm:grid-cols-4">
          <div className="flex flex-col gap-1 px-4 py-3.5">
            <dt className="reg-label">Roster</dt>
            <dd className="reg-scoreboard text-2xl font-black text-[var(--reg-fg)]">
              {String(data.totalEntrants).padStart(2, "0")}
            </dd>
            <dd className="reg-label text-[10px]">
              {league1Entrants.length}/{l1Cap} Prem · {subLeagueEntrants.length} Chal
            </dd>
          </div>
          <div className="flex flex-col gap-1 px-4 py-3.5">
            <dt className="reg-label">Base pot</dt>
            <dd className="reg-scoreboard text-2xl font-black text-[var(--reg-fg)]">
              {inr(data.totalPotInr)}
            </dd>
            <dd className="reg-label text-[10px]">+ split audit fines</dd>
          </div>
          <div className="flex flex-col gap-1 px-4 py-3.5">
            <dt className="reg-label">Total pledged</dt>
            <dd className="reg-scoreboard text-2xl font-black text-[var(--reg-fg)]">
              {data.totalPledgedKm.toLocaleString("en-IN")}{" "}
              <span className="reg-muted font-mono text-xs font-normal">km</span>
            </dd>
            <dd className="reg-label text-[10px]">2027 combined</dd>
          </div>
          <div className="flex flex-col gap-1 px-4 py-3.5">
            <dt className="reg-label">Avg target</dt>
            <dd className="reg-scoreboard text-2xl font-black text-[var(--reg-fg)]">
              {data.avgPledgeKm.toLocaleString("en-IN")}{" "}
              <span className="reg-muted font-mono text-xs font-normal">km</span>
            </dd>
            <dd className="reg-label text-[10px]">
              {data.avgPledgeKm > 0 ? `${(data.avgPledgeKm / 52).toFixed(1)} km/wk` : "—"}
            </dd>
          </div>
        </dl>
      ) : null}

      {loading ? (
        <div className="reg-grid px-4 py-8 text-center">
          <p className="reg-label">Loading starting grid…</p>
        </div>
      ) : !data || data.entrants.length === 0 ? (
        <div className="reg-grid px-4 py-8 text-center">
          <p className="reg-copy mx-auto">
            No entries recorded yet. Top 6 of 2026 seed into the Premier League; returning #7+ and 2027 debutants enter Challengers.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Division 1: League 1 (6 Fixed Seats) */}
          <div className="reg-grid border-t-2 border-t-[var(--reg-signal)]">
            <div className="reg-bar flex flex-wrap items-center justify-between gap-2 px-4 py-3">
              <div className="flex items-center gap-2.5">
                <span className="h-2 w-2 bg-[var(--reg-signal)]" aria-hidden="true" />
                <span className="font-mono text-xs font-bold uppercase tracking-[0.12em] text-[var(--reg-fg)]">
                  Premier League // Defending Top Six
                </span>
              </div>
              <span className="reg-label reg-num text-[10px]">
                {league1Entrants.length} of {l1Cap} seats locked · Podium eligible
              </span>
            </div>

            <div className="reg-subbar hidden grid-cols-[64px_1.35fr_1.25fr_1fr] items-center gap-4 px-4 py-2 sm:grid">
              <span className="reg-label text-[10px]">Bib</span>
              <span className="reg-label text-[10px]">Runner</span>
              <span className="reg-label text-[10px]">2026 / &apos;26 PBs</span>
              <span className="reg-label text-right text-[10px]">2027 Target</span>
            </div>

            {league1Entrants.length === 0 ? (
              <div className="px-4 py-5">
                <p className="reg-label text-[11px]">
                  6 seats reserved for the 2026 Top 6 until 8 Jan cutoff.
                </p>
              </div>
            ) : (
              league1Entrants.map((e) => (
                <EntrantRow key={`${e.entryNo}-${e.name}`} e={e} wanted={wanted} />
              ))
            )}

            {openL1Seats > 0 ? (
              <div className="reg-subbar flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
                <span className="reg-label text-[10px]">
                  {openL1Seats} {openL1Seats === 1 ? "seat" : "seats"} awaiting 2026 Top-6 lock-in
                </span>
                <span className="reg-label text-[10px] opacity-75">
                  Unclaimed spots call up #7+ after 8 Jan
                </span>
              </div>
            ) : null}
          </div>

          {/* Division 2: Sub League (Challengers Grid) */}
          <div className="reg-grid">
            <div className="reg-bar flex flex-wrap items-center justify-between gap-2 px-4 py-3">
              <div className="flex items-center gap-2.5">
                <span className="h-2 w-2 border border-[var(--reg-fg)]" aria-hidden="true" />
                <span className="font-mono text-xs font-bold uppercase tracking-[0.12em] text-[var(--reg-fg)]">
                  Challengers // Contenders Grid
                </span>
              </div>
              <span className="reg-label reg-num text-[10px]">
                {subLeagueEntrants.length} {subLeagueEntrants.length === 1 ? "entrant" : "entrants"} · #1 auto-promotes + #2 playoff
              </span>
            </div>

            <div className="reg-subbar hidden grid-cols-[64px_1.35fr_1.25fr_1fr] items-center gap-4 px-4 py-2 sm:grid">
              <span className="reg-label text-[10px]">Bib</span>
              <span className="reg-label text-[10px]">Runner</span>
              <span className="reg-label text-[10px]">2026 / &apos;26 PBs</span>
              <span className="reg-label text-right text-[10px]">2027 Target</span>
            </div>

            {subLeagueEntrants.length === 0 ? (
              <div className="px-4 py-5">
                <p className="reg-label text-[11px]">
                  Returning #7+ veterans and 2027 debutants line up here — promotion window opens Split 01 (Apr 30).
                </p>
              </div>
            ) : (
              subLeagueEntrants.map((e) => (
                <EntrantRow key={`${e.entryNo}-${e.name}`} e={e} wanted={wanted} />
              ))
            )}
          </div>
        </div>
      )}
    </section>
  );
}
