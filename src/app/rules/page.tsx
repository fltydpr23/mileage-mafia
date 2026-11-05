import React from "react";
import Link from "next/link";
import type { Metadata } from "next";
import { RULES, ENTRY_FEE, POT_SHARE, CLUB_SHARE, MIN_PLEDGE_KM, formatClosingDate } from "@/lib/registration";

export const metadata: Metadata = {
  title: "Club Rules · Mileage Mafia",
  description: "The ground rules agreed upon by every runner on sign up.",
};

const RULE_METADATA: Record<string, { tag: string; tagColor: string; highlight?: string; context?: string }> = {
  "Strava only": {
    tag: "TRACKING",
    tagColor: "bg-orange-500/10 text-orange-400 ring-orange-500/30",
    highlight: "Strava runs only",
    context: "Runs must be recorded and synced through Strava. Manually created entries or edited runs will not count.",
  },
  "Running only": {
    tag: "SPORT TYPE",
    tagColor: "bg-blue-500/10 text-blue-400 ring-blue-500/30",
    highlight: "Runs & trail runs only",
    context: "Only runs and trail runs count toward your distance. Cycling, football, gym sessions, and walks do not count.",
  },
  "Pace cutoff": {
    tag: "PACE FLOOR",
    tagColor: "bg-amber-500/10 text-amber-400 ring-amber-500/30",
    highlight: "9:15 /km (12:00 on trails/hills)",
    context: "Flat road runs slower than 9:15/km are filtered out. For runs with ≥ 350m elevation gain or designated trail runs, the pace cutoff is relaxed to 12:00/km.",
  },
  "Registration window": {
    tag: "DEADLINE",
    tagColor: "bg-red-500/10 text-red-400 ring-red-500/30",
    highlight: formatClosingDate(),
    context: "Registration opens mid-December and closes 8 January 2027 at 11:59 pm IST. You may adjust your target anytime before this cutoff. No late signups or changes allowed once closed.",
  },
  "Target is locked": {
    tag: "TARGETS",
    tagColor: "bg-zinc-500/10 text-zinc-300 ring-zinc-500/30",
    highlight: "Locked after cutoff",
    context: "You can adjust your target anytime up until 8 January 2027. Once the window closes, your distance is permanently locked and cannot be lowered mid-season.",
  },
  "Full-year commitment": {
    tag: "COMMITMENT",
    tagColor: "bg-rose-500/10 text-rose-400 ring-rose-500/30",
    highlight: "All 52 weeks",
    context: "Joining means committing to the full calendar year. Dropping out early forfeits your entry fee and pot eligibility.",
  },
  "The entry fee": {
    tag: "ENTRY FEE",
    tagColor: "bg-emerald-500/10 text-emerald-400 ring-emerald-500/30",
    highlight: `₹${ENTRY_FEE.toLocaleString("en-IN")} Total`,
    context: `₹${POT_SHARE.toLocaleString("en-IN")} goes straight into the prize pot, and ₹${CLUB_SHARE.toLocaleString("en-IN")} covers domain hosting and site upkeep.`,
  },
  "No back-to-back zero weeks": {
    tag: "ZERO WEEKS",
    tagColor: "bg-red-500/10 text-red-400 ring-red-500/30",
    highlight: "₹500 / settled quarterly",
    context: "Missing one week is fine. Logging 0 km two weeks in a row triggers an automatic ₹500 fine, settled at the end of each quarter (March 31, June 30, September 30, and December 31) into the penalty pool.",
  },
  "Splitting the pot": {
    tag: "POT & BONUSES",
    tagColor: "bg-emerald-500/10 text-emerald-400 ring-emerald-500/30",
    highlight: "Equal split + podium",
    context: "All finishers split the base entry pot equally. The penalty pool funds year-end podium bonuses (₹5k for 1st, ₹3k for 2nd, ₹2k for 3rd) and in-season streak challenges.",
  },
  "Group votes": {
    tag: "VOTING",
    tagColor: "bg-purple-500/10 text-purple-400 ring-purple-500/30",
    highlight: "Majority vote",
    context: "If there is ever a grey area, edge case, or dispute, we put it to a simple group vote and go with the majority.",
  },
};

