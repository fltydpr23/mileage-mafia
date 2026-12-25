import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import {
  CLUB_SHARE,
  ENTRY_FEE,
  LEAGUE_1_SIZE,
  MIN_PLEDGE_KM,
  POT_SHARE,
  RELEGATION_FINE,
  RULES,
  WEEKLY_BONUS_POINTS,
  ZERO_WEEK_FINE,
  formatClosingDate,
  getRegistrationStatus,
} from "@/lib/registration";
import { SPLITS_2027 } from "@/lib/league2027";
import {
  DossierAtmosphere,
  DossierDivider,
  DossierSectionLabel,
} from "@/components/DossierPrimitives";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Club Dossier & Rules · Mileage Mafia",
  description:
    "How Mileage Mafia 2027 works: Premier League vs Challengers League, Points System, Playoff Weeks, ₹250 Deadline Day fines, and pace cutoffs.",
};

const RULE_METADATA: Record<
  string,
  { tag: string; pill: string; highlight?: string; context?: string }
> = {
  "Strava only": {
    tag: "Tracking",
    pill: "bg-amber-900/50 text-amber-200 border-amber-700/35",
    highlight: "Strava · Treadmill HUD exception",
    context:
      "All runs must be logged on Strava. Manual entries are only allowed for untracked treadmill runs with a clear photo of the final treadmill display.",
  },
  "Running only": {
    tag: "Sport Type",
    pill: "bg-cyan-950/70 text-cyan-200 border-cyan-700/35",
    highlight: "Runs & trail runs only",
    context:
      "Only outdoor/treadmill runs and trail runs count toward your distance. Cycling, football, walks, and gym sessions are excluded.",
  },
  "Pace cutoff": {
    tag: "Pace Floor",
    pill: "bg-amber-900/50 text-amber-200 border-amber-700/35",
    highlight: "9:15 /km · 12:00 trails",
    context:
      "Flat road runs slower than 9:15/km are automatically filtered out. Runs with ≥ 250m elevation gain or designated trail runs relax to 12:00/km.",
  },
  "Premier League & Challengers League": {
    tag: "Divisions",
    pill: "bg-rose-950/80 text-rose-200 border-rose-700/35",
    highlight: `${LEAGUE_1_SIZE} Fixed Seats`,
    context:
      "2026 Cutoff: Runners who logged more than 1,200 km or hit ≥ 50% of their yearly target in 2026 (PCD, Loaf, SD, Kushal, Raja, Adhi) qualified for the Premier League.",
  },
  "Points System": {
    tag: "Scoring",
    pill: "bg-emerald-950/80 text-emerald-200 border-emerald-700/35",
    highlight: `1 km = 1 pt · +${WEEKLY_BONUS_POINTS} wk bonus`,
    context: `Table points reset to 0 every 4 months for each split. Every runner in both divisions earns +${WEEKLY_BONUS_POINTS} bonus points each week they hit their personal weekly target (Annual Target ÷ 52).`,
  },
  "Relegation & Playoff Shootout": {
    tag: "Promotion / Drop",
    pill: "bg-amber-900/50 text-amber-200 border-amber-700/35",
    highlight: "Chal #1 +₹400 · #2 +₹250 Playoff",
    context:
      "Challengers League #1 auto-promotes and banks ₹400. The final 10 days of each split (Apr 21–30, Aug 22–31, Dec 22–31) host a sudden-death km shootout between #5 Premier and #2 Challengers League — whoever logs more km wins, and if #2 Challengers League wins they promote and bank ₹250 (Premier #5 retains on an exact tie).",
  },
  "Locked 52-week target": {
    tag: "Commitment",
    pill: "bg-neutral-800/80 text-neutral-200 border-neutral-600/35",
    highlight: `Closes ${formatClosingDate()}`,
    context:
      "Adjust your target freely until Friday, 15 January 2027. After cutoff, targets lock for all 52 weeks and dropping out forfeits pot eligibility.",
  },
  "The entry fee": {
    tag: "Buy-In",
    pill: "bg-emerald-950/80 text-emerald-200 border-emerald-700/35",
    highlight: `₹${ENTRY_FEE.toLocaleString("en-IN")} Total`,
    context: `₹${POT_SHARE.toLocaleString("en-IN")} goes 100% into the base finisher pot, and ₹${CLUB_SHARE} covers domain hosting and site upkeep.`,
  },
  "₹250 fines & Deadline Days": {
    tag: "Penalties",
    pill: "bg-rose-950/80 text-rose-200 border-rose-700/35",
    highlight: `₹${ZERO_WEEK_FINE} B2B · ₹${RELEGATION_FINE} Relegation`,
    context:
      "All fines must be settled in full on Deadline Days: April 30, August 31, and December 31. Your fine is someone else's reward: it funds the yearly/monthly challenges, birthday run bonuses, weekly streak bonuses etc. Relegated runners also wear the ↓ Relegated badge for the entire next split.",
  },
  "The Base Pot (Both Leagues)": {
    tag: "Base Pot",
    pill: "bg-emerald-950/80 text-emerald-200 border-emerald-700/35",
    highlight: "100% Target = Equal Share",
    context:
      "Every runner in either Premier League or Challengers League who reaches 100% of their yearly target by December 31 splits the ₹1,000 × N Base Pot equally.",
  },
  "Split & Streak Prizes (Every 4 Months)": {
    tag: "70% Split Pool",
    pill: "bg-cyan-950/70 text-cyan-200 border-cyan-700/35",
    highlight: "Prem Top 3 · Chal #1/#2* · Streaks",
    context:
      "Up to 70% of each split's fines funds Premier Top 3 (₹1,000 / ₹750 / ₹500), Challengers League #1 (₹400) & #2 (₹250 only if Playoff won), and highest-tier split streaks (₹150 / ₹200 / ₹300 / ₹400).",
  },
  "Year-End Premier Podium": {
    tag: "30% Year-End Vault",
    pill: "bg-amber-900/50 text-amber-200 border-amber-700/35",
    highlight: "50% / 30% / 20% by Total Pts",
    context:
      "At least 30% of every split's fines locks into the Dec 31 Year-End Vault and splits 50% / 30% / 20% among the top 3 Premier League survivors ranked by total full-year Points (S1 + S2 + S3).",
  },
  "Group votes": {
    tag: "Governance",
    pill: "bg-neutral-800/80 text-neutral-200 border-neutral-600/35",
    highlight: "Majority vote",
    context:
      "Any grey area, GPS glitch, or edge case during the 52 weeks goes to a simple group vote.",
  },
};

