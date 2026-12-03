import { getSheet } from "@/lib/sheets";
import { POT_SHARE } from "@/lib/registration";
import {
  assignOpeningTiers,
  countZeroWeekFineIncidents,
  matchRunnerNames,
  resolveCanonicalId,
  simulateSeason2027,
  type LeagueTier,
  type RunnerSeasonInput,
  type SeasonSimulationResult,
} from "@/lib/league2027";
import {
  evaluateClubChallenges,
  type ClubChallengesEvaluation,
  type RunnerChallengeSummary,
} from "@/lib/challenges2027";

export type EnrichedRunner = {
  id: string;
  name: string;
  yearlyKm: number;
  completion: number;
  rank: number;
  weeklyTarget: number;
  annualTarget: number;
  bonus: number;
  zeroWeeks: number;
  mafiaFine: number;
  relegationFine: number;
  bountyEarnedInr: number;
  netWalletInr: number;
  bestWeek: number;
  avgWeek: number;
  activeWeeksCount: number;
  proj: number;
  form: number[];
  weeklyKms: number[];
  hasWeeklyLogs: boolean;
  seed2026: number | null;
  openingTier: LeagueTier;
  dobIso: string | null;
};

export type LeaderboardGlobalStats = {
  totalRunners: number;
  league1Count: number;
  subLeagueCount: number;
  currentWeek: number;
  totalKm: number;
  totalTargetKm: number;
  totalPot: number;
  oathPot: number;
  penaltyFund: number;
  zeroKmFinesTotal: number;
  relegationFinesTotal: number;
  bountiesEarnedTotal: number;
  isManual: boolean;
};

export type SeasonBundle = {
  runners: EnrichedRunner[];
  simulation: SeasonSimulationResult;
  challenges: ClubChallengesEvaluation;
  globalStats: LeaderboardGlobalStats;
};

function toNum(v: unknown): number {
  const n = parseFloat(String(v ?? "").replace(/[^0-9.-]/g, ""));
  return Number.isFinite(n) ? n : 0;
}

function toPercent(v: unknown): number {
  const s = String(v ?? "").trim();
  const n = parseFloat(s.replace("%", "").trim());
  return Number.isFinite(n) ? n : 0;
}

function getISTWeekNumber(): number {
  const now = new Date();
  const istOffsetMs = 5.5 * 60 * 60 * 1000;
  const ist = new Date(now.getTime() + istOffsetMs);
  const start = new Date(Date.UTC(ist.getUTCFullYear(), 0, 1));
  const diffDays = Math.floor((ist.getTime() - start.getTime()) / 86_400_000);
  return Math.max(1, Math.min(52, Math.ceil((diffDays + 1) / 7)));
}

