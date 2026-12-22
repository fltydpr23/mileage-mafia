import {
  CHALLENGES_2027,
  type ClubChallengesEvaluation,
  type UnlockedChallenge,
} from "./challenges2027.ts";
import {
  matchRunnerNames,
  resolveCanonicalId,
  SPLITS_2027,
  type LeagueTier,
  type MovementBadge,
  type RunnerSplitRow,
  type SeasonReserveSummary,
  type SeasonSimulationResult,
  type SplitEvaluation,
  type TableZone,
} from "./league2027.ts";
import { ZERO_WEEK_FINE } from "./registration.ts";

export const PREMIER_ACCENT_HEX = "#d4af37";
export const CHALLENGER_ACCENT_HEX = "#2dd4bf";

export type HabitWeekStatus = "hit" | "partial" | "zero" | "upcoming";

export type HabitWeekCell = {
  week: number;
  splitId: 1 | 2 | 3;
  isPlayoffWeek: boolean;
  km: number;
  flooredPts: number;
  bonusPts: number;
  status: HabitWeekStatus;
  isLowestUnderTarget: boolean;
};

export type DivisionStandingRow = {
  position: number;
  name: string;
  isMe: boolean;
  flooredKm: number;
  bonusWeeksHit: number;
  splitPoints: number;
  annualCompletionPct: number;
  yearlyKm: number;
  zone: TableZone;
};

export type FullClubYearlyRow = {
  rank: number;
  name: string;
  isMe: boolean;
  division: LeagueTier;
  divisionLabel: "Premier League" | "Challengers League";
  yearlyKm: number;
  annualTarget: number;
  completion: number;
};

export type SplitScorecardRow = {
  id: 1 | 2 | 3;
  label: string;
  months: string;
  deadlineLabel: string;
  status: "COMPLETED" | "LIVE" | "UPCOMING";
  division: LeagueTier;
  divisionLabel: "Premier League" | "Challengers League";
  position: number | null;
  divisionSize: number;
  flooredKm: number;
  bonusWeeksHit: number;
  weeklyBonusPoints: number;
  challengeBonusPoints: number;
  splitPoints: number;
  bountiesInr: number;
  finesInr: number;
  netInr: number;
  outcomeLabel: string;
  outcomeTone: "gold" | "teal" | "emerald" | "amber" | "rose" | "neutral";
};

export type WeekQualityBreakdown = {
  elapsedWeeks: number;
  hitCount: number; // >= 100% threshold
  solidCount: number; // 50% - 99% threshold
  lightCount: number; // > 0 and < 50% threshold
  zeroCount: number; // 0 km
  hitPct: number;
  solidPct: number;
  lightPct: number;
  zeroPct: number;
  medianActiveKm: number;
};

export type MonthlyVolumeItem = {
  month: string;
  km: number;
  isFuture: boolean;
};

export type NextMilestoneProgress = {
  id: string;
  title: string;
  rewardLabel: string;
  current: number;
  target: number;
  unit: string;
  pct: number;
};

export type OnboardingRunnerMeta = {
  isVet?: boolean;
  seed2026?: number | null;
  km2026?: number | null;
  pb5k?: string | null;
  pb10k?: string | null;
  dobIso?: string | null;
};

export type OverallYearlyPeer = {
  name: string;
  yearlyKm: number;
  annualTarget: number;
  completion: number;
  rank: number | null;
};

