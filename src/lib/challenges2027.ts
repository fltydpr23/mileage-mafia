import {
  SPLITS_2027,
  countZeroWeekFineIncidents,
  getBonusThresholdKm,
  resolveCanonicalId,
  type LeagueTier,
  type SplitDefinition,
  type SplitEvaluation,
} from "./league2027.ts";
import { RELEGATION_FINE } from "./registration.ts";

export type ChallengeCategory = "STREAK" | "CALENDAR" | "MILESTONE";

export type ChallengeDefinition = {
  id: string;
  title: string;
  subtitle: string;
  criteria: string;
  category: ChallengeCategory;
  cashInr: number;
  splitPoints: number;
  cadenceLabel: string;
  badgeLabel: string;
  /** If set, only active in that specific split (e.g. Monsoon Survival in Split 2). */
  onlySplit?: 1 | 2 | 3;
};

export const CHALLENGES_2027: readonly ChallengeDefinition[] = [
  {
    id: "double_tap",
    title: "Double Tap",
    subtitle: "2-Week Target Streak",
    criteria: "Hit your weekly target 2 weeks in a row within a split.",
    category: "STREAK",
    cashInr: 0,
    splitPoints: 0,
    cadenceLabel: "1× per split",
    badgeLabel: "2× Locked",
  },
  {
    id: "monthly_grinder",
    title: "Monthly Grinder",
    subtitle: "4-Week Target Streak",
    criteria: "Hit your weekly target 4 consecutive weeks within a split (highest streak tier pays per split).",
    category: "STREAK",
    cashInr: 150,
    splitPoints: 0,
    cadenceLabel: "Highest streak/split",
    badgeLabel: "4-Wk Machine",
  },
  {
    id: "six_week_stride",
    title: "Six-Week Stride",
    subtitle: "6-Week Target Streak",
    criteria: "Hit your weekly target 6 consecutive weeks within a split (highest streak tier pays per split).",
    category: "STREAK",
    cashInr: 200,
    splitPoints: 0,
    cadenceLabel: "Highest streak/split",
    badgeLabel: "6-Wk Stride",
  },
  {
    id: "iron_eight",
    title: "Iron Eight",
    subtitle: "8-Week Target Streak",
    criteria: "Hit your weekly target 8 consecutive weeks within a split (highest streak tier pays per split).",
    category: "STREAK",
    cashInr: 300,
    splitPoints: 0,
    cadenceLabel: "Highest streak/split",
    badgeLabel: "Iron Eight",
  },
  {
    id: "centurion_split",
    title: "Centurion Split",
    subtitle: "12+ Target Weeks in a Split",
    criteria: "Hit your weekly target in at least 12 regular weeks of the split (highest streak tier pays per split).",
    category: "STREAK",
    cashInr: 400,
    splitPoints: 0,
    cadenceLabel: "Highest streak/split",
    badgeLabel: "Split Titan",
  },
  {
    id: "birthday_miles",
    title: "Birthday Miles",
    subtitle: "Birthday Run Honour",
    criteria: "Log a valid run on your birthday (MM-DD from 2027 registration DOB).",
    category: "CALENDAR",
    cashInr: 0,
    splitPoints: 0,
    cadenceLabel: "Birth split",
    badgeLabel: "Birthday Run",
  },
  {
    id: "monsoon_survival",
    title: "Monsoon Survival",
    subtitle: "Peak Rain Consistency",
    criteria: "Hit your weekly target at least twice during July (Split 2 · Wks 27–30).",
    category: "CALENDAR",
    cashInr: 150,
    splitPoints: 0,
    cadenceLabel: "Split 2 only",
    badgeLabel: "Monsoon Proof",
    onlySplit: 2,
  },
  {
    id: "giant_killer",
    title: "Giant Killer",
    subtitle: "Playoff Shootout Upset",
    criteria: "Win that split's 10-day Playoff shootout (Apr 21–30, Aug 22–31, Dec 22–31) as the #2 Challengers League seed (earns promotion + ₹250 bonus).",
    category: "CALENDAR",
    cashInr: 0,
    splitPoints: 0,
    cadenceLabel: "Playoff badge",
    badgeLabel: "Giant Killer",
  },
  {
    id: "first_500",
    title: "First to 500 KM",
    subtitle: "Season Milestone Race",
    criteria: "First runner in the club to cross 500 km YTD.",
    category: "MILESTONE",
    cashInr: 250,
    splitPoints: 0,
    cadenceLabel: "Season-long",
    badgeLabel: "500 First",
  },
  {
    id: "first_1000",
    title: "First to 1,000 KM",
    subtitle: "Underboss Milestone Race",
    criteria: "First runner in the club to cross 1,000 km YTD.",
    category: "MILESTONE",
    cashInr: 350,
    splitPoints: 0,
    cadenceLabel: "Season-long",
    badgeLabel: "1K First",
  },
  {
    id: "first_1500",
    title: "First to 1,500 KM",
    subtitle: "Apex Volume Race",
    criteria: "First runner in the club to cross 1,500 km YTD.",
    category: "MILESTONE",
    cashInr: 500,
    splitPoints: 0,
    cadenceLabel: "Season-long",
    badgeLabel: "1.5K First",
  },
  {
    id: "unbroken_52",
    title: "Unbroken 52",
    subtitle: "No Zero Weeks All Year",
    criteria: "Log anything more than 0 km every single week for all 52 weeks of the year — zero empty weeks.",
    category: "MILESTONE",
    cashInr: 0,
    splitPoints: 0,
    cadenceLabel: "Ultra-rare · 52/52 wks",
    badgeLabel: "Unbroken 52",
  },
] as const;