export async function loadSeasonBundle(): Promise<SeasonBundle> {
  const [raw, weeklyRaw, onboardingRaw] = await Promise.all([
    getSheet("Leaderboard!A2:ZZ200").catch(() => []),
    getSheet("API_Weekly!A2:E4000").catch(() => []),
    getSheet("Onboarding_2027!A2:L500").catch(() => []),
  ]);

  const dobById = new Map<string, string>();
  for (const row of onboardingRaw ?? []) {
    const name = String(row?.[1] ?? "").trim();
    const dob = String(row?.[11] ?? "").trim();
    if (name && /^\d{4}-\d{2}-\d{2}$/.test(dob)) {
      dobById.set(resolveCanonicalId(name), dob);
    }
  }

  const allWeeklyLogs: { name: string; weekNum: number; km: number }[] = [];
  let globalMaxWeek = 0;

  for (const row of weeklyRaw ?? []) {
    const name = String(row?.[0] ?? "").trim();
    const weekNum = Math.floor(toNum(row?.[1]));
    const km = toNum(row?.[4]);

    if (name && weekNum >= 1 && weekNum <= 52 && km > 0) {
      allWeeklyLogs.push({ name, weekNum, km });
      if (weekNum > globalMaxWeek) {
        globalMaxWeek = weekNum;
      }
    }
  }

  const effectiveWeek =
    globalMaxWeek > 0 ? Math.min(52, globalMaxWeek) : getISTWeekNumber();

  const baseRows = (raw ?? [])
    .map((r) => {
      const nameStr = String(r?.[8] ?? r?.[0] ?? "").trim();
      if (!nameStr) return null;

      const id = resolveCanonicalId(nameStr);
      const bonus = toNum(r?.[13]);
      const isRaja = nameStr.toLowerCase() === "raja";
      const sheetFine = isRaja ? 0 : Math.abs(toNum(r?.[14]));
      const sheetZeroWeeks = toNum(r?.[15]);

      const runnerWeeklyLogs = allWeeklyLogs
        .filter((log) => matchRunnerNames(log.name, nameStr))
        .sort((a, b) => a.weekNum - b.weekNum);

      const rawWeeklyKms = new Array<number>(52).fill(0);
      for (const log of runnerWeeklyLogs) {
        if (log.weekNum >= 1 && log.weekNum <= 52) {
          rawWeeklyKms[log.weekNum - 1] = log.km;
        }
      }

      const completedSlice = rawWeeklyKms.slice(0, effectiveWeek);
      const activeKms = completedSlice.filter((k) => k > 0);
      const bestWeek = activeKms.length > 0 ? Math.max(...activeKms) : 0;
      const activeWeeksCount = activeKms.length;
      const totalKmComputed = completedSlice.reduce((a, b) => a + b, 0);

      const yearlyKm = toNum(r?.[10]) || totalKmComputed;
      const annualTarget = toNum(r?.[9]);
      const weeklyTarget =
        toNum(r?.[12]) ||
        (annualTarget > 0 ? Number((annualTarget / 52).toFixed(1)) : 0);
      const completion =
        toPercent(r?.[11]) ||
        (annualTarget > 0 ? Number(((yearlyKm / annualTarget) * 100).toFixed(1)) : 0);

      const avgWeek = activeWeeksCount > 0 ? yearlyKm / activeWeeksCount : 0;
      const proj = avgWeek * 52;

      const formWindow = Math.min(5, effectiveWeek);
      const form = rawWeeklyKms.slice(effectiveWeek - formWindow, effectiveWeek);

      const engineWeeklyKms = [...rawWeeklyKms];
      const hasWeeklyLogs = totalKmComputed > 0;
      if (!hasWeeklyLogs && yearlyKm > 0 && effectiveWeek > 0) {
        const perWeek = Number((yearlyKm / effectiveWeek).toFixed(2));
        for (let w = 0; w < effectiveWeek; w++) {
          engineWeeklyKms[w] = perWeek;
        }
      }

      const computedB2B = hasWeeklyLogs
        ? countZeroWeekFineIncidents(rawWeeklyKms, effectiveWeek)
        : { incidents: 0, totalFineInr: 0 };

      const zeroWeeks = sheetZeroWeeks > 0 ? sheetZeroWeeks : computedB2B.incidents * 2;
      const baseFine = sheetFine > 0 ? sheetFine : computedB2B.totalFineInr;

      return {
        id,
        name: nameStr,
        yearlyKm,
        completion,
        rank: toNum(r?.[7]),
        weeklyTarget,
        annualTarget,
        bonus,
        zeroWeeks,
        baseFine,
        bestWeek,
        avgWeek,
        activeWeeksCount,
        proj,
        form,
        weeklyKms: engineWeeklyKms,
        hasWeeklyLogs,
        dobIso: dobById.get(id) ?? null,
      };
    })
    .filter((r): r is NonNullable<typeof r> => r !== null);

  const seededRows = assignOpeningTiers(baseRows, { finalizeCallups: true });

  const seasonInputs: RunnerSeasonInput[] = seededRows.map((r) => ({
    name: r.name,
    annualTargetKm: r.annualTarget,
    weeklyKms: r.weeklyKms,
    openingTier: r.openingTier,
  }));

  // Pass 1: Evaluate base splits to determine each runner's tier per split & playoff upsets
  const baseSimulation = simulateSeason2027(seasonInputs, effectiveWeek);

  const tierByRunnerSplit = new Map<string, Record<1 | 2 | 3, LeagueTier>>();
  for (const r of seededRows) {
    tierByRunnerSplit.set(r.id, { 1: r.openingTier, 2: r.openingTier, 3: r.openingTier });
  }
  for (const sp of baseSimulation.splits) {
    for (const row of sp.league1) {
      const rec = tierByRunnerSplit.get(resolveCanonicalId(row.name));
      if (rec) rec[sp.split.id] = "LEAGUE_1";
    }
    for (const row of sp.subLeague) {
      const rec = tierByRunnerSplit.get(resolveCanonicalId(row.name));
      if (rec) rec[sp.split.id] = "SUB_LEAGUE";
    }
  }

  // Evaluate Challenges, Streaks, Badges, and Net Wallets
  const challenges = evaluateClubChallenges(
    seededRows.map((r) => {
      const relFine = baseSimulation.relegationFineByRunner[r.id] ?? 0;
      return {
        name: r.name,
        annualTargetKm: r.annualTarget,
        yearlyKm: r.yearlyKm,
        completionPct: r.completion,
        weeklyKms: r.weeklyKms,
        hasWeeklyLogs: r.hasWeeklyLogs,
        dobIso: r.dobIso,
        tierBySplit: tierByRunnerSplit.get(r.id),
        finesOwedInr: r.baseFine + relFine,
      };
    }),
    effectiveWeek,
    baseSimulation.splits
  );

  // Pass 2: Feed challenge/streak/birthday bonus Split Points back into the league table
  const bonusMap1 = new Map<string, number>();
  const bonusMap2 = new Map<string, number>();
  const bonusMap3 = new Map<string, number>();
  for (const s of challenges.summaries) {
    bonusMap1.set(s.runnerId, s.bonusPointsBySplit[1]);
    bonusMap2.set(s.runnerId, s.bonusPointsBySplit[2]);
    bonusMap3.set(s.runnerId, s.bonusPointsBySplit[3]);
  }

  const simulation = simulateSeason2027(seasonInputs, effectiveWeek, {
    1: bonusMap1,
    2: bonusMap2,
    3: bonusMap3,
  });

  const enriched: EnrichedRunner[] = seededRows
    .map((r) => {
      const relegationFine = simulation.relegationFineByRunner[r.id] ?? 0;
      const chSummary: RunnerChallengeSummary | undefined =
        challenges.byRunnerId[r.id];
      const totalFine = r.baseFine + relegationFine;
      const bountyEarnedInr = chSummary?.totalCashEarnedInr ?? 0;

      return {
        id: r.id,
        name: r.name,
        yearlyKm: r.yearlyKm,
        completion: r.completion,
        rank: r.rank,
        weeklyTarget: r.weeklyTarget,
        annualTarget: r.annualTarget,
        bonus: r.bonus,
        zeroWeeks: r.zeroWeeks,
        mafiaFine: totalFine,
        relegationFine,
        bountyEarnedInr,
        netWalletInr: bountyEarnedInr - totalFine,
        bestWeek: r.bestWeek,
        avgWeek: r.avgWeek,
        activeWeeksCount: r.activeWeeksCount,
        proj: r.proj,
        form: r.form,
        weeklyKms: r.weeklyKms,
        hasWeeklyLogs: r.hasWeeklyLogs,
        seed2026: r.seed2026,
        openingTier: r.openingTier,
        dobIso: r.dobIso,
      };
    })
    .sort((a, b) => b.completion - a.completion);

  enriched.forEach((r, idx) => {
    r.rank = idx + 1;
  });

  const totalRunners = enriched.length;
  const league1Count = simulation.activeSplit.league1.length;
  const subLeagueCount = simulation.activeSplit.subLeague.length;

  const oathPot = totalRunners * POT_SHARE;
  const briberyPenalties = 1000;
  const zeroKmFinesTotal = seededRows.reduce((s, r) => s + r.baseFine, 0);
  const relegationFinesTotal = Object.values(simulation.relegationFineByRunner).reduce(
    (s, n) => s + n,
    0
  );
  const bountiesEarnedTotal =
    challenges.bySplit[1].totalBountiesEarnedInr +
    challenges.bySplit[2].totalBountiesEarnedInr +
    challenges.bySplit[3].totalBountiesEarnedInr +
    challenges.totalSeasonMilestonesInr;
  const penaltyFund = Math.max(
    0,
    briberyPenalties + zeroKmFinesTotal + relegationFinesTotal - bountiesEarnedTotal
  );
  const totalPot = oathPot + penaltyFund;

  const totalKm = enriched.reduce((s, r) => s + r.yearlyKm, 0);
  const totalTargetKm = enriched.reduce((s, r) => s + r.annualTarget, 0);

  return {
    runners: enriched,
    simulation,
    challenges,
    globalStats: {
      totalRunners,
      league1Count,
      subLeagueCount,
      currentWeek: effectiveWeek,
      totalKm,
      totalTargetKm,
      totalPot,
      oathPot,
      penaltyFund,
      zeroKmFinesTotal: zeroKmFinesTotal + relegationFinesTotal,
      relegationFinesTotal,
      bountiesEarnedTotal,
      isManual: true,
    },
  };
}