export type RunnerProfile2027Data = {
  identity: {
    division: LeagueTier;
    divisionLabel: "Premier League" | "Challengers League";
    accentHex: string;
    position: number | null;
    divisionSize: number;
    spotLabel: string;
    movementBadge: MovementBadge;
    isVet: boolean;
    seed2026: number | null;
    isBirthdayWeek: boolean;
    overallRank: number | null;
    totalRunners: number;
  };
  topStrip: {
    split: {
      id: 1 | 2 | 3;
      months: string;
      deadlineLabel: string;
      splitPoints: number;
      flooredKm: number;
      bonusWeeksHit: number;
      weeklyBonusPoints: number;
    };
    thisWeek: {
      weekNum: number;
      loggedKm: number;
      thresholdKm: number;
      remainingKm: number;
      earned: boolean;
      zeroWeekRisk: boolean;
      zeroWeekFineInr: number;
    };
  };
  chase: {
    splitChase: {
      ahead: { name: string; position: number; gapPts: number } | null;
      behind: { name: string; position: number; cushionPts: number } | null;
      spotLabel: string;
    };
    yearlyChase: {
      ahead: { name: string; rank: number; gapKm: number; gapPct: number } | null;
      behind: { name: string; rank: number; cushionPct: number } | null;
    };
    compareHref: string;
    divisionTable: DivisionStandingRow[];
    premierTable: DivisionStandingRow[];
    challengersTable: DivisionStandingRow[];
    tablesBySplit: Record<
      1 | 2 | 3,
      {
        months: string;
        premierTable: DivisionStandingRow[];
        challengersTable: DivisionStandingRow[];
      }
    >;
    fullClubYearlyTable: FullClubYearlyRow[];
  };
  training: {
    habitWeeks: HabitWeekCell[];
    lowestUnderTarget: { week: number; km: number } | null;
    weekQuality: WeekQualityBreakdown;
    monthlyTotals: MonthlyVolumeItem[];
    benchmarks: {
      pb5k: string | null;
      pb5kPace: string | null;
      pb10k: string | null;
      pb10kPace: string | null;
      km2026: number | null;
    };
  };
  splitsAndMoney: {
    splits: SplitScorecardRow[];
    money: {
      bonusesEarnedInr: number;
      zeroWeekFinesInr: number;
      zeroWeekPairsCount: number;
      relegationFinesInr: number;
      totalFinesInr: number;
      netBalanceInr: number;
      nextDeadlineLabel: string;
      onTrackForBasePot: boolean;
      podiumEligibleDivision: boolean;
    };
    unlockedBonuses: UnlockedChallenge[];
    nextMilestones: NextMilestoneProgress[];
  };
};

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

function cleanPb(v: string | null | undefined): string | null {
  if (!v) return null;
  const trimmed = v.trim();
  if (!trimmed || trimmed === "-" || trimmed === "—") return null;
  return trimmed;
}

/**
 * Parses "MM:SS" or "H:MM:SS" PB time and returns implied min/km pace string (e.g. "4:54/km").
 */
export function parsePbImpliedPace(pb: string | null | undefined, distKm: number): string | null {
  const cleaned = cleanPb(pb);
  if (!cleaned || distKm <= 0) return null;
  const parts = cleaned.split(":").map((p) => Number(p.trim()));
  if (parts.some((n) => !Number.isFinite(n) || n < 0)) return null;

  let totalSeconds = 0;
  if (parts.length === 2) {
    totalSeconds = parts[0] * 60 + parts[1];
  } else if (parts.length === 3) {
    totalSeconds = parts[0] * 3600 + parts[1] * 60 + parts[2];
  } else {
    return null;
  }

  if (totalSeconds <= 0) return null;
  const secPerKm = Math.round(totalSeconds / distKm);
  const m = Math.floor(secPerKm / 60);
  const s = secPerKm % 60;
  return `${m}:${String(s).padStart(2, "0")}/km`;
}

export function describeTableSpot(zone: TableZone | null, position: number | null): string {
  switch (zone) {
    case "PODIUM_CONTENDER":
      return position ? `Top 3 (#${position})` : "Top 3";
    case "SAFE":
      return "Safe (#4)";
    case "PLAYOFF_DEFENDER":
      return "Playoff spot (#5)";
    case "AUTO_RELEGATE":
      return "Relegation spot (#6)";
    case "AUTO_PROMOTE":
      return "#1 Auto-promotion";
    case "PLAYOFF_CHALLENGER":
      return "#2 Playoff spot";
    case "PACK":
      return position ? `#${position} Challengers League` : "Challengers League";
    default:
      return "Starting grid";
  }
}

export function isWithinBirthdayWindow(dobIso: string | null | undefined, nowMs: number): boolean {
  if (!dobIso || !/^\d{4}-\d{2}-\d{2}$/.test(dobIso)) return false;
  const [, mmStr, ddStr] = dobIso.split("-");
  const mm = Number(mmStr);
  const dd = Number(ddStr);
  if (!mm || !dd || mm < 1 || mm > 12 || dd < 1 || dd > 31) return false;

  const istMs = nowMs + 5.5 * 3600 * 1000;
  const istNow = new Date(istMs);
  const year = istNow.getUTCFullYear();
  const todayUtc = Date.UTC(year, istNow.getUTCMonth(), istNow.getUTCDate());

  for (const y of [year - 1, year, year + 1]) {
    const candidate = new Date(Date.UTC(y, mm - 1, dd));
    if (candidate.getUTCMonth() !== mm - 1) {
      candidate.setUTCDate(0);
    }
    const diffDays = Math.abs((todayUtc - candidate.getTime()) / 86_400_000);
    if (diffDays <= 3) return true;
  }
  return false;
}

function median(nums: number[]): number {
  if (nums.length === 0) return 0;
  const sorted = [...nums].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : round1((sorted[mid - 1] + sorted[mid]) / 2);
}

const MONTH_NAMES = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
] as const;