export const SPLIT_CHALLENGES = CHALLENGES_2027.filter(
  (c) => c.category !== "MILESTONE"
);
export const SEASON_MILESTONE_CHALLENGES = CHALLENGES_2027.filter(
  (c) => c.category === "MILESTONE"
);

export type UnlockedChallenge = {
  challengeId: string;
  title: string;
  badgeLabel: string;
  cashInr: number;
  splitPoints: number;
  splitId: 1 | 2 | 3 | null;
  weekAchieved?: number | null;
  detail: string;
};

export type RunnerChallengeSummary = {
  runnerId: string;
  name: string;
  tier: LeagueTier;
  currentTargetStreak: number;
  bestTargetStreak: number;
  targetWeeksHit: number;
  currentActiveStreak: number;
  bestActiveStreak: number;
  unlocked: UnlockedChallenge[];
  totalCashEarnedInr: number;
  totalBonusPoints: number;
  bonusPointsBySplit: Record<1 | 2 | 3, number>;
  finesOwedInr: number;
  netWalletInr: number;
};

export type SplitChallengesEvaluation = {
  split: SplitDefinition;
  byRunnerId: Record<string, RunnerChallengeSummary>;
  summaries: RunnerChallengeSummary[];
  totalBountiesEarnedInr: number;
  totalSplitFinesInr: number;
};

export type ChallengeRunnerInput = {
  name: string;
  annualTargetKm: number;
  yearlyKm: number;
  completionPct: number;
  weeklyKms: readonly number[];
  hasWeeklyLogs: boolean;
  dobIso?: string | null;
  birthdayRunKm?: number;
  tierBySplit?: Record<1 | 2 | 3, LeagueTier>;
  /** Optional legacy/sheet fine fallback if split weekly logs are missing */
  finesOwedInr?: number;
};

export type ClubChallengesEvaluation = {
  activeSplitId: 1 | 2 | 3;
  bySplit: Record<1 | 2 | 3, SplitChallengesEvaluation>;
  /** Active split runner map (for /leaderboard & Runner Dossier quick lookup) */
  byRunnerId: Record<string, RunnerChallengeSummary>;
  /** Active split runner list */
  summaries: RunnerChallengeSummary[];
  milestoneWinners: Record<
    string,
    { runnerId: string; name: string; km: number; weekCrossed: number; cashInr: number } | null
  >;
  unbroken52Winners: Array<{ runnerId: string; name: string; yearlyKm: number }>;
  unbrokenProgressByRunnerId: Record<
    string,
    { activeWeeksLogged: number; elapsedWeeks: number; isStillUnbroken: boolean }
  >;
  totalBountiesEarnedInr: number;
  totalSeasonMilestonesInr: number;
};

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function getActiveSplitId(week: number): 1 | 2 | 3 {
  if (week <= 17) return 1;
  if (week <= 34) return 2;
  return 3;
}