export default function RulesPage() {
  const isRegistrationOpen = getRegistrationStatus() !== "closed";

  return (
    <main className="min-h-screen bg-[#0a0a0a] text-white relative overflow-x-hidden selection:bg-cyan-500/25 pb-24">
      <DossierAtmosphere auraColor="#a5f3fc" />

      <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 pt-10 space-y-7">
        {/* ── DOSSIER HEADER ── */}
        <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-5">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2">
              <div className="w-1.5 h-1.5 rounded-full bg-cyan-400 animate-pulse shadow-[0_0_8px_rgba(34,211,238,0.8)]" />
              <span className="text-[10px] font-black uppercase tracking-[0.25em] text-cyan-400">
                Club Dossier · Season 2027
              </span>
            </div>
            <h1 className="text-4xl sm:text-5xl lg:text-6xl font-black tracking-tighter uppercase leading-none text-white">
              Format &amp; Rules
            </h1>
            <p className="text-neutral-400 text-sm max-w-xl pt-1 leading-relaxed">
              Two divisions, three 4-month splits, Sunday consistency bonuses, and sudden-death playoff weeks.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <Link
              href="/waiting-room"
              className="px-3.5 py-2 rounded-full bg-black/40 border border-white/10 hover:border-white/25 text-[10px] font-black uppercase tracking-[0.16em] text-neutral-300 hover:text-white transition-colors"
            >
              Starting Grid
            </Link>
            {isRegistrationOpen ? (
              <Link
                href="/registrations-2027"
                className="px-4 py-2 rounded-full bg-white text-neutral-950 hover:bg-neutral-200 text-[10px] font-black uppercase tracking-[0.16em] transition-colors"
              >
                Registrations 2027 →
              </Link>
            ) : (
              <>
                <Link
                  href="/pot"
                  className="px-3.5 py-2 rounded-full bg-black/40 border border-white/10 hover:border-white/25 text-[10px] font-black uppercase tracking-[0.16em] text-neutral-300 hover:text-white transition-colors"
                >
                  Pot &amp; Fines
                </Link>
                <Link
                  href="/leaderboard"
                  className="px-4 py-2 rounded-full bg-white text-neutral-950 hover:bg-neutral-200 text-[10px] font-black uppercase tracking-[0.16em] transition-colors"
                >
                  ← Standings
                </Link>
              </>
            )}
          </div>
        </header>

        <DossierDivider />

        {/* ── QUICK REFERENCE TILES ── */}
        <section className="space-y-3">
          <DossierSectionLabel>Core Parameters</DossierSectionLabel>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 sm:gap-3">
            <div className="p-4 rounded-xl bg-black/30 border border-white/5 space-y-1.5">
              <div className="text-[9.5px] font-black uppercase tracking-[0.2em] text-neutral-500">
                Season Floor
              </div>
              <div className="text-2xl font-black tracking-tight tabular-nums text-white">
                {MIN_PLEDGE_KM} km
              </div>
              <div className="text-[10.5px] text-neutral-500 font-mono">
                Locked 15 Jan 2027
              </div>
            </div>

            <div className="p-4 rounded-xl bg-black/30 border border-white/5 space-y-1.5">
              <div className="text-[9.5px] font-black uppercase tracking-[0.2em] text-neutral-500">
                Pace Cutoff
              </div>
              <div className="text-2xl font-black tracking-tight tabular-nums text-amber-200">
                9:15 /km
              </div>
              <div className="text-[10.5px] text-neutral-500 font-mono">
                12:00/km trails &amp; ≥250m
              </div>
            </div>

            <div className="p-4 rounded-xl bg-black/30 border border-white/5 space-y-1.5">
              <div className="text-[9.5px] font-black uppercase tracking-[0.2em] text-neutral-500">
                Unified Fines
              </div>
              <div className="text-2xl font-black tracking-tight tabular-nums text-rose-200">
                ₹{ZERO_WEEK_FINE}
              </div>
              <div className="text-[10.5px] text-neutral-500 font-mono">
                B2B 0-km &amp; Relegations
              </div>
            </div>

            <div className="p-4 rounded-xl bg-black/30 border border-white/5 space-y-1.5">
              <div className="text-[9.5px] font-black uppercase tracking-[0.2em] text-neutral-500">
                Entry Buy-In
              </div>
              <div className="text-2xl font-black tracking-tight tabular-nums text-emerald-200">
                ₹{ENTRY_FEE.toLocaleString("en-IN")}
              </div>
              <div className="text-[10.5px] text-neutral-500 font-mono">
                ₹1,000 pot + ₹200 upkeep
              </div>
            </div>
          </div>
        </section>

        {/* ── 60-SECOND FORMAT GUIDE ── */}
        <section className="space-y-3">
          <DossierSectionLabel
            rightSlot={
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-neutral-500">
                Points Reset Every 4 Months
              </span>
            }
          >
            60-Second League Architecture
          </DossierSectionLabel>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            {/* Card 1: Division Pyramid */}
            <div className="relative rounded-2xl overflow-hidden bg-rose-950/10 border border-rose-500/25 p-6 space-y-5">
              <div className="absolute left-0 top-0 bottom-0 w-1 bg-rose-700" />
              <div className="space-y-1">
                <div className="text-[9.5px] font-black uppercase tracking-[0.22em] text-rose-200">
                  01 · The Pyramid
                </div>
                <h3 className="text-xl font-black uppercase tracking-tight text-white">
                  Premier League (6 Seats) vs. Challengers League
                </h3>
                <p className="text-xs sm:text-sm text-neutral-400 leading-relaxed">
                  The Premier League holds strictly <strong className="text-white">6 seats</strong> all year. Returning veterans and all 2027 debutants battle upward from Challengers League.
                </p>
              </div>

              <div className="space-y-2.5">
                <div className="rounded-xl bg-black/35 border border-white/5 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black uppercase tracking-wider text-white">
                      Premier League · Top Flight
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-widest bg-amber-900/50 text-amber-200 border border-amber-700/35">
                      Podium Eligible
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div className="rounded-lg bg-black/40 border border-white/5 p-2.5">
                      <div className="text-[9.5px] font-black uppercase tracking-wider text-neutral-500">
                        #01 – #04
                      </div>
                      <div className="font-black text-white mt-0.5">Safe</div>
                    </div>
                    <div className="rounded-lg bg-amber-950/25 border border-amber-700/30 p-2.5">
                      <div className="text-[9.5px] font-black uppercase tracking-wider text-amber-200/70">
                        #05 Seat
                      </div>
                      <div className="font-black text-amber-200 mt-0.5">Playoff</div>
                    </div>
                    <div className="rounded-lg bg-rose-950/30 border border-rose-700/30 p-2.5">
                      <div className="text-[9.5px] font-black uppercase tracking-wider text-rose-200/70">
                        #06 Seat
                      </div>
                      <div className="font-black text-rose-200 mt-0.5">↓ Drop</div>
                    </div>
                  </div>
                </div>

                <div className="rounded-xl bg-black/35 border border-white/5 p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-black uppercase tracking-wider text-white">
                      Challengers League · Contenders Grid
                    </span>
                    <span className="text-[10px] font-mono text-neutral-500">
                      Open Grid (N − 6)
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div className="rounded-lg bg-emerald-950/30 border border-emerald-700/30 p-2.5">
                      <div className="text-[9.5px] font-black uppercase tracking-wider text-emerald-200/70">
                        #01 Spot
                      </div>
                      <div className="font-black text-emerald-200 mt-0.5">↑ Up +₹400</div>
                    </div>
                    <div className="rounded-lg bg-amber-950/25 border border-amber-700/30 p-2.5">
                      <div className="text-[9.5px] font-black uppercase tracking-wider text-amber-200/70">
                        #02 Spot
                      </div>
                      <div className="font-black text-amber-200 mt-0.5">Playoff +₹250*</div>
                    </div>
                    <div className="rounded-lg bg-black/40 border border-white/5 p-2.5">
                      <div className="text-[9.5px] font-black uppercase tracking-wider text-neutral-500">
                        #03 – #N
                      </div>
                      <div className="font-black text-neutral-300 mt-0.5">Pack</div>
                    </div>
                  </div>
                </div>
              </div>

              <p className="text-xs text-neutral-400 leading-relaxed">
                <strong className="text-amber-200">Playoff Shootout (Wks 17, 34, 52):</strong> #05 Premier League faces #02 Challengers League in a 7-day raw-km showdown — if #02 Challengers League wins, they earn promotion + <strong className="text-emerald-200">₹250</strong>. Relegated runners pay <strong className="text-rose-200">₹{RELEGATION_FINE}</strong> and carry the <strong className="text-rose-200">↓ Relegated</strong> badge next split.
              </p>
            </div>

            {/* Card 2: Points System */}
            <div className="relative rounded-2xl overflow-hidden bg-emerald-950/12 border border-emerald-500/25 p-6 flex flex-col justify-between space-y-5">
              <div className="absolute left-0 top-0 bottom-0 w-1 bg-emerald-600" />
              <div className="space-y-1">
                <div className="text-[9.5px] font-black uppercase tracking-[0.22em] text-emerald-200">
                  02 · Points System
                </div>
                <h3 className="text-xl font-black uppercase tracking-tight text-white">
                  Mileage + Sunday Target Bonus
                </h3>
                <p className="text-xs sm:text-sm text-neutral-400 leading-relaxed">
                  Standings inside each 4-month split run on <strong className="text-white">Points (pts)</strong> — balancing raw volume with weekly consistency.
                </p>
              </div>

              <div className="rounded-xl bg-black/40 border border-white/5 p-4 space-y-2">
                <div className="text-[9.5px] font-black uppercase tracking-[0.2em] text-neutral-500">
                  Split Formula
                </div>
                <div className="text-2xl sm:text-3xl font-black tracking-tight text-white tabular-nums">
                  1 KM = 1 PT{" "}
                  <span className="text-emerald-200">+{WEEKLY_BONUS_POINTS} WK BONUS</span>
                </div>
                <p className="text-xs text-neutral-400 leading-relaxed">
                  Clear your weekly quota (<span className="text-white font-semibold">Annual Target ÷ 52</span>) before Sunday 11:59 pm IST to bank <strong className="text-emerald-200">+{WEEKLY_BONUS_POINTS} bonus pts</strong>.
                </p>
              </div>

              <div className="space-y-2.5 text-xs">
                <div className="rounded-xl bg-black/35 border border-white/5 p-3.5">
                  <div className="text-[9.5px] font-black uppercase tracking-[0.2em] text-amber-200 mb-1">
                    Whole-Number Points · Weekly Flooring
                  </div>
                  <p className="text-neutral-400 leading-relaxed">
                    Points are strictly whole numbers: each week&apos;s distance is rounded down before scoring, so <strong className="text-white">14.7 km earns 14 points</strong> (+{WEEKLY_BONUS_POINTS} bonus if your personal weekly target is met).
                  </p>
                </div>

                <div className="rounded-xl bg-black/35 border border-white/5 p-3.5 text-neutral-400">
                  <strong className="text-white">Sunday Threshold Hook:</strong> Need 20.0 km/wk and sitting at 16.5 km on Sunday night? A 3.5 km jog banks <strong className="text-emerald-200">+13.5 pts</strong> instead of 3.5.
                </div>
              </div>
            </div>
          </div>

          {/* 3 Splits Schedule */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
            {SPLITS_2027.map((s) => (
              <div
                key={s.id}
                className="rounded-xl bg-black/30 border border-white/5 p-4 space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-black uppercase tracking-[0.2em] text-cyan-400">
                    {s.label}
                  </span>
                  <span className="text-[10px] font-mono text-neutral-400">
                    {s.months}
                  </span>
                </div>
                <div className="text-sm font-black text-white tabular-nums">
                  Wks {s.regularStartWeek}–{s.regularEndWeek} ·{" "}
                  <span className="text-amber-200">Playoff {s.playoffDateLabel}</span>
                </div>
                <div className="text-[10.5px] font-mono text-neutral-500">
                  Deadline Day: {s.auditDateLabel}
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* ── PODIUM GUARDRAIL ── */}
        <section className="space-y-3">
          <DossierSectionLabel
            rightSlot={
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-emerald-300">
                Base ₹1,000 × N Pot Open to Both Leagues
              </span>
            }
          >
            Year-End Podium &amp; Guardrail
          </DossierSectionLabel>

          <div className="rounded-2xl bg-black/30 border border-white/5 p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-lg font-black uppercase tracking-tight text-white">
                  Ranked by Total Full-Year Points Among Split 3 Premier League Survivors
                </h3>
                <p className="text-xs text-neutral-400 mt-1">
                  70 / 30 Split Reserve: Up to 70% of each split&apos;s fines funds Premier Top 3 (₹1,000 / ₹750 / ₹500), Challengers League #1 (₹400) &amp; #2 (₹250 only if Playoff won), and highest-tier split streaks (₹150 / ₹200 / ₹300 / ₹400). At least 30% (+ unused surplus) locks into the Year-End Vault and splits 50% / 30% / 20% on December 31.
                </p>
              </div>
              <span className="px-3 py-1 rounded-full text-[9.5px] font-black uppercase tracking-widest bg-rose-950/80 text-rose-200 border border-rose-700/35">
                Premier League Only
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="rounded-xl bg-amber-900/15 border border-amber-500/25 p-4 flex items-center justify-between">
                <div>
                  <div className="text-[9.5px] font-black uppercase tracking-[0.2em] text-amber-200">
                    01 · Champion
                  </div>
                  <div className="text-xs text-neutral-400 mt-0.5">Highest Total Pts</div>
                </div>
                <span className="text-2xl font-black tabular-nums text-amber-200">
                  50%
                </span>
              </div>

              <div className="rounded-xl bg-white/[0.03] border border-white/10 p-4 flex items-center justify-between">
                <div>
                  <div className="text-[9.5px] font-black uppercase tracking-[0.2em] text-neutral-300">
                    02 · Runner-Up
                  </div>
                  <div className="text-xs text-neutral-400 mt-0.5">2nd Most Pts</div>
                </div>
                <span className="text-2xl font-black tabular-nums text-neutral-200">
                  30%
                </span>
              </div>

              <div className="rounded-xl bg-amber-950/20 border border-amber-700/25 p-4 flex items-center justify-between">
                <div>
                  <div className="text-[9.5px] font-black uppercase tracking-[0.2em] text-amber-300/80">
                    03 · Third Step
                  </div>
                  <div className="text-xs text-neutral-400 mt-0.5">3rd Most Pts</div>
                </div>
                <span className="text-2xl font-black tabular-nums text-amber-300/90">
                  20%
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* ── COMPLETE CLAUSES ── */}
        <section className="space-y-3">
          <DossierSectionLabel
            rightSlot={
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-neutral-500">
                Agreed on Sign Up
              </span>
            }
          >
            All {RULES.length} Syndicate Clauses
          </DossierSectionLabel>

          <div className="space-y-2.5">
            {RULES.map((rule, idx) => {
              const meta = RULE_METADATA[rule.title] ?? {
                tag: "Rule",
                pill: "bg-neutral-800 text-neutral-200 border-neutral-600/35",
              };
              const num = String(idx + 1).padStart(2, "0");

              return (
                <div
                  key={rule.title}
                  className="rounded-xl bg-black/30 border border-white/5 hover:border-white/10 transition-colors p-5 space-y-2.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span className="text-xs font-black tabular-nums text-neutral-500">
                        {num}
                      </span>
                      <h3 className="text-base sm:text-lg font-black uppercase tracking-tight text-white">
                        {rule.title}
                      </h3>
                    </div>

                    <div className="flex items-center gap-2">
                      <span
                        className={`px-2.5 py-0.5 rounded-full border text-[9px] font-black uppercase tracking-widest ${meta.pill}`}
                      >
                        {meta.tag}
                      </span>
                      {meta.highlight && (
                        <span className="hidden sm:inline-block px-2.5 py-0.5 rounded-full bg-white/[0.04] border border-white/10 text-[10px] font-mono text-neutral-300">
                          {meta.highlight}
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="text-sm text-neutral-300 leading-relaxed">
                    {rule.desc}
                  </p>

                  {meta.context && (
                    <p className="text-xs text-neutral-500 font-mono pt-0.5">
                      › {meta.context}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </main>
  );
}
