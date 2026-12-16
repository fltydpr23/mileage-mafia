import { getSheet } from "@/lib/sheets";
import { POT_SHARE } from "@/lib/registration";
import type { DataSource } from "@/lib/dataSource";
import {
  allocateDynamicYearEndPodium,
  assignOpeningTiers,
  countZeroWeekFineIncidents,
  matchRunnerNames,
  resolveCanonicalId,
  settleSeasonReserve70_30,
  simulateSeason2027,
  type LeagueTier,
  type RunnerSeasonInput,
  type SeasonReserveSummary,
  type SeasonSimulationResult,
} from "@/lib/league2027";
import {
  evaluateClubChallenges,
  type ClubChallengesEvaluation,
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
  dataSource: DataSource;
};

export type SeasonBundle = {
  runners: EnrichedRunner[];
  simulation: SeasonSimulationResult;
  challenges: ClubChallengesEvaluation;
  reserve: SeasonReserveSummary;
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

function getWeekOfYearFromIsoDate(isoDate: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return null;
  const [y, m, d] = isoDate.split("-").map(Number);
  const start = Date.UTC(y, 0, 1);
  const current = Date.UTC(y, m - 1, d);
  const diffDays = Math.floor((current - start) / 86_400_000);
  if (diffDays < 0) return null;
  return Math.max(1, Math.min(52, Math.ceil((diffDays + 1) / 7)));
}

export async function loadSeasonBundle(
  source: DataSource = "sheets"
): Promise<SeasonBundle> {
  const isStrava = source === "strava";
  const [raw, weeklyRaw, onboardingRaw, stravaRaw] = await Promise.all([
    getSheet("Leaderboard!A2:ZZ200").catch(() => []),
    isStrava ? Promise.resolve([]) : getSheet("API_Weekly!A2:E4000").catch(() => []),
    getSheet("Onboarding_2027!A2:L500").catch(() => []),
    isStrava ? getSheet("API_Leaderboard!A2:H200").catch(() => []) : Promise.resolve([]),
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

  // Map Strava API_Leaderboard rows by canonical ID when in Strava mode
  const stravaById = new Map<
    string,
    { yearlyKm: number; weeklyKms: number[]; hasWeeklyLogs: boolean }
  >();

  if (isStrava) {
    for (const sr of stravaRaw ?? []) {
      const sName = String(sr?.[0] ?? "").trim();
      if (!sName) continue;
      const sId = resolveCanonicalId(sName);
      const sYearlyKm = toNum(sr?.[1]);
      const weeklyKms = new Array<number>(52).fill(0);
      let hasRuns = false;

      if (sr?.[6]) {
        try {
          const runs = JSON.parse(String(sr[6]));
          if (Array.isArray(runs)) {
            for (const run of runs) {
              const wk = getWeekOfYearFromIsoDate(String(run?.date ?? ""));
              const dist = toNum(run?.distance);
              if (wk && dist > 0) {
                weeklyKms[wk - 1] = Number((weeklyKms[wk - 1] + dist).toFixed(2));
                hasRuns = true;
                if (wk > globalMaxWeek) globalMaxWeek = wk;
              }
            }
          }
        } catch {
          // ignore malformed runsJSON
        }
      }

      stravaById.set(sId, {
        yearlyKm: sYearlyKm,
        weeklyKms,
        hasWeeklyLogs: hasRuns,
      });
    }
  } else {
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

      const stravaEntry = isStrava ? stravaById.get(id) : undefined;
      const rawWeeklyKms = new Array<number>(52).fill(0);

      if (isStrava && stravaEntry) {
        for (let i = 0; i < 52; i++) {
          rawWeeklyKms[i] = stravaEntry.weeklyKms[i];
        }
      } else if (!isStrava) {
        const runnerWeeklyLogs = allWeeklyLogs
          .filter((log) => matchRunnerNames(log.name, nameStr))
          .sort((a, b) => a.weekNum - b.weekNum);

        for (const log of runnerWeeklyLogs) {
          if (log.weekNum >= 1 && log.weekNum <= 52) {
            rawWeeklyKms[log.weekNum - 1] = log.km;
          }
        }
      }

      const completedSlice = rawWeeklyKms.slice(0, effectiveWeek);
      const activeKms = completedSlice.filter((k) => k > 0);
      const bestWeek = activeKms.length > 0 ? Math.max(...activeKms) : 0;
      const activeWeeksCount = activeKms.length;
      const totalKmComputed = completedSlice.reduce((a, b) => a + b, 0);

      const yearlyKm = isStrava
        ? (stravaEntry?.yearlyKm ?? totalKmComputed)
        : (toNum(r?.[10]) || totalKmComputed);
      const annualTarget = toNum(r?.[9]);
      const weeklyTarget =
        toNum(r?.[12]) ||
        (annualTarget > 0 ? Number((annualTarget / 52).toFixed(1)) : 0);
      const completion = isStrava
        ? (annualTarget > 0 ? Number(((yearlyKm / annualTarget) * 100).toFixed(1)) : 0)
        : (toPercent(r?.[11]) ||
          (annualTarget > 0 ? Number(((yearlyKm / annualTarget) * 100).toFixed(1)) : 0));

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

  // Split Points come strictly from floored weekly km + weekly target (+10) bonuses
  const simulation = baseSimulation;

  // Compute 70 / 30 Split Reserve across Splits 1, 2, 3
  const splitFinesInr: Record<1 | 2 | 3, number> = {
    1: challenges.bySplit[1].totalSplitFinesInr,
    2: challenges.bySplit[2].totalSplitFinesInr,
    3: challenges.bySplit[3].totalSplitFinesInr,
  };

  // Account for any legacy sheet fines not captured in weekly logs (attribute to active split)
  const zeroKmFinesTotal = seededRows.reduce((s, r) => s + r.baseFine, 0);
  const relegationFinesTotal = Object.values(simulation.relegationFineByRunner).reduce(
    (s, n) => s + n,
    0
  );
  const totalActualFines = zeroKmFinesTotal + relegationFinesTotal;
  const computedSplitFinesSum = splitFinesInr[1] + splitFinesInr[2] + splitFinesInr[3];
  if (totalActualFines > computedSplitFinesSum) {
    splitFinesInr[challenges.activeSplitId] += totalActualFines - computedSplitFinesSum;
  }

  const splitPodiumRawBySplit: Record<1 | 2 | 3, number> = { 1: 0, 2: 0, 3: 0 };
  for (const spEval of simulation.splits) {
    const id = spEval.split.id;
    const premSum = spEval.splitPodiumWinners.reduce((s, w) => s + w.bonusInr, 0);
    const chalSum = spEval.challengersSplitWinners.reduce((s, w) => s + w.bonusInr, 0);
    splitPodiumRawBySplit[id] = premSum + chalSum;
  }

  const splitStickerPayoutsInr: Record<1 | 2 | 3, number> = {
    1: splitPodiumRawBySplit[1] + challenges.bySplit[1].totalBountiesEarnedInr,
    2: splitPodiumRawBySplit[2] + challenges.bySplit[2].totalBountiesEarnedInr,
    3: splitPodiumRawBySplit[3] + challenges.bySplit[3].totalBountiesEarnedInr,
  };

  const reserve = settleSeasonReserve70_30({
    currentWeek: effectiveWeek,
    splitFinesInr,
    splitStickerPayoutsInr,
    seasonMilestonesStickerInr: challenges.totalSeasonMilestonesInr,
  });

  const enriched: EnrichedRunner[] = seededRows
    .map((r) => {
      const relegationFine = simulation.relegationFineByRunner[r.id] ?? 0;
      const totalFine = r.baseFine + relegationFine;

      // Sum settled/live bounties + split podiums across all 3 splits + milestones
      let runnerBounties = 0;
      for (const sId of [1, 2, 3] as const) {
        const scale = reserve.bySplit[sId].payoutScale;
        const chCash = challenges.bySplit[sId].byRunnerId[r.id]?.totalCashEarnedInr ?? 0;
        const spEval = simulation.splits[sId - 1];
        const premWin = spEval.splitPodiumWinners.find(
          (w) => resolveCanonicalId(w.name) === r.id
        );
        const chalWin = spEval.challengersSplitWinners.find(
          (w) => resolveCanonicalId(w.name) === r.id
        );
        const spCash = (premWin?.bonusInr ?? 0) + (chalWin?.bonusInr ?? 0);
        runnerBounties += Math.round((chCash + spCash) * scale);
      }
      for (const w of Object.values(challenges.milestoneWinners)) {
        if (w && resolveCanonicalId(w.name) === r.id) {
          const mScale =
            challenges.totalSeasonMilestonesInr > 0
              ? reserve.settledMilestonesInr / challenges.totalSeasonMilestonesInr
              : 1;
          runnerBounties += Math.round(w.cashInr * mScale);
        }
      }

      const bountyEarnedInr = runnerBounties;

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
  const bountiesEarnedTotal =
    reserve.totalEffectiveSplitPayoutsInr + reserve.settledMilestonesInr;
  const penaltyFund = reserve.netYearEndVaultInr;
  simulation.podiumWinners = allocateDynamicYearEndPodium(
    simulation.podiumWinners,
    penaltyFund
  );
  const totalPot = oathPot + penaltyFund;

  const totalKm = enriched.reduce((s, r) => s + r.yearlyKm, 0);
  const totalTargetKm = enriched.reduce((s, r) => s + r.annualTarget, 0);

  return {
    runners: enriched,
    simulation,
    challenges,
    reserve,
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
      isManual: !isStrava,
      dataSource: source,
    },
  };
}
