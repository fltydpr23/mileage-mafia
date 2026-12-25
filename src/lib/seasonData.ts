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
  type PlayoffManualOverride,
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

export type SpeedRecordEntry = {
  id: string;
  name: string;
  seconds: number;
  timeFormatted: string;
  paceFormatted: string;
  division: LeagueTier | null;
};

export type ClubSpeedRecords = {
  fastest5k: SpeedRecordEntry[];
  fastest10k: SpeedRecordEntry[];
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
  speedRecords?: ClubSpeedRecords;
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

function parsePbSeconds(raw: unknown, distKm: 5 | 10): number | null {
  const s = String(raw ?? "").trim().replace(/[^0-9:]/g, "");
  if (!s) return null;
  const parts = s.split(":").filter(Boolean).map(Number);
  if (parts.length < 2 || parts.length > 3 || parts.some((n) => !Number.isFinite(n))) {
    return null;
  }
  const sec =
    parts.length === 3
      ? parts[0] * 3600 + parts[1] * 60 + parts[2]
      : parts[0] * 60 + parts[1];
  if (distKm === 5 && (sec < 12 * 60 + 30 || sec > 60 * 60)) return null;
  if (distKm === 10 && (sec < 26 * 60 || sec > 2 * 3600)) return null;
  return sec;
}

function formatPbClock(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.round(sec % 60);
  return h > 0
    ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
    : `${m}:${String(s).padStart(2, "0")}`;
}

function formatImpliedPace(sec: number, distKm: 5 | 10): string {
  const perKm = Math.round(sec / distKm);
  const pMin = Math.floor(perKm / 60);
  const pSec = perKm % 60;
  return `${pMin}:${String(pSec).padStart(2, "0")}/km`;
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
  const [raw, weeklyRaw, onboardingRaw, stravaRaw, playoffsRaw] = await Promise.all([
    getSheet("Leaderboard!A2:ZZ200").catch(() => []),
    isStrava ? Promise.resolve([]) : getSheet("API_Weekly!A2:E4000").catch(() => []),
    getSheet("Onboarding_2027!A2:L500").catch(() => []),
    isStrava ? getSheet("API_Leaderboard!A2:H200").catch(() => []) : Promise.resolve([]),
    getSheet("Playoffs_2027!A2:H10", { optional: true }).catch(() => []),
  ]);

  // Parse optional manual 10-day playoff shootout totals from `Playoffs_2027!A2:H10`
  // Columns: A=Split (1|2|3), B=StartDate, C=EndDate, D=Premier #5, E=Challengers #2, F=Prem #5 KM, G=Chal #2 KM, H=Winner
  const playoffOverrides: Partial<Record<1 | 2 | 3, PlayoffManualOverride>> = {};
  for (const row of playoffsRaw ?? []) {
    const splitNum = Math.floor(toNum(row?.[0]));
    if (splitNum !== 1 && splitNum !== 2 && splitNum !== 3) continue;
    const defRaw = String(row?.[5] ?? "").trim();
    const chalRaw = String(row?.[6] ?? "").trim();
    const winnerRaw = String(row?.[7] ?? "").trim() || null;
    const override: PlayoffManualOverride = {};
    if (defRaw !== "") override.defenderKm = toNum(defRaw);
    if (chalRaw !== "") override.challengerKm = toNum(chalRaw);
    if (winnerRaw) override.winnerName = winnerRaw;
    if (
      override.defenderKm !== undefined ||
      override.challengerKm !== undefined ||
      override.winnerName
    ) {
      playoffOverrides[splitNum] = override;
    }
  }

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
  const baseSimulation = simulateSeason2027(
    seasonInputs,
    effectiveWeek,
    undefined,
    playoffOverrides
  );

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

  // Build all-club 5K & 10K speed records across both divisions + registered entrants
  const activeDivisionById = new Map<string, LeagueTier>();
  for (const row of simulation.activeSplit.league1) {
    activeDivisionById.set(resolveCanonicalId(row.name), "LEAGUE_1");
  }
  for (const row of simulation.activeSplit.subLeague) {
    activeDivisionById.set(resolveCanonicalId(row.name), "SUB_LEAGUE");
  }

  const displayNameById = new Map<string, string>();
  for (const r of enriched) {
    displayNameById.set(r.id, r.name);
  }

  const buildSpeedList = (
    colIdx: 8 | 9,
    distKm: 5 | 10,
    verifiedSeeds: Array<{ canonicalName: string; time: string }>
  ): SpeedRecordEntry[] => {
    const bestById = new Map<string, { id: string; name: string; sec: number }>();

    for (const row of onboardingRaw ?? []) {
      const rawName = String(row?.[1] ?? "").trim();
      const sec = parsePbSeconds(row?.[colIdx], distKm);
      if (!rawName || sec === null) continue;
      const id = resolveCanonicalId(rawName);
      const matched = enriched.find((r) => matchRunnerNames(r.name, rawName));
      const name = matched?.name ?? displayNameById.get(id) ?? rawName;
      const prev = bestById.get(id);
      if (!prev || sec < prev.sec) {
        bestById.set(id, { id, name, sec });
      }
    }

    for (const seed of verifiedSeeds) {
      const matched = enriched.find((r) => matchRunnerNames(r.name, seed.canonicalName));
      const sec = parsePbSeconds(seed.time, distKm);
      if (!matched || sec === null) continue;
      const prev = bestById.get(matched.id);
      if (!prev || sec < prev.sec) {
        bestById.set(matched.id, { id: matched.id, name: matched.name, sec });
      }
    }

    return [...bestById.values()]
      .sort((a, b) => a.sec - b.sec)
      .map((item) => ({
        id: item.id,
        name: item.name,
        seconds: item.sec,
        timeFormatted: formatPbClock(item.sec),
        paceFormatted: formatImpliedPace(item.sec, distKm),
        division: activeDivisionById.get(item.id) ?? null,
      }));
  };

  const speedRecords: ClubSpeedRecords = {
    fastest5k: buildSpeedList(8, 5, [{ canonicalName: "Bhat", time: "21:40" }]),
    fastest10k: buildSpeedList(9, 10, [{ canonicalName: "Adhi", time: "44:24" }]),
  };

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
      speedRecords,
    },
  };
}