export default function RulesPage() {
  return (
    <main className="min-h-screen bg-neutral-950 text-white selection:bg-red-500/30 pb-20">
      {/* Background radial glow */}
      <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(900px_circle_at_20%_-10%,rgba(255,255,255,0.06),transparent_60%),radial-gradient(900px_circle_at_90%_0%,rgba(239,68,68,0.08),transparent_55%),radial-gradient(900px_circle_at_50%_110%,rgba(16,185,129,0.04),transparent_55%)]" />

      <div className="relative max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-14 space-y-10">
        {/* Header section */}
        <header className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 border-b border-white/10 pb-8">
          <div className="min-w-0 space-y-2">
            <div className="flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-red-600 animate-pulse" />
              <span className="text-neutral-400 text-xs uppercase tracking-[0.35em] font-mono font-bold">
                Mileage Mafia
              </span>
            </div>
            <h1 className="text-3xl sm:text-4xl md:text-5xl font-black uppercase tracking-tight text-white">
              Club <span className="text-red-600">Rules</span>
            </h1>
            <p className="text-neutral-400 text-sm sm:text-base max-w-2xl leading-relaxed">
              The ground rules agreed upon by every runner on sign up. Simple, honest, and enforced equally across the full year.
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <Link
              href="/pot"
              className="px-4 py-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs font-mono font-bold tracking-widest text-zinc-300 hover:text-white transition-all active:scale-95"
            >
              💸 POT & FINES
            </Link>
            <Link
              href="/leaderboard"
              className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 border border-red-500/50 text-xs font-mono font-bold tracking-widest text-white transition-all shadow-[0_0_20px_rgba(220,38,38,0.3)] active:scale-95"
            >
              ← LEADERBOARD
            </Link>
          </div>
        </header>

        {/* Quick Reference Metric Pills */}
        <section className="grid grid-cols-2 md:grid-cols-4 gap-3">
          <div className="bg-[#0e0e10] border border-white/10 rounded-2xl p-4 flex flex-col justify-between">
            <span className="text-[10px] font-mono uppercase tracking-widest text-neutral-400">Min. Target</span>
            <span className="text-2xl font-black font-mono text-white mt-1">{MIN_PLEDGE_KM} KM</span>
            <span className="text-[11px] text-neutral-400 mt-1 font-mono">Season Floor</span>
          </div>

          <div className="bg-[#0e0e10] border border-white/10 rounded-2xl p-4 flex flex-col justify-between">
            <span className="text-[10px] font-mono uppercase tracking-widest text-neutral-400">Pace Cutoff</span>
            <span className="text-2xl font-black font-mono text-amber-400 mt-1">9:15 /km</span>
            <span className="text-[11px] text-neutral-400 mt-1 font-mono">12:00/km on trails & hills</span>
          </div>

          <div className="bg-[#0e0e10] border border-white/10 rounded-2xl p-4 flex flex-col justify-between">
            <span className="text-[10px] font-mono uppercase tracking-widest text-neutral-400">Zero-KM Fine</span>
            <span className="text-2xl font-black font-mono text-red-500 mt-1">₹500</span>
            <span className="text-[11px] text-neutral-400 mt-1 font-mono">Settled Quarterly</span>
          </div>

          <div className="bg-[#0e0e10] border border-white/10 rounded-2xl p-4 flex flex-col justify-between">
            <span className="text-[10px] font-mono uppercase tracking-widest text-neutral-400">Entry Buy-In</span>
            <span className="text-2xl font-black font-mono text-emerald-400 mt-1">₹{ENTRY_FEE.toLocaleString("en-IN")}</span>
            <span className="text-[11px] text-neutral-400 mt-1 font-mono">₹1,000 pot + ₹299 upkeep</span>
          </div>
        </section>

        {/* Podium Bonuses Card */}
        <section className="bg-[#0e0e10] border border-white/10 rounded-2xl p-5 sm:p-6 space-y-4 shadow-xl">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-white/10 pb-4">
            <div>
              <span className="text-[10px] font-mono uppercase tracking-widest text-amber-400 font-bold">
                Year-End Podium & In-Season Bounties
              </span>
              <h3 className="text-base sm:text-lg font-bold uppercase tracking-tight text-white mt-0.5">
                Funded by the Quarterly Penalty Pool
              </h3>
            </div>
            <span className="text-xs font-mono text-neutral-400">
              Base pot remains 100% protected for finishers
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="bg-black/40 border border-amber-500/20 rounded-xl p-4 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-amber-400 font-bold">
                  🥇 1st Place
                </span>
                <p className="text-xs text-neutral-400 font-mono mt-0.5">Champion Bonus</p>
              </div>
              <span className="text-2xl font-black font-mono text-amber-400">₹5,000</span>
            </div>

            <div className="bg-black/40 border border-zinc-400/20 rounded-xl p-4 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-300 font-bold">
                  🥈 2nd Place
                </span>
                <p className="text-xs text-neutral-400 font-mono mt-0.5">Runner-Up Bonus</p>
              </div>
              <span className="text-2xl font-black font-mono text-zinc-300">₹3,000</span>
            </div>

            <div className="bg-black/40 border border-amber-700/30 rounded-xl p-4 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-mono uppercase tracking-wider text-amber-600 font-bold">
                  🥉 3rd Place
                </span>
                <p className="text-xs text-neutral-400 font-mono mt-0.5">3rd Step Bonus</p>
              </div>
              <span className="text-2xl font-black font-mono text-amber-600">₹2,000</span>
            </div>
          </div>

          <p className="text-xs text-neutral-400 font-mono pt-1">
            Surplus fines beyond the ₹10,000 podium pool fund streak milestones (2-week / 4-week consistency challenges) and crew badges throughout the 52 weeks.
          </p>
        </section>

        {/* Rules Ledger */}
        <section className="space-y-4">
          <div className="flex items-center justify-between px-1">
            <h2 className="text-xs font-mono uppercase tracking-[0.25em] text-neutral-400 font-bold">
              The 10 Rules
            </h2>
            <span className="text-[11px] font-mono text-neutral-400">
              Agreed on Sign Up
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3.5">
            {RULES.map((rule, idx) => {
              const meta = RULE_METADATA[rule.title] || {
                tag: "RULE",
                tagColor: "bg-white/5 text-neutral-300 ring-white/10",
              };
              const ruleNumber = String(idx + 1).padStart(2, "0");
              const showCategory = idx === 0 || RULES[idx - 1].category !== rule.category;

              return (
                <React.Fragment key={rule.title}>
                  {showCategory ? (
                    <div className="pt-4 first:pt-0 px-1 flex items-center gap-3">
                      <span className="text-[11px] font-mono uppercase tracking-[0.22em] text-red-500 font-bold">
                        [ {rule.category} ]
                      </span>
                      <div className="h-px flex-1 bg-white/10" />
                    </div>
                  ) : null}
                  <div
                    className="group bg-[#0a0a0c] hover:bg-[#111115] border border-white/10 hover:border-white/20 rounded-2xl p-5 sm:p-6 transition-all duration-200 shadow-xl"
                  >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-lg font-black text-red-500 select-none">
                        #{ruleNumber}
                      </span>
                      <h3 className="text-lg sm:text-xl font-bold tracking-tight text-white group-hover:text-red-400 transition-colors uppercase">
                        {rule.title}
                      </h3>
                    </div>

                    <div className="flex items-center gap-2 self-start sm:self-auto">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold tracking-widest ring-1 ${meta.tagColor}`}
                      >
                        {meta.tag}
                      </span>
                      {meta.highlight && (
                        <span className="hidden sm:inline-block px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold tracking-wider bg-white/5 text-zinc-300 border border-white/10">
                          {meta.highlight}
                        </span>
                      )}
                    </div>
                  </div>

                  <p className="text-sm sm:text-base text-neutral-300 leading-relaxed font-sans mb-3">
                    {rule.desc}
                  </p>

                  {meta.context && (
                    <div className="bg-black/40 border border-white/5 rounded-xl px-3.5 py-2.5 text-xs font-mono text-neutral-400 flex items-start gap-2">
                      <span className="text-red-500 select-none font-bold">›</span>
                      <span>{meta.context}</span>
                    </div>
                  )}
                </div>
                </React.Fragment>
              );
            })}
          </div>
        </section>

        {/* Bottom Banner */}
        <footer className="border border-white/10 rounded-2xl p-6 bg-gradient-to-r from-red-950/20 via-[#0a0a0c] to-[#0a0a0c] flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="space-y-1 text-center sm:text-left">
            <h4 className="text-sm font-bold uppercase tracking-wider text-white">
              Questions or Grey Areas?
            </h4>
            <p className="text-xs text-neutral-400 font-mono">
              Any edge cases or disputed runs are decided together by a simple group vote.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <Link
              href="/onboarding-2027"
              className="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 text-xs font-mono font-bold tracking-wider text-white transition-all"
            >
              2027 REGISTRATION
            </Link>
            <Link
              href="/leaderboard"
              className="px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-xs font-mono font-bold tracking-wider text-white transition-all shadow-[0_0_20px_rgba(220,38,38,0.4)]"
            >
              BACK TO LEADERBOARD →
            </Link>
          </div>
        </footer>
      </div>
    </main>
  );
}