function evaluateSingleSplitChallenges(
  sp: SplitDefinition,
  runners: readonly ChallengeRunnerInput[],
  cappedWeek: number,
  giantKillerId: string | null,
  relegatedIds: ReadonlySet<string>
): SplitChallengesEvaluation {
  const byRunnerId: Record<string, RunnerChallengeSummary> = {};
  const summaries: RunnerChallengeSummary[] = [];

  const splitEndWeek = Math.min(cappedWeek, sp.playoffWeek);
  const regularEnd = Math.min(cappedWeek, sp.regularEndWeek);
  const splitStarted = cappedWeek >= sp.regularStartWeek;

  for (const r of runners) {
    const id = resolveCanonicalId(r.name);
    const tierForSplit = r.tierBySplit?.[sp.id] ?? "SUB_LEAGUE";
    const bar = getBonusThresholdKm(r.annualTargetKm, tierForSplit);

    const unlocked: UnlockedChallenge[] = [];
    let currentTargetStreak = 0;
    let bestTargetStreak = 0;
    let targetWeeksHit = 0;
    let currentActiveStreak = 0;
    let bestActiveStreak = 0;
    let splitBonusPoints = 0;

    if (splitStarted && r.hasWeeklyLogs) {
      let sixWeekClaimed = false;
      let ironEightClaimed = false;
      let doubleTapClaimed = false;
      let monthlyClaimed = false;
      let centurionClaimed = false;
      let splitHits = 0;
      let twelfthHitWeek: number | null = null;

      // Track >0 km active weeks count for telemetry (not used to unlock target streaks)
      for (let w = sp.regularStartWeek; w <= splitEndWeek; w++) {
        const km = Math.max(0, r.weeklyKms[w - 1] ?? 0);
        if (km > 0) {
          currentActiveStreak += 1;
          if (currentActiveStreak > bestActiveStreak) {
            bestActiveStreak = currentActiveStreak;
          }
        } else {
          currentActiveStreak = 0;
        }
      }

      // Weekly-target streaks inside regular weeks of this split (2, 4, 6, 8 consecutive target hits)
      for (let w = sp.regularStartWeek; w <= regularEnd; w++) {
        const km = Math.max(0, r.weeklyKms[w - 1] ?? 0);
        const hit = bar > 0 && km > 0 && round1(km) >= bar;

        if (hit) {
          splitHits += 1;
          if (splitHits === 12 && twelfthHitWeek === null) {
            twelfthHitWeek = w;
          }
          currentTargetStreak += 1;
          if (currentTargetStreak > bestTargetStreak) {
            bestTargetStreak = currentTargetStreak;
          }

          if (currentTargetStreak >= 2 && !doubleTapClaimed) {
            doubleTapClaimed = true;
            unlocked.push({
              challengeId: "double_tap",
              title: "Double Tap",
              badgeLabel: "2× Locked",
              cashInr: 0,
              splitPoints: 0,
              splitId: sp.id,
              weekAchieved: w,
              detail: `2 target weeks in a row · Split 0${sp.id} (Wk ${w})`,
            });
          }

          if (currentTargetStreak >= 4 && !monthlyClaimed) {
            monthlyClaimed = true;
            unlocked.push({
              challengeId: "monthly_grinder",
              title: "Monthly Grinder",
              badgeLabel: "4-Wk Machine",
              cashInr: 150,
              splitPoints: 0,
              splitId: sp.id,
              weekAchieved: w,
              detail: `4 target weeks in a row · Split 0${sp.id} (Wk ${w})`,
            });
          }

          if (currentTargetStreak >= 6 && !sixWeekClaimed) {
            sixWeekClaimed = true;
            unlocked.push({
              challengeId: "six_week_stride",
              title: "Six-Week Stride",
              badgeLabel: "6-Wk Stride",
              cashInr: 200,
              splitPoints: 0,
              splitId: sp.id,
              weekAchieved: w,
              detail: `6 target weeks in a row · Split 0${sp.id} (Wk ${w})`,
            });
          }

          if (currentTargetStreak >= 8 && !ironEightClaimed) {
            ironEightClaimed = true;
            unlocked.push({
              challengeId: "iron_eight",
              title: "Iron Eight",
              badgeLabel: "Iron Eight",
              cashInr: 300,
              splitPoints: 0,
              splitId: sp.id,
              weekAchieved: w,
              detail: `8 target weeks in a row · Split 0${sp.id} (Wk ${w})`,
            });
          }
        } else {
          currentTargetStreak = 0;
        }
      }
      targetWeeksHit = splitHits;

      if (splitHits >= 12 && !centurionClaimed) {
        centurionClaimed = true;
        unlocked.push({
          challengeId: "centurion_split",
          title: "Centurion Split",
          badgeLabel: "Split Titan",
          cashInr: 400,
          splitPoints: 0,
          splitId: sp.id,
          weekAchieved: twelfthHitWeek,
          detail: `${splitHits} target weeks hit in Split 0${sp.id}${
            twelfthHitWeek ? ` (Wk ${twelfthHitWeek})` : ""
          }`,
        });
      }

      // Non-stacking Streak Rule: All badges unlock, but only the single highest cash streak tier pays per split
      const streakChallengeIds = new Set([
        "double_tap",
        "monthly_grinder",
        "six_week_stride",
        "iron_eight",
        "centurion_split",
      ]);
      let highestStreak: UnlockedChallenge | null = null;
      for (const u of unlocked) {
        if (streakChallengeIds.has(u.challengeId)) {
          if (!highestStreak || u.cashInr >= highestStreak.cashInr) {
            highestStreak = u;
          }
        }
      }
      if (highestStreak && highestStreak.cashInr > 0) {
        for (const u of unlocked) {
          if (
            streakChallengeIds.has(u.challengeId) &&
            u !== highestStreak &&
            u.cashInr > 0
          ) {
            u.cashInr = 0;
            u.detail = `${u.detail} · Upgraded to ${highestStreak.title}`;
          }
        }
      }

      // Monsoon Survival (Split 2 July weeks 27-30)
      if (sp.id === 2 && cappedWeek >= 27) {
        let julyHits = 0;
        let secondJulyWeek: number | null = null;
        for (let w = 27; w <= Math.min(30, cappedWeek); w++) {
          const km = Math.max(0, r.weeklyKms[w - 1] ?? 0);
          if (bar > 0 && km > 0 && round1(km) >= bar) {
            julyHits += 1;
            if (julyHits === 2 && secondJulyWeek === null) secondJulyWeek = w;
          }
        }
        if (julyHits >= 2) {
          unlocked.push({
            challengeId: "monsoon_survival",
            title: "Monsoon Survival",
            badgeLabel: "Monsoon Proof",
            cashInr: 150,
            splitPoints: 0,
            splitId: 2,
            weekAchieved: secondJulyWeek,
            detail: `${julyHits}/4 July weeks cleared${
              secondJulyWeek ? ` (Wk ${secondJulyWeek})` : ""
            }`,
          });
        }
      }
    }

    // Birthday Miles in the runner's birth-month split
    if (splitStarted && r.birthdayRunKm && r.birthdayRunKm > 0 && r.dobIso) {
      const month = Number(r.dobIso.split("-")[1] ?? "1");
      const birthSplitId: 1 | 2 | 3 = month <= 4 ? 1 : month <= 8 ? 2 : 3;
      if (birthSplitId === sp.id) {
        unlocked.push({
          challengeId: "birthday_miles",
          title: "Birthday Miles",
          badgeLabel: "Birthday Run",
          cashInr: 0,
          splitPoints: 0,
          splitId: sp.id,
          detail: `${round1(r.birthdayRunKm)} km birthday run logged`,
        });
      }
    }

    // Giant Killer Playoff Upset (cash ₹250 is awarded via Challengers #2 Playoff Win split prize)
    if (giantKillerId && giantKillerId === id) {
      unlocked.push({
        challengeId: "giant_killer",
        title: "Giant Killer",
        badgeLabel: "Giant Killer",
        cashInr: 0,
        splitPoints: 0,
        splitId: sp.id,
        weekAchieved: sp.playoffWeek,
        detail: `Won Split 0${sp.id} Playoff Shootout (Wk ${sp.playoffWeek} · +₹250)`,
      });
    }

    // Split-scoped fines: B2B zero-week pairs within this split + Relegation fine if relegated out of this split
    let splitFinesInr = 0;
    if (splitStarted && r.hasWeeklyLogs) {
      const splitSlice = r.weeklyKms.slice(sp.regularStartWeek - 1, splitEndWeek);
      const b2b = countZeroWeekFineIncidents(splitSlice, splitSlice.length);
      splitFinesInr += b2b.totalFineInr;
    }
    if (relegatedIds.has(id)) {
      splitFinesInr += RELEGATION_FINE;
    }

    const totalCashEarnedInr = unlocked.reduce((s, u) => s + u.cashInr, 0);
    const totalBonusPoints = round1(splitBonusPoints);

    const summary: RunnerChallengeSummary = {
      runnerId: id,
      name: r.name,
      tier: tierForSplit,
      currentTargetStreak,
      bestTargetStreak,
      targetWeeksHit,
      currentActiveStreak,
      bestActiveStreak,
      unlocked,
      totalCashEarnedInr,
      totalBonusPoints,
      bonusPointsBySplit: {
        1: sp.id === 1 ? totalBonusPoints : 0,
        2: sp.id === 2 ? totalBonusPoints : 0,
        3: sp.id === 3 ? totalBonusPoints : 0,
      },
      finesOwedInr: splitFinesInr,
      netWalletInr: totalCashEarnedInr - splitFinesInr,
    };

    byRunnerId[id] = summary;
    summaries.push(summary);
  }

  return {
    split: sp,
    byRunnerId,
    summaries,
    totalBountiesEarnedInr: summaries.reduce((s, r) => s + r.totalCashEarnedInr, 0),
    totalSplitFinesInr: summaries.reduce((s, r) => s + r.finesOwedInr, 0),
  };
}

