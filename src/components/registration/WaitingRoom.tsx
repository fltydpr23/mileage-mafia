"use client";

import { useEffect, useState } from "react";
import type { WaitingRoomSummary } from "@/lib/waitingRoom";

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;

function cleanPb(v: string | null | undefined): string | null {
  if (!v) return null;
  const trimmed = v.trim();
  if (!trimmed || trimmed === "—" || trimmed === "-") return null;
  return trimmed;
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

  return (
    <section aria-label="2027 Waiting Room Roster" className="reg-left mx-auto w-full max-w-3xl">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="reg-label font-bold text-[var(--reg-fg)]">
          [ Season 3 Starting Grid · Waiting Room ]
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
            <dd className="reg-scoreboard text-2xl font-black">{String(data.totalEntrants).padStart(2, "0")}</dd>
            <dd className="reg-label text-[10px]">
              {data.vetCount} {data.vetCount === 1 ? "Veteran" : "Veterans"} · {data.rookieCount}{" "}
              {data.rookieCount === 1 ? "Debutant" : "Debutants"}
            </dd>
          </div>
          <div className="flex flex-col gap-1 px-4 py-3.5">
            <dt className="reg-label">Base pot</dt>
            <dd className="reg-scoreboard text-2xl font-black text-[var(--reg-accent)]">{inr(data.totalPotInr)}</dd>
            <dd className="reg-label text-[10px]">+ quarterly fines</dd>
          </div>
          <div className="flex flex-col gap-1 px-4 py-3.5">
            <dt className="reg-label">Total pledged</dt>
            <dd className="reg-scoreboard text-2xl font-black">
              {data.totalPledgedKm.toLocaleString("en-IN")} <span className="reg-muted font-mono text-xs font-normal">km</span>
            </dd>
            <dd className="reg-label text-[10px]">2027 combined</dd>
          </div>
          <div className="flex flex-col gap-1 px-4 py-3.5">
            <dt className="reg-label">Avg target</dt>
            <dd className="reg-scoreboard text-2xl font-black">
              {data.avgPledgeKm.toLocaleString("en-IN")} <span className="reg-muted font-mono text-xs font-normal">km</span>
            </dd>
            <dd className="reg-label text-[10px]">
              {data.avgPledgeKm > 0 ? `${(data.avgPledgeKm / 52).toFixed(1)} km/wk` : "—"}
            </dd>
          </div>
        </dl>
      ) : null}

      <div className="reg-grid">
        <div className="reg-scan hidden grid-cols-[64px_1.3fr_1.2fr_1fr] items-center gap-4 px-4 py-2.5 sm:grid">
          <span className="reg-label">Bib</span>
          <span className="reg-label">Runner</span>
          <span className="reg-label">2026 / PBs</span>
          <span className="reg-label text-right">2027 Target</span>
        </div>

        {loading ? (
          <div className="px-4 py-8 text-center">
            <p className="reg-label">Loading starting grid…</p>
          </div>
        ) : !data || data.entrants.length === 0 ? (
          <div className="px-4 py-8 text-center">
            <p className="reg-copy mx-auto">No entries recorded yet. Be the first on the starting grid.</p>
          </div>
        ) : (
          data.entrants.map((e) => {
            const isMe = Boolean(wanted && e.name.trim().toLowerCase() === wanted);
            const pb5 = cleanPb(e.pb5k);
            const pb10 = cleanPb(e.pb10k);
            const delta =
              e.isVet && e.target2026
                ? e.pledgeKm - e.target2026
                : null;

            return (
              <div
                key={`${e.entryNo}-${e.name}`}
                className={`relative grid grid-cols-1 gap-2 px-4 py-3.5 sm:grid-cols-[64px_1.3fr_1.2fr_1fr] sm:items-center sm:gap-4 ${
                  isMe ? "!bg-[var(--reg-elevated)]" : ""
                }`}
              >
                {isMe ? (
                  <span aria-hidden="true" className="absolute inset-y-0 left-0 w-[3px] bg-[var(--reg-accent)]" />
                ) : null}

                <div className="flex items-center justify-between sm:block">
                  <span className="reg-num text-xs font-bold text-[var(--reg-muted)]">
                    #{String(e.entryNo).padStart(3, "0")}
                  </span>
                  <span className="reg-num text-sm font-bold sm:hidden">
                    {e.pledgeKm.toLocaleString("en-IN")} km
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold uppercase tracking-[0.04em] text-[var(--reg-fg)]">
                    {e.name}
                  </span>
                  {e.isVet ? (
                    <span className="border border-[var(--reg-accent)]/60 bg-[var(--reg-accent)]/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--reg-accent)]">
                      Veteran
                    </span>
                  ) : (
                    <span className="border border-[var(--reg-field)] bg-[var(--reg-surface)] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[var(--reg-fg)]">
                      Debutant
                    </span>
                  )}
                  {isMe ? (
                    <span className="bg-[var(--reg-accent)] px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.08em] text-[#111210]">
                      You
                    </span>
                  ) : null}
                </div>

                <div className="flex flex-col gap-0.5">
                  <span className="reg-num text-xs text-[var(--reg-fg)]">
                    {e.isVet && e.km2026 != null
                      ? `2026: ${e.km2026.toLocaleString("en-IN")} km`
                      : "Season 3 debut"}
                  </span>
                  {pb5 || pb10 ? (
                    <span className="reg-label text-[10px]">
                      {pb5 ? `5K ${pb5}` : ""}
                      {pb5 && pb10 ? " · " : ""}
                      {pb10 ? `10K ${pb10}` : ""}
                    </span>
                  ) : (
                    <span className="reg-label text-[10px] opacity-60">No PBs listed</span>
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
          })
        )}
      </div>
    </section>
  );
}