/**
 * Distributes 52 weekly km totals into 12 calendar months of the season year
 * by prorating each 7-day week across the calendar days of 2027.
 */
export function computeMonthlyTotalsFromWeeks(
  weeklyKms: readonly number[],
  currentWeek: number,
  seasonYear = 2027
): MonthlyVolumeItem[] {
  const monthSums = new Array<number>(12).fill(0);
  const cappedWeek = Math.max(0, Math.min(52, Math.floor(currentWeek)));

  for (let w = 1; w <= cappedWeek; w++) {
    const km = Math.max(0, weeklyKms[w - 1] ?? 0);
    if (km <= 0) continue;
    const dailyShare = km / 7;
    for (let d = 0; d < 7; d++) {
      const dayOfYearOffset = (w - 1) * 7 + d;
      const dt = new Date(Date.UTC(seasonYear, 0, 1 + dayOfYearOffset));
      if (dt.getUTCFullYear() === seasonYear) {
        monthSums[dt.getUTCMonth()] += dailyShare;
      } else if (dt.getUTCFullYear() > seasonYear) {
        monthSums[11] += dailyShare;
      }
    }
  }

  // Determine current month from currentWeek
  const currentDayOffset = Math.max(0, (Math.max(1, cappedWeek) - 1) * 7);
  const curMonth = new Date(Date.UTC(seasonYear, 0, 1 + currentDayOffset)).getUTCMonth();

  return MONTH_NAMES.map((month, idx) => ({
    month,
    km: round1(monthSums[idx]),
    isFuture: idx > curMonth && monthSums[idx] <= 0,
  }));
}

function findRowInSplit(
  splitEval: SplitEvaluation,
  runnerId: string
): {
  row: RunnerSplitRow | null;
  table: RunnerSplitRow[];
  division: LeagueTier;
} {
  const l1 = splitEval.league1.find((r) => resolveCanonicalId(r.name) === runnerId);
  if (l1) return { row: l1, table: splitEval.league1, division: "LEAGUE_1" };
  const sub = splitEval.subLeague.find((r) => resolveCanonicalId(r.name) === runnerId);
  if (sub) return { row: sub, table: splitEval.subLeague, division: "SUB_LEAGUE" };
  return { row: null, table: splitEval.subLeague, division: "SUB_LEAGUE" };
}