export function evaluateClubChallenges(
  runners: readonly ChallengeRunnerInput[],
  currentWeek: number,
  splits?: readonly SplitEvaluation[]
): ClubChallengesEvaluation {
  const cappedWeek = Math.max(1, Math.min(52, Math.floor(currentWeek)));
  const activeSplitId = getActiveSplitId(cappedWeek);

  // Separate Season-Long Milestone Races (First to 500 / 1,000 / 1,500 km)
  const milestoneThresholds = [
    { id: "first_500", km: 500, cashInr: 250 },
    { id: "first_1000", km: 1000, cashInr: 350 },
    { id: "first_1500", km: 1500, cashInr: 500 },
  ] as const;

  const milestoneWinners: ClubChallengesEvaluation["milestoneWinners"] = {
    first_500: null,
    first_1000: null,
    first_1500: null,
  };

  for (const m of milestoneThresholds) {
    let bestCandidate: {
      runnerId: string;
      name: string;
      weekCrossed: number;
      kmAtCross: number;
      yearlyKm: number;
      pct: number;
    } | null = null;

    for (const r of runners) {
      if (r.yearlyKm < m.km) continue;
      let weekCrossed = cappedWeek;
      let kmAtCross = r.yearlyKm;
      if (r.hasWeeklyLogs) {
        let cum = 0;
        for (let w = 1; w <= cappedWeek; w++) {
          cum += Math.max(0, r.weeklyKms[w - 1] ?? 0);
          if (cum >= m.km) {
            weekCrossed = w;
            kmAtCross = round1(cum);
            break;
          }
        }
      }

      if (
        !bestCandidate ||
        weekCrossed < bestCandidate.weekCrossed ||
        (weekCrossed === bestCandidate.weekCrossed && kmAtCross > bestCandidate.kmAtCross) ||
        (weekCrossed === bestCandidate.weekCrossed &&
          kmAtCross === bestCandidate.kmAtCross &&
          r.yearlyKm > bestCandidate.yearlyKm) ||
        (weekCrossed === bestCandidate.weekCrossed &&
          kmAtCross === bestCandidate.kmAtCross &&
          r.yearlyKm === bestCandidate.yearlyKm &&
          r.completionPct > bestCandidate.pct)
      ) {
        bestCandidate = {
          runnerId: resolveCanonicalId(r.name),
          name: r.name,
          weekCrossed,
          kmAtCross,
          yearlyKm: r.yearlyKm,
          pct: r.completionPct,
        };
      }
    }

    if (bestCandidate) {
      milestoneWinners[m.id] = {
        runnerId: bestCandidate.runnerId,
        name: bestCandidate.name,
        km: bestCandidate.yearlyKm,
        weekCrossed: bestCandidate.weekCrossed,
        cashInr: m.cashInr,
      };
    }
  }

  // Evaluate each of the 3 splits independently (everything resets on Split boundaries)
  const bySplit = {} as Record<1 | 2 | 3, SplitChallengesEvaluation>;

  for (const sp of SPLITS_2027) {
    const spEval = splits?.find((s) => s.split.id === sp.id);
    const giantKillerId =
      spEval?.playoff?.status === "COMPLETED" && spEval.playoff.challengerPromoted
        ? resolveCanonicalId(spEval.playoff.challengerName)
        : null;
    const relegatedIds = new Set(
      (spEval?.relegatedNames ?? []).map((n) => resolveCanonicalId(n))
    );

    bySplit[sp.id] = evaluateSingleSplitChallenges(
      sp,
      runners,
      cappedWeek,
      giantKillerId,
      relegatedIds
    );
  }

  const activeEval = bySplit[activeSplitId];

  // Combine per-split bonus points into each runner's active summary map for convenience
  for (const r of activeEval.summaries) {
    r.bonusPointsBySplit = {
      1: bySplit[1].byRunnerId[r.runnerId]?.totalBonusPoints ?? 0,
      2: bySplit[2].byRunnerId[r.runnerId]?.totalBonusPoints ?? 0,
      3: bySplit[3].byRunnerId[r.runnerId]?.totalBonusPoints ?? 0,
    };
  }

  // Evaluate Ultra-Rare "Unbroken 52" (>0 km logged in every single week 1..52)
  const unbroken52Winners: Array<{ runnerId: string; name: string; yearlyKm: number }> = [];
  const unbrokenProgressByRunnerId: Record<
    string,
    { activeWeeksLogged: number; elapsedWeeks: number; isStillUnbroken: boolean }
  > = {};

  for (const r of runners) {
    const id = resolveCanonicalId(r.name);
    let activeWeeksLogged = 0;
    let allNonZero = r.hasWeeklyLogs && cappedWeek > 0;
    if (r.hasWeeklyLogs) {
      for (let w = 1; w <= cappedWeek; w++) {
        if (Math.max(0, r.weeklyKms[w - 1] ?? 0) > 0) {
          activeWeeksLogged += 1;
        } else {
          allNonZero = false;
        }
      }
    } else {
      allNonZero = false;
    }

    unbrokenProgressByRunnerId[id] = {
      activeWeeksLogged,
      elapsedWeeks: cappedWeek,
      isStillUnbroken: allNonZero,
    };

    if (cappedWeek >= 52 && allNonZero && activeWeeksLogged === 52) {
      unbroken52Winners.push({
        runnerId: id,
        name: r.name,
        yearlyKm: r.yearlyKm,
      });
    }
  }

  const totalSeasonMilestonesInr = Object.values(milestoneWinners).reduce(
    (s, w) => s + (w?.cashInr ?? 0),
    0
  );

  return {
    activeSplitId,
    bySplit,
    byRunnerId: activeEval.byRunnerId,
    summaries: activeEval.summaries,
    milestoneWinners,
    unbroken52Winners,
    unbrokenProgressByRunnerId,
    totalBountiesEarnedInr: activeEval.totalBountiesEarnedInr,
    totalSeasonMilestonesInr,
  };
}