export function buildRunnerProfile2027(params: {
  runnerName: string;
  annualTargetKm: number;
  yearlyKm: number;
  completionPct: number;
  weeklyKms: readonly number[];
  currentWeek: number;
  zeroWeekFinesInr: number;
  projectedFinishKm: number;
  overallPeers: readonly OverallYearlyPeer[];
  simulation: SeasonSimulationResult | null;
  challenges: ClubChallengesEvaluation | null;
  reserve?: SeasonReserveSummary | null;
  onboardingMeta?: OnboardingRunnerMeta | null;
  nowMs?: number;
}): RunnerProfile2027Data {
  const {
    runnerName,
    annualTargetKm,
    yearlyKm,
    completionPct,
    weeklyKms,
    currentWeek,
    zeroWeekFinesInr,
    projectedFinishKm,
    overallPeers,
    simulation,
    challenges,
    reserve = null,
    onboardingMeta,
    nowMs = Date.now(),
  } = params;

  const runnerId = resolveCanonicalId(runnerName);
  const cappedWeek = Math.max(1, Math.min(52, Math.floor(currentWeek || 1)));

  const activeSplitEval = simulation?.activeSplit ?? null;
  const activeSplitDef =
    activeSplitEval?.split ??
    SPLITS_2027.find((s) => cappedWeek <= s.playoffWeek) ??
    SPLITS_2027[2];

  const activeFound = activeSplitEval
    ? findRowInSplit(activeSplitEval, runnerId)
    : { row: null, table: [], division: "SUB_LEAGUE" as LeagueTier };

  const division: LeagueTier = activeFound.row?.tier ?? activeFound.division;
  const divisionLabel = division === "LEAGUE_1" ? "Premier League" : "Challengers League";
  const accentHex = division === "LEAGUE_1" ? PREMIER_ACCENT_HEX : CHALLENGER_ACCENT_HEX;

  const personalWeekly = annualTargetKm > 0 ? round1(annualTargetKm / 52) : 0;
  const thresholdKm = activeFound.row?.bonusThresholdKm ?? personalWeekly;

  const loggedThisWeek =
    activeFound.row?.currentWeekKm ?? round1(Math.max(0, weeklyKms[cappedWeek - 1] ?? 0));
  const earnedThisWeek =
    activeFound.row?.currentWeekBonusEarned ?? (thresholdKm > 0 && loggedThisWeek >= thresholdKm);
  const remainingThisWeek =
    activeFound.row?.currentWeekKmRemainingForBonus ??
    (thresholdKm > 0 ? round1(Math.max(0, thresholdKm - loggedThisWeek)) : 0);

  const prevWeekInSplit = cappedWeek > activeSplitDef.regularStartWeek ? cappedWeek - 1 : null;
  const prevWeekKm = prevWeekInSplit ? Math.max(0, weeklyKms[prevWeekInSplit - 1] ?? 0) : 1;
  const zeroWeekRisk = prevWeekInSplit !== null && prevWeekKm <= 0 && loggedThisWeek <= 0;

  const spotLabel = describeTableSpot(
    activeFound.row?.zone ?? null,
    activeFound.row?.position ?? null
  );

  // Division tables & Split Chase
  const mapSplitRows = (rows: RunnerSplitRow[]): DivisionStandingRow[] =>
    rows.map((r) => ({
      position: r.position,
      name: r.name,
      isMe: resolveCanonicalId(r.name) === runnerId,
      flooredKm: r.regularSplitKm,
      bonusWeeksHit: r.bonusWeeksHit,
      splitPoints: r.splitPoints,
      annualCompletionPct: r.annualCompletionPct,
      yearlyKm: r.yearlyKmToDate,
      zone: r.zone,
    }));

  const premierTable: DivisionStandingRow[] = activeSplitEval
    ? mapSplitRows(activeSplitEval.league1)
    : [];
  const challengersTable: DivisionStandingRow[] = activeSplitEval
    ? mapSplitRows(activeSplitEval.subLeague)
    : [];
  const tablesBySplit = {
    1: {
      months: SPLITS_2027[0].months,
      premierTable: simulation?.splits[0] ? mapSplitRows(simulation.splits[0].league1) : [],
      challengersTable: simulation?.splits[0] ? mapSplitRows(simulation.splits[0].subLeague) : [],
    },
    2: {
      months: SPLITS_2027[1].months,
      premierTable: simulation?.splits[1] ? mapSplitRows(simulation.splits[1].league1) : [],
      challengersTable: simulation?.splits[1] ? mapSplitRows(simulation.splits[1].subLeague) : [],
    },
    3: {
      months: SPLITS_2027[2].months,
      premierTable: simulation?.splits[2] ? mapSplitRows(simulation.splits[2].league1) : [],
      challengersTable: simulation?.splits[2] ? mapSplitRows(simulation.splits[2].subLeague) : [],
    },
  };
  const divTable: DivisionStandingRow[] =
    division === "LEAGUE_1" ? premierTable : challengersTable;

  const myDivIdx = divTable.findIndex((r) => r.isMe);
  const mySp = activeFound.row?.splitPoints ?? 0;
  const divAhead = myDivIdx > 0 ? divTable[myDivIdx - 1] : null;
  const divBehind =
    myDivIdx >= 0 && myDivIdx < divTable.length - 1 ? divTable[myDivIdx + 1] : null;

  // Overall yearly target race
  const sortedPeers = [...overallPeers].sort((a, b) => {
    if (b.completion !== a.completion) return b.completion - a.completion;
    return b.yearlyKm - a.yearlyKm;
  });
  const myOverallIdx = sortedPeers.findIndex(
    (p) => resolveCanonicalId(p.name) === runnerId || matchRunnerNames(p.name, runnerName)
  );
  const overallRank = myOverallIdx >= 0 ? myOverallIdx + 1 : null;
  const peerAhead = myOverallIdx > 0 ? sortedPeers[myOverallIdx - 1] : null;
  const peerBehind =
    myOverallIdx >= 0 && myOverallIdx < sortedPeers.length - 1
      ? sortedPeers[myOverallIdx + 1]
      : null;

  const yearlyGapPct = peerAhead ? Math.max(0.1, round1(peerAhead.completion - completionPct + 0.1)) : 0;
  const yearlyGapKm =
    peerAhead && annualTargetKm > 0 ? round1((yearlyGapPct / 100) * annualTargetKm) : 0;

  const divByRunnerId = new Map<string, LeagueTier>();
  for (const r of premierTable) divByRunnerId.set(resolveCanonicalId(r.name), "LEAGUE_1");
  for (const r of challengersTable) divByRunnerId.set(resolveCanonicalId(r.name), "SUB_LEAGUE");

  const fullClubYearlyTable: FullClubYearlyRow[] = sortedPeers.map((p, idx) => {
    const pId = resolveCanonicalId(p.name);
    const pDiv = divByRunnerId.get(pId) ?? "SUB_LEAGUE";
    return {
      rank: idx + 1,
      name: p.name,
      isMe: pId === runnerId || matchRunnerNames(p.name, runnerName),
      division: pDiv,
      divisionLabel: pDiv === "LEAGUE_1" ? "Premier League" : "Challengers League",
      yearlyKm: round1(p.yearlyKm),
      annualTarget: p.annualTarget,
      completion: round1(p.completion),
    };
  });

  const rivalForCompare = divAhead?.name ?? peerAhead?.name ?? divBehind?.name ?? null;
  const compareHref = rivalForCompare
    ? `/compare?r=${encodeURIComponent(runnerName)}&r=${encodeURIComponent(rivalForCompare)}`
    : `/compare?r=${encodeURIComponent(runnerName)}`;

  // 52-Week Habit Bar & Week Quality Breakdown
  // Determine threshold per split (in case runner promoted/relegated across splits)
  const tierBySplit: Record<1 | 2 | 3, LeagueTier> = {
    1: division,
    2: division,
    3: division,
  };
  if (simulation) {
    for (const sId of [1, 2, 3] as const) {
      const f = findRowInSplit(simulation.splits[sId - 1], runnerId);
      if (f.row) tierBySplit[sId] = f.row.tier;
    }
  }

  const habitWeeks: HabitWeekCell[] = [];
  let hitCount = 0;
  let solidCount = 0;
  let lightCount = 0;
  let zeroCount = 0;
  const activeWeekKms: number[] = [];

  for (let w = 1; w <= 52; w++) {
    const spDef = SPLITS_2027.find((s) => w >= s.regularStartWeek && w <= s.playoffWeek) ?? SPLITS_2027[2];
    const wkThresh = personalWeekly;
    const isPlayoffWeek = w === spDef.playoffWeek;
    const km = round1(Math.max(0, weeklyKms[w - 1] ?? 0));
    const flooredPts = isPlayoffWeek ? 0 : Math.floor(km + 1e-9);

    if (w > cappedWeek) {
      habitWeeks.push({
        week: w,
        splitId: spDef.id,
        isPlayoffWeek,
        km: 0,
        flooredPts: 0,
        bonusPts: 0,
        status: "upcoming",
        isLowestUnderTarget: false,
      });
      continue;
    }

    const hit = km > 0 && wkThresh > 0 && km >= wkThresh;
    const bonusPts = !isPlayoffWeek && hit ? 10 : 0;
    const status: HabitWeekStatus = km <= 0 ? "zero" : hit ? "hit" : "partial";

    habitWeeks.push({
      week: w,
      splitId: spDef.id,
      isPlayoffWeek,
      km,
      flooredPts,
      bonusPts,
      status,
      isLowestUnderTarget: false,
    });

    if (km <= 0) {
      zeroCount += 1;
    } else {
      activeWeekKms.push(km);
      if (hit) hitCount += 1;
      else if (wkThresh > 0 && km >= wkThresh * 0.5) solidCount += 1;
      else lightCount += 1;
    }
  }

  // Highlight lowest week where runner actually ran (> 0 km) but finished under target
  let lowestUnderTarget: { week: number; km: number } | null = null;
  for (const cell of habitWeeks) {
    if (cell.status === "partial" && cell.km > 0) {
      if (lowestUnderTarget === null || cell.km < lowestUnderTarget.km) {
        lowestUnderTarget = { week: cell.week, km: cell.km };
      }
    }
  }
  if (lowestUnderTarget !== null) {
    const targetCell = habitWeeks.find((c) => c.week === lowestUnderTarget!.week);
    if (targetCell) targetCell.isLowestUnderTarget = true;
  }

  const elapsedWeeks = cappedWeek;
  const pctOfElapsed = (c: number) => (elapsedWeeks > 0 ? Math.round((c / elapsedWeeks) * 100) : 0);
  const weekQuality: WeekQualityBreakdown = {
    elapsedWeeks,
    hitCount,
    solidCount,
    lightCount,
    zeroCount,
    hitPct: pctOfElapsed(hitCount),
    solidPct: pctOfElapsed(solidCount),
    lightPct: pctOfElapsed(lightCount),
    zeroPct: Math.max(
      0,
      100 - pctOfElapsed(hitCount) - pctOfElapsed(solidCount) - pctOfElapsed(lightCount)
    ),
    medianActiveKm: median(activeWeekKms),
  };

  const monthlyTotals = computeMonthlyTotalsFromWeeks(weeklyKms, cappedWeek, 2027);

  // Splits & Money
  const splitRows: SplitScorecardRow[] = SPLITS_2027.map((sDef) => {
    const sEval = simulation?.splits[sDef.id - 1] ?? null;
    const found = sEval
      ? findRowInSplit(sEval, runnerId)
      : { row: null, table: [], division };
    const sRow = found.row;
    const sDiv = sRow?.tier ?? division;
    const sDivLabel = sDiv === "LEAGUE_1" ? "Premier League" : "Challengers League";

    const status: "COMPLETED" | "LIVE" | "UPCOMING" =
      cappedWeek > sDef.playoffWeek
        ? "COMPLETED"
        : cappedWeek >= sDef.regularStartWeek
        ? "LIVE"
        : "UPCOMING";

    const splitChal = challenges?.bySplit[sDef.id]?.byRunnerId[runnerId] ?? null;
    const splitPodiumWin =
      sEval?.splitPodiumWinners.find((w) => resolveCanonicalId(w.name) === runnerId) ?? null;
    const bountiesInr = (splitChal?.totalCashEarnedInr ?? 0) + (splitPodiumWin?.bonusInr ?? 0);
    const finesInr = splitChal?.finesOwedInr ?? 0;
    const netInr = bountiesInr - finesInr;

    let outcomeLabel = status === "UPCOMING" ? "Upcoming" : "In progress";
    let outcomeTone: SplitScorecardRow["outcomeTone"] = "neutral";

    if (status === "COMPLETED" && sEval) {
      const promoted = sEval.promotedNames.some((n) => resolveCanonicalId(n) === runnerId);
      const relegated = sEval.relegatedNames.some((n) => resolveCanonicalId(n) === runnerId);
      if (promoted) {
        outcomeLabel = "Promoted ↑";
        outcomeTone = "teal";
      } else if (relegated) {
        outcomeLabel = "Relegated ↓";
        outcomeTone = "rose";
      } else if (sDiv === "LEAGUE_1" && sRow && sRow.position <= 3) {
        outcomeLabel = sDef.id === 3 ? `Podium #${sRow.position}` : `Finished #${sRow.position}`;
        outcomeTone = "gold";
      } else {
        outcomeLabel = sRow ? `Finished #${sRow.position}` : "Completed";
        outcomeTone = "emerald";
      }
    } else if (status === "LIVE" && sRow) {
      outcomeLabel = describeTableSpot(sRow.zone, sRow.position);
      outcomeTone =
        sRow.zone === "AUTO_RELEGATE"
          ? "rose"
          : sRow.zone === "PLAYOFF_DEFENDER" || sRow.zone === "PLAYOFF_CHALLENGER"
          ? "amber"
          : sDiv === "LEAGUE_1"
          ? "gold"
          : "teal";
    }

    return {
      id: sDef.id,
      label: `Split ${sDef.id}`,
      months: sDef.months,
      deadlineLabel: sDef.auditDateLabel.replace(", 2027", ""),
      status,
      division: sDiv,
      divisionLabel: sDivLabel,
      position: sRow?.position ?? null,
      divisionSize: found.table.length,
      flooredKm: sRow?.regularSplitKm ?? 0,
      bonusWeeksHit: sRow?.bonusWeeksHit ?? 0,
      weeklyBonusPoints: sRow?.bonusPoints ?? 0,
      challengeBonusPoints: sRow?.challengeBonusPoints ?? 0,
      splitPoints: sRow?.splitPoints ?? 0,
      bountiesInr,
      finesInr,
      netInr,
      outcomeLabel,
      outcomeTone,
    };
  });

  const unlockedBonuses: UnlockedChallenge[] = [];
  let splitBountiesSum = 0;
  for (const sId of [1, 2, 3] as const) {
    const scale = reserve?.bySplit[sId]?.payoutScale ?? 1;
    const summary = challenges?.bySplit[sId]?.byRunnerId[runnerId];
    if (summary) {
      splitBountiesSum += Math.round(summary.totalCashEarnedInr * scale);
      for (const u of summary.unlocked) {
        const scaledCash = u.cashInr > 0 ? Math.round(u.cashInr * scale) : 0;
        unlockedBonuses.push({
          ...u,
          cashInr: scaledCash,
        });
      }
    }
  }

  let milestoneCashInr = 0;
  if (challenges?.milestoneWinners) {
    const mScale =
      reserve && challenges.totalSeasonMilestonesInr > 0
        ? reserve.settledMilestonesInr / challenges.totalSeasonMilestonesInr
        : 1;
    for (const [chalId, winner] of Object.entries(challenges.milestoneWinners)) {
      if (
        winner &&
        (resolveCanonicalId(winner.name) === runnerId || matchRunnerNames(winner.name, runnerName))
      ) {
        const scaledCash = Math.round(winner.cashInr * mScale);
        milestoneCashInr += scaledCash;
        const def = CHALLENGES_2027.find((c) => c.id === chalId);
        unlockedBonuses.push({
          challengeId: chalId,
          title: `${def?.title ?? chalId} (Wk ${winner.weekCrossed})`,
          badgeLabel: def?.badgeLabel ?? "Milestone",
          cashInr: scaledCash,
          splitPoints: 0,
          splitId: null,
          weekAchieved: winner.weekCrossed,
          detail: `1st in club in Week ${winner.weekCrossed}`,
        });
      }
    }
  }

  if (challenges?.unbroken52Winners) {
    const ub = challenges.unbroken52Winners.find(
      (w) => w.runnerId === runnerId || matchRunnerNames(w.name, runnerName)
    );
    if (ub) {
      unlockedBonuses.push({
        challengeId: "unbroken_52",
        title: "Unbroken 52 (52/52 Weeks)",
        badgeLabel: "Unbroken 52",
        cashInr: 0,
        splitPoints: 0,
        splitId: null,
        detail: "Logged >0 km in all 52 weeks of the year",
      });
    }
  }

  let splitPodiumSum = 0;
  for (const sp of simulation?.splits ?? []) {
    const scale = reserve?.bySplit[sp.split.id]?.payoutScale ?? 1;
    const podiumWin = sp.splitPodiumWinners.find(
      (w) => resolveCanonicalId(w.name) === runnerId
    );
    if (podiumWin) {
      const scaledBonus = Math.round(podiumWin.bonusInr * scale);
      splitPodiumSum += scaledBonus;
      unlockedBonuses.push({
        challengeId: `split_podium_${sp.split.id}`,
        title: `Split ${sp.split.id} Premier Podium (#${podiumWin.place})`,
        badgeLabel: `S${sp.split.id} #${podiumWin.place}`,
        cashInr: scaledBonus,
        splitPoints: 0,
        splitId: sp.split.id,
        detail: `Finished #${podiumWin.place} in Premier League (${podiumWin.splitPoints} pts)`,
      });
    }

    const chalWin = (sp.challengersSplitWinners ?? []).find(
      (w) => resolveCanonicalId(w.name) === runnerId
    );
    if (chalWin) {
      const scaledBonus = Math.round(chalWin.bonusInr * scale);
      splitPodiumSum += scaledBonus;
      unlockedBonuses.push({
        challengeId: `chal_split_${sp.split.id}_${chalWin.place}`,
        title:
          chalWin.reason === "AUTO_PROMOTE"
            ? `Split ${sp.split.id} Challengers League Winner (#1)`
            : `Split ${sp.split.id} Challengers League Playoff Win (#2)`,
        badgeLabel:
          chalWin.reason === "AUTO_PROMOTE"
            ? `S${sp.split.id} Chal #1`
            : `S${sp.split.id} Playoff ↑`,
        cashInr: scaledBonus,
        splitPoints: 0,
        splitId: sp.split.id,
        detail:
          chalWin.reason === "AUTO_PROMOTE"
            ? `Auto-promoted #1 from Challengers League (${chalWin.splitPoints} pts)`
            : `Won Split ${sp.split.id} Playoff shootout from Challengers League`,
      });
    }
  }

  const bonusesEarnedInr = splitBountiesSum + milestoneCashInr + splitPodiumSum;
  const relegationFinesInr = simulation?.relegationFineByRunner[runnerId] ?? 0;
  const totalFinesInr = zeroWeekFinesInr + relegationFinesInr;
  const netBalanceInr = bonusesEarnedInr - totalFinesInr;

  const activeChal = challenges?.byRunnerId[runnerId] ?? null;
  const curTargetStreak = activeChal?.currentTargetStreak ?? 0;
  const streakTiers = [
    { weeks: 2, id: "s2", title: "2-week target streak", reward: "Badge", cur: curTargetStreak },
    { weeks: 4, id: "s4", title: "4-week target streak", reward: "₹150 tier", cur: curTargetStreak },
    { weeks: 6, id: "s6", title: "6-week target streak", reward: "₹200 tier", cur: curTargetStreak },
    { weeks: 8, id: "s8", title: "8-week target streak", reward: "₹300 tier", cur: curTargetStreak },
  ];
  const nextStreak =
    streakTiers.find((s) => s.cur < s.weeks) ?? streakTiers[streakTiers.length - 1];
  const nextMilestones: NextMilestoneProgress[] = [
    {
      id: nextStreak.id,
      title: nextStreak.title,
      rewardLabel: nextStreak.reward,
      current: Math.min(nextStreak.cur, nextStreak.weeks),
      target: nextStreak.weeks,
      unit: "wks",
      pct: Math.min(100, Math.round((nextStreak.cur / nextStreak.weeks) * 100)),
    },
  ];

  const kmTiers = [
    { km: 500, chalId: "first_500", id: "m500", title: "First to 500 km", reward: "₹250 club race" },
    { km: 1000, chalId: "first_1000", id: "m1000", title: "First to 1,000 km", reward: "₹350 club race" },
    { km: 1500, chalId: "first_1500", id: "m1500", title: "First to 1,500 km", reward: "₹500 club race" },
  ];
  // Once a First-to-X race is claimed by anyone in the club, no other runner can achieve it
  const nextKm = kmTiers.find(
    (m) => yearlyKm < m.km && !challenges?.milestoneWinners?.[m.chalId]
  );
  if (nextKm) {
    nextMilestones.push({
      id: nextKm.id,
      title: nextKm.title,
      rewardLabel: nextKm.reward,
      current: round1(yearlyKm),
      target: nextKm.km,
      unit: "km",
      pct: Math.min(100, Math.round((yearlyKm / nextKm.km) * 100)),
    });
  }

  const pb5k = cleanPb(onboardingMeta?.pb5k);
  const pb10k = cleanPb(onboardingMeta?.pb10k);

  return {
    identity: {
      division,
      divisionLabel,
      accentHex,
      position: activeFound.row?.position ?? null,
      divisionSize: activeFound.table.length,
      spotLabel,
      movementBadge: activeFound.row?.badgeEnteringSplit ?? null,
      isVet: Boolean(onboardingMeta?.isVet ?? onboardingMeta?.seed2026 != null),
      seed2026: onboardingMeta?.seed2026 ?? null,
      isBirthdayWeek: isWithinBirthdayWindow(onboardingMeta?.dobIso, nowMs),
      overallRank,
      totalRunners: sortedPeers.length,
    },
    topStrip: {
      split: {
        id: activeSplitDef.id,
        months: activeSplitDef.months,
        deadlineLabel: activeSplitDef.auditDateLabel.replace(", 2027", ""),
        splitPoints: activeFound.row?.splitPoints ?? 0,
        flooredKm: activeFound.row?.regularSplitKm ?? 0,
        bonusWeeksHit: activeFound.row?.bonusWeeksHit ?? 0,
        weeklyBonusPoints: activeFound.row?.bonusPoints ?? 0,
      },
      thisWeek: {
        weekNum: cappedWeek,
        loggedKm: loggedThisWeek,
        thresholdKm,
        remainingKm: remainingThisWeek,
        earned: earnedThisWeek,
        zeroWeekRisk,
        zeroWeekFineInr: ZERO_WEEK_FINE,
      },
    },
    chase: {
      splitChase: {
        ahead: divAhead
          ? {
              name: divAhead.name,
              position: divAhead.position,
              gapPts: Math.max(1, Math.ceil(divAhead.splitPoints - mySp + 0.001)),
            }
          : null,
        behind: divBehind
          ? {
              name: divBehind.name,
              position: divBehind.position,
              cushionPts: Math.max(0, round1(mySp - divBehind.splitPoints)),
            }
          : null,
        spotLabel,
      },
      yearlyChase: {
        ahead:
          peerAhead && myOverallIdx > 0
            ? {
                name: peerAhead.name,
                rank: myOverallIdx,
                gapKm: yearlyGapKm,
                gapPct: yearlyGapPct,
              }
            : null,
        behind:
          peerBehind && myOverallIdx >= 0
            ? {
                name: peerBehind.name,
                rank: myOverallIdx + 2,
                cushionPct: Math.max(0, round1(completionPct - peerBehind.completion)),
              }
            : null,
      },
      compareHref,
      divisionTable: divTable,
      premierTable,
      challengersTable,
      tablesBySplit,
      fullClubYearlyTable,
    },
    training: {
      habitWeeks,
      lowestUnderTarget,
      weekQuality,
      monthlyTotals,
      benchmarks: {
        pb5k,
        pb5kPace: parsePbImpliedPace(pb5k, 5),
        pb10k,
        pb10kPace: parsePbImpliedPace(pb10k, 10),
        km2026: onboardingMeta?.km2026 ?? null,
      },
    },
    splitsAndMoney: {
      splits: splitRows,
      money: {
        bonusesEarnedInr,
        zeroWeekFinesInr,
        zeroWeekPairsCount: Math.round(zeroWeekFinesInr / ZERO_WEEK_FINE),
        relegationFinesInr,
        totalFinesInr,
        netBalanceInr,
        nextDeadlineLabel: activeSplitDef.auditDateLabel.replace(", 2027", ""),
        onTrackForBasePot:
          annualTargetKm > 0 &&
          (yearlyKm >= annualTargetKm || projectedFinishKm >= annualTargetKm * 0.98),
        podiumEligibleDivision: division === "LEAGUE_1",
      },
      unlockedBonuses,
      nextMilestones,
    },
  };
}
