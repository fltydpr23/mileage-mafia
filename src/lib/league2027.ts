import {
  CHALLENGERS_PLAYOFF_WIN_BONUS,
  CHALLENGERS_SPLIT_WINNER_BONUS,
  LEAGUE_1_SIZE,
  PODIUM_BONUSES,
  RELEGATION_FINE,
  SPLIT_PAYOUT_POOL_RATIO,
  SPLIT_PODIUM_BONUSES,
  WEEKLY_BONUS_POINTS,
  YEAR_END_PODIUM_SHARES,
  YEAR_END_VAULT_RESERVE_RATIO,
  ZERO_WEEK_FINE,
} from "./registration.ts";

export type LeagueTier = "LEAGUE_1" | "SUB_LEAGUE";

export type MovementBadge = "RELEGATED" | "PROMOTED" | null;

export type TableZone =
  | "PODIUM_CONTENDER" // League 1 #1-#3
  | "SAFE" // League 1 #4
  | "PLAYOFF_DEFENDER" // League 1 #5
  | "AUTO_RELEGATE" // League 1 #6
  | "AUTO_PROMOTE" // Sub League #1
  | "PLAYOFF_CHALLENGER" // Sub League #2
  | "PACK"; // Sub League #3+

export type SplitDefinition = {
  id: 1 | 2 | 3;
  code: string;
  label: string;
  months: string;
  regularStartWeek: number; // 1-indexed inclusive
  regularEndWeek: number; // 1-indexed inclusive
  playoffWeek: number; // 1-indexed final week (playoff settlement week)
  playoffStartIso: string; // 10-day sudden-death window start (YYYY-MM-DD)
  playoffEndIso: string; // 10-day sudden-death window end (YYYY-MM-DD)
  playoffDateLabel: string; // Human-readable 10-day window
  auditDateLabel: string;
};

export type PlayoffManualOverride = {
  defenderKm?: number;
  challengerKm?: number;
  /** Optional explicit winner name if logged manually in Sheets. */
  winnerName?: string | null;
};

export const SPLITS_2027: readonly SplitDefinition[] = [
  {
    id: 1,
    code: "S1",
    label: "Split 01 · Opening",
    months: "Jan – Apr",
    regularStartWeek: 1,
    regularEndWeek: 16,
    playoffWeek: 17,
    playoffStartIso: "2027-04-21",
    playoffEndIso: "2027-04-30",
    playoffDateLabel: "Apr 21–30",
    auditDateLabel: "April 30, 2027",
  },
  {
    id: 2,
    code: "S2",
    label: "Split 02 · Monsoon",
    months: "May – Aug",
    regularStartWeek: 18,
    regularEndWeek: 33,
    playoffWeek: 34,
    playoffStartIso: "2027-08-22",
    playoffEndIso: "2027-08-31",
    playoffDateLabel: "Aug 22–31",
    auditDateLabel: "August 31, 2027",
  },
  {
    id: 3,
    code: "S3",
    label: "Split 03 · Title Run-In",
    months: "Sep – Dec",
    regularStartWeek: 35,
    regularEndWeek: 51,
    playoffWeek: 52,
    playoffStartIso: "2027-12-22",
    playoffEndIso: "2027-12-31",
    playoffDateLabel: "Dec 22–31",
    auditDateLabel: "December 31, 2027",
  },
] as const;

/**
 * Official 2026 finishing order from the Season 2 Leaderboard.
 * Top 6 qualify for Opening Day League 1; #7-#12 act as automatic call-ups
 * in order if any Top-6 veteran does not enter 2027.
 */
export const SEED_ORDER_2026 = [
  "pcd",
  "loaf",
  "sd",
  "kushal",
  "raja",
  "adhi",
  "boba",
  "sai",
  "bhat",
  "sanjay",
  "rishi",
  "kumar",
] as const;

export const RUNNER_ALIASES: Record<string, readonly string[]> = {
  pcd: ["pcd", "parikshit", "parikshit d", "p.c.d.", "p.c.d", "p c d", "parikshit choudhary", "pari"],
  loaf: ["loaf", "loafcat"],
  sd: ["sd", "shreyas", "shreyas d"],
  kushal: ["kushal"],
  raja: ["raja", "rajasharavana"],
  adhi: ["adhi", "adhithya", "aditya"],
  boba: ["boba", "boba fett"],
  sai: ["sai"],
  bhat: ["bhat", "bhatt", "butt", "rohan bhat", "rohan “kipchoge” bhat", 'rohan "kipchoge" bhat', "rohan"],
  sanjay: ["sanjay"],
  rishi: ["rishi"],
  kumar: ["kumar", "kumaran"],
};

export function normalizeRunnerName(v: unknown): string {
  return String(v ?? "")
    .trim()
    .toLowerCase()
    .replace(/[\u200B-\u200D\uFEFF]/g, "");
}

export function resolveCanonicalId(rawName: unknown): string {
  const n = normalizeRunnerName(rawName);
  if (!n) return "";
  for (const [canonical, aliases] of Object.entries(RUNNER_ALIASES)) {
    if (aliases.includes(n)) return canonical;
  }
  return n;
}

export function matchRunnerNames(a: unknown, b: unknown): boolean {
  const na = normalizeRunnerName(a);
  const nb = normalizeRunnerName(b);
  if (!na || !nb) return false;
  if (na === nb) return true;
  const ca = resolveCanonicalId(na);
  const cb = resolveCanonicalId(nb);
  if (ca && cb && ca === cb) return true;
  if (na.length >= 3 && nb.length >= 3) {
    if (na.startsWith(nb) || nb.startsWith(na)) return true;
  }
  return false;
}

/**
 * Returns 1..12 for returning 2026 runners based on official 2026 finish order,
 * or null for 2027 debutants/rookies.
 */
export function get2026SeedRank(name: unknown): number | null {
  const id = resolveCanonicalId(name);
  const idx = (SEED_ORDER_2026 as readonly string[]).indexOf(id);
  return idx >= 0 ? idx + 1 : null;
}

/**
 * Assigns Opening Day (Split 1) tiers for a set of 2027 entrants.
 * - Up to `LEAGUE_1_SIZE` (6) highest-ranked 2026 veterans take League 1 seats.
 * - All remaining veterans and all 2027 debutants start in Sub League.
 * - Note: During live registration (when fewer than 6 Top-6 vets have submitted
 *   their form yet), only actual 2026 Top-6 seeds (`seed <= 6`) claim reserved
 *   League 1 slots until registration closes, unless `finalizeCallups` is true.
 */
export function assignOpeningTiers<T extends { name: string }>(
  entrants: readonly T[],
  options: { finalizeCallups?: boolean } = {}
): Array<T & { seed2026: number | null; openingTier: LeagueTier }> {
  const annotated = entrants.map((e) => ({
    ...e,
    seed2026: get2026SeedRank(e.name),
  }));

  if (!options.finalizeCallups) {
    // Pre-cutoff Waiting Room mode: reserve the 6 League 1 seats strictly for 2026 Top 6 seeds
    return annotated.map((e) => ({
      ...e,
      openingTier:
        e.seed2026 != null && e.seed2026 <= LEAGUE_1_SIZE
          ? "LEAGUE_1"
          : "SUB_LEAGUE",
    }));
  }

  // Post-cutoff Season Kickoff mode: top 6 registered 2026 vets fill League 1 (auto-callup #7+ if needed)
  const sortedVetIds = [...annotated]
    .filter((e) => e.seed2026 != null)
    .sort((a, b) => (a.seed2026 ?? 999) - (b.seed2026 ?? 999))
    .slice(0, LEAGUE_1_SIZE)
    .map((e) => resolveCanonicalId(e.name));

  const l1Set = new Set(sortedVetIds);

  return annotated.map((e) => ({
    ...e,
    openingTier: l1Set.has(resolveCanonicalId(e.name)) ? "LEAGUE_1" : "SUB_LEAGUE",
  }));
}

export type RunnerSeasonInput = {
  name: string;
  annualTargetKm: number;
  weeklyKms: readonly number[]; // Index 0 = Week 1 ... Index 51 = Week 52
  openingTier?: LeagueTier;
};

export type RunnerSplitRow = {
  name: string;
  tier: LeagueTier;
  position: number;
  zone: TableZone;
  badgeEnteringSplit: MovementBadge;
  annualTargetKm: number;
  weeklyTargetKm: number;
  bonusThresholdKm: number;
  regularSplitKm: number;
  bonusWeeksHit: number;
  bonusPoints: number;
  challengeBonusPoints: number;
  splitPoints: number;
  playoffWeekKm: number;
  currentWeekKm: number;
  currentWeekKmRemainingForBonus: number;
  currentWeekBonusEarned: boolean;
  yearlyKmToDate: number;
  annualCompletionPct: number;
};

export type PlayoffMatchup = {
  splitId: 1 | 2 | 3;
  playoffWeek: number;
  defenderName: string; // #5 in League 1
  challengerName: string; // #2 in Sub League
  defenderKm: number;
  challengerKm: number;
  status: "UPCOMING" | "LIVE" | "COMPLETED";
  winnerName: string | null;
  challengerPromoted: boolean;
};

export type SplitPodiumWinner = {
  place: 1 | 2 | 3;
  name: string;
  splitPoints: number;
  bonusInr: number;
};

export type ChallengersSplitWinner = {
  place: 1 | 2;
  name: string;
  splitPoints: number;
  bonusInr: number;
  reason: "AUTO_PROMOTE" | "PLAYOFF_WIN";
};

export type SplitEvaluation = {
  split: SplitDefinition;
  league1: RunnerSplitRow[];
  subLeague: RunnerSplitRow[];
  playoff: PlayoffMatchup | null;
  autoRelegatedName: string | null;
  autoPromotedName: string | null;
  relegatedNames: string[]; // Computed once split is completed (1 or 2 runners)
  promotedNames: string[]; // Computed once split is completed (1 or 2 runners)
  splitPodiumWinners: SplitPodiumWinner[]; // Premier League Top 3 once split finishes
  challengersSplitWinners: ChallengersSplitWinner[]; // Challengers #1 (₹400) + #2 (₹250 only if Playoff won)
};

function round1(n: number): number {
  return Math.round(n * 10) / 10;
}

export function getWeeklyTargetKm(annualTargetKm: number): number {
  if (!Number.isFinite(annualTargetKm) || annualTargetKm <= 0) return 0;
  return round1(annualTargetKm / 52);
}

export function getBonusThresholdKm(annualTargetKm: number, _tier?: LeagueTier): number {
  void _tier;
  return getWeeklyTargetKm(annualTargetKm);
}

export function getActiveSplitForWeek(weekNum: number): SplitDefinition {
  if (weekNum <= 17) return SPLITS_2027[0];
  if (weekNum <= 34) return SPLITS_2027[1];
  return SPLITS_2027[2];
}

/**
 * Counts consecutive 2-week 0 km fine incidents across completed weeks.
 * Non-overlapping pairs (Weeks 1-2 = 1 fine, Weeks 1-4 all 0 = 2 fines) OR
 * rolling consecutive weeks? Wait: "Missing two in a row incurs a ₹250 fine".
 * Standard club convention: every streak of >=2 zero weeks triggers a fine on
 * each non-overlapping pair (2 zero weeks = 1 incident, 4 zero weeks = 2 incidents).
 */
export function countZeroWeekFineIncidents(
  weeklyKms: readonly number[],
  completedWeek: number
): { incidents: number; totalFineInr: number } {
  const cap = Math.max(0, Math.min(52, Math.floor(completedWeek)));
  let consecutiveZeros = 0;
  let incidents = 0;

  for (let w = 0; w < cap; w++) {
    const km = weeklyKms[w] ?? 0;
    if (km <= 0) {
      consecutiveZeros += 1;
      if (consecutiveZeros === 2) {
        incidents += 1;
        consecutiveZeros = 0; // Reset pair so a 3rd week requires a 4th for a second B2B fine
      }
    } else {
      consecutiveZeros = 0;
    }
  }

  return {
    incidents,
    totalFineInr: incidents * ZERO_WEEK_FINE,
  };
}

function compareSplitRows(a: RunnerSplitRow, b: RunnerSplitRow): number {
  if (b.splitPoints !== a.splitPoints) return b.splitPoints - a.splitPoints;
  if (b.regularSplitKm !== a.regularSplitKm) return b.regularSplitKm - a.regularSplitKm;
  if (b.bonusWeeksHit !== a.bonusWeeksHit) return b.bonusWeeksHit - a.bonusWeeksHit;
  if (b.annualCompletionPct !== a.annualCompletionPct) {
    return b.annualCompletionPct - a.annualCompletionPct;
  }
  return a.name.localeCompare(b.name);
}

/**
 * Evaluates a single 4-month split given each runner's tier and incoming movement badge.
 */
export function evaluateSplit(
  split: SplitDefinition,
  runners: readonly RunnerSeasonInput[],
  tierMap: ReadonlyMap<string, LeagueTier>,
  incomingBadges: ReadonlyMap<string, MovementBadge>,
  currentWeek: number,
  challengeBonusByRunner?: ReadonlyMap<string, number>,
  playoffOverride?: PlayoffManualOverride
): SplitEvaluation {
  const cappedWeek = Math.max(1, Math.min(52, currentWeek));
  const regularWeeksCap = Math.min(cappedWeek, split.regularEndWeek);

  const rawRows: RunnerSplitRow[] = runners.map((r) => {
    const id = resolveCanonicalId(r.name);
    const tier = tierMap.get(id) ?? r.openingTier ?? "SUB_LEAGUE";
    const badgeEnteringSplit = incomingBadges.get(id) ?? null;
    const weeklyTargetKm = getWeeklyTargetKm(r.annualTargetKm);
    const bonusThresholdKm = getBonusThresholdKm(r.annualTargetKm, tier);

    let regularSplitKm = 0;
    let bonusWeeksHit = 0;

    for (let w = split.regularStartWeek; w <= regularWeeksCap; w++) {
      const km = Math.max(0, r.weeklyKms[w - 1] ?? 0);
      // Whole points only: each week's distance is floored (14.7 km counts as 14).
      regularSplitKm += Math.floor(km + 1e-9);
      if (km > 0 && bonusThresholdKm > 0 && round1(km) >= bonusThresholdKm) {
        bonusWeeksHit += 1;
      }
    }

    regularSplitKm = round1(regularSplitKm);
    const bonusPoints = bonusWeeksHit * WEEKLY_BONUS_POINTS;
    const challengeBonusPoints = round1(challengeBonusByRunner?.get(id) ?? 0);
    const splitPoints = round1(regularSplitKm + bonusPoints + challengeBonusPoints);
    const playoffWeekKm = round1(Math.max(0, r.weeklyKms[split.playoffWeek - 1] ?? 0));

    const currentWeekKm = round1(Math.max(0, r.weeklyKms[cappedWeek - 1] ?? 0));
    const currentWeekBonusEarned =
      cappedWeek >= split.regularStartWeek &&
      cappedWeek <= split.regularEndWeek &&
      currentWeekKm > 0 &&
      currentWeekKm >= bonusThresholdKm;
    const currentWeekKmRemainingForBonus =
      cappedWeek >= split.regularStartWeek && cappedWeek <= split.regularEndWeek
        ? round1(Math.max(0, bonusThresholdKm - currentWeekKm))
        : 0;

    let yearlyKmToDate = 0;
    for (let w = 1; w <= cappedWeek; w++) {
      yearlyKmToDate += Math.max(0, r.weeklyKms[w - 1] ?? 0);
    }
    yearlyKmToDate = round1(yearlyKmToDate);
    const annualCompletionPct =
      r.annualTargetKm > 0 ? round1((yearlyKmToDate / r.annualTargetKm) * 100) : 0;

    return {
      name: r.name,
      tier,
      position: 0,
      zone: "PACK",
      badgeEnteringSplit,
      annualTargetKm: r.annualTargetKm,
      weeklyTargetKm,
      bonusThresholdKm,
      regularSplitKm,
      bonusWeeksHit,
      bonusPoints,
      challengeBonusPoints,
      splitPoints,
      playoffWeekKm,
      currentWeekKm,
      currentWeekKmRemainingForBonus,
      currentWeekBonusEarned,
      yearlyKmToDate,
      annualCompletionPct,
    };
  });

  const league1 = rawRows.filter((r) => r.tier === "LEAGUE_1").sort(compareSplitRows);
  const subLeague = rawRows.filter((r) => r.tier === "SUB_LEAGUE").sort(compareSplitRows);

  const hasSubLeague = subLeague.length > 0;
  const hasPlayoffPair = league1.length >= 5 && subLeague.length >= 2;

  league1.forEach((row, idx) => {
    const pos = idx + 1;
    row.position = pos;
    if (hasSubLeague && pos === league1.length && league1.length >= LEAGUE_1_SIZE) {
      row.zone = "AUTO_RELEGATE";
    } else if (hasPlayoffPair && pos === league1.length - 1 && league1.length >= LEAGUE_1_SIZE) {
      row.zone = "PLAYOFF_DEFENDER";
    } else if (pos <= 3) {
      row.zone = "PODIUM_CONTENDER";
    } else {
      row.zone = "SAFE";
    }
  });

  subLeague.forEach((row, idx) => {
    const pos = idx + 1;
    row.position = pos;
    if (pos === 1) {
      row.zone = "AUTO_PROMOTE";
    } else if (pos === 2 && league1.length >= LEAGUE_1_SIZE) {
      row.zone = "PLAYOFF_CHALLENGER";
    } else {
      row.zone = "PACK";
    }
  });

  const autoRelegatedRow = league1.find((r) => r.zone === "AUTO_RELEGATE") ?? null;
  const autoPromotedRow = subLeague.find((r) => r.zone === "AUTO_PROMOTE") ?? null;
  const defenderRow = league1.find((r) => r.zone === "PLAYOFF_DEFENDER") ?? null;
  const challengerRow = subLeague.find((r) => r.zone === "PLAYOFF_CHALLENGER") ?? null;

  const isSplitCompleted = currentWeek > split.playoffWeek;
  const isPlayoffLive = currentWeek === split.playoffWeek;

  let playoff: PlayoffMatchup | null = null;
  if (defenderRow && challengerRow) {
    const defenderKm =
      playoffOverride?.defenderKm !== undefined && Number.isFinite(playoffOverride.defenderKm)
        ? round1(Math.max(0, playoffOverride.defenderKm))
        : defenderRow.playoffWeekKm;
    const challengerKm =
      playoffOverride?.challengerKm !== undefined && Number.isFinite(playoffOverride.challengerKm)
        ? round1(Math.max(0, playoffOverride.challengerKm))
        : challengerRow.playoffWeekKm;
    const challengerWins = playoffOverride?.winnerName
      ? matchRunnerNames(playoffOverride.winnerName, challengerRow.name)
      : challengerKm > defenderKm;
    const status = isSplitCompleted
      ? "COMPLETED"
      : isPlayoffLive
      ? "LIVE"
      : "UPCOMING";

    playoff = {
      splitId: split.id,
      playoffWeek: split.playoffWeek,
      defenderName: defenderRow.name,
      challengerName: challengerRow.name,
      defenderKm,
      challengerKm,
      status,
      winnerName:
        status === "UPCOMING"
          ? null
          : challengerWins
          ? challengerRow.name
          : defenderRow.name,
      challengerPromoted: status !== "UPCOMING" && challengerWins,
    };
  }

  const relegatedNames: string[] = [];
  const promotedNames: string[] = [];

  if (isSplitCompleted && autoRelegatedRow && autoPromotedRow) {
    relegatedNames.push(autoRelegatedRow.name);
    promotedNames.push(autoPromotedRow.name);

    if (playoff && playoff.challengerPromoted) {
      relegatedNames.push(playoff.defenderName);
      promotedNames.push(playoff.challengerName);
    }
  }

  const splitPodiumWinners: SplitPodiumWinner[] =
    currentWeek > split.playoffWeek
      ? league1.slice(0, 3).map((r, idx) => ({
          place: (idx + 1) as 1 | 2 | 3,
          name: r.name,
          splitPoints: r.splitPoints,
          bonusInr: SPLIT_PODIUM_BONUSES[idx],
        }))
      : [];

  const challengersSplitWinners: ChallengersSplitWinner[] = [];
  if (currentWeek > split.playoffWeek) {
    if (subLeague[0]) {
      challengersSplitWinners.push({
        place: 1,
        name: subLeague[0].name,
        splitPoints: subLeague[0].splitPoints,
        bonusInr: CHALLENGERS_SPLIT_WINNER_BONUS,
        reason: "AUTO_PROMOTE",
      });
    }
    if (playoff && playoff.challengerPromoted) {
      challengersSplitWinners.push({
        place: 2,
        name: playoff.challengerName,
        splitPoints: subLeague[1]?.splitPoints ?? 0,
        bonusInr: CHALLENGERS_PLAYOFF_WIN_BONUS,
        reason: "PLAYOFF_WIN",
      });
    }
  }

  return {
    split,
    league1,
    subLeague,
    playoff,
    autoRelegatedName: autoRelegatedRow?.name ?? null,
    autoPromotedName: autoPromotedRow?.name ?? null,
    relegatedNames,
    promotedNames,
    splitPodiumWinners,
    challengersSplitWinners,
  };
}

export type SeasonSimulationResult = {
  splits: [SplitEvaluation, SplitEvaluation, SplitEvaluation];
  activeSplit: SplitEvaluation;
  relegationCountByRunner: Record<string, number>;
  relegationFineByRunner: Record<string, number>;
  splitPodiumCashByRunner: Record<string, number>;
  totalSplitPodiumCashInr: number;
  podiumWinners: Array<{
    place: 1 | 2 | 3;
    name: string;
    totalSplitPoints: number;
    annualCompletionPct: number;
    yearlyKm: number;
    bonusInr: number;
    sharePct: number;
  }>;
};

/**
 * Simulates all three 2027 splits sequentially up to `currentWeek` (pass 53 for full-season final audit),
 * automatically chaining promotions, relegations, ₹250 relegation fines, Badges of Shame/Honor,
 * and the Option A League 1 Podium Guardrail.
 */
export function simulateSeason2027(
  runners: readonly RunnerSeasonInput[],
  currentWeek: number,
  challengeBonusBySplit?: Record<1 | 2 | 3, ReadonlyMap<string, number>>,
  playoffOverrides?: Partial<Record<1 | 2 | 3, PlayoffManualOverride>>
): SeasonSimulationResult {
  const seeded = assignOpeningTiers(runners, { finalizeCallups: true });

  const tierMap = new Map<string, LeagueTier>();
  const badgeMap = new Map<string, MovementBadge>();
  const relegationCountByRunner: Record<string, number> = {};

  for (const r of seeded) {
    const id = resolveCanonicalId(r.name);
    tierMap.set(id, r.openingTier ?? r.openingTier);
    if (r.openingTier) {
      tierMap.set(id, r.openingTier);
    }
    // Respect explicit override if passed on RunnerSeasonInput
    const orig = runners.find((origR) => resolveCanonicalId(origR.name) === id);
    if (orig?.openingTier) {
      tierMap.set(id, orig.openingTier);
    }
    badgeMap.set(id, null);
    relegationCountByRunner[id] = 0;
  }

  const evaluations: SplitEvaluation[] = [];

  for (const split of SPLITS_2027) {
    const evalResult = evaluateSplit(
      split,
      runners,
      tierMap,
      badgeMap,
      currentWeek,
      challengeBonusBySplit?.[split.id],
      playoffOverrides?.[split.id]
    );
    evaluations.push(evalResult);

    // Transition tiers & badges if this split has finished (currentWeek > split.playoffWeek)
    if (currentWeek > split.playoffWeek) {
      const nextBadges = new Map<string, MovementBadge>();
      for (const id of tierMap.keys()) nextBadges.set(id, null);

      for (const relName of evalResult.relegatedNames) {
        const id = resolveCanonicalId(relName);
        tierMap.set(id, "SUB_LEAGUE");
        nextBadges.set(id, "RELEGATED");
        relegationCountByRunner[id] = (relegationCountByRunner[id] ?? 0) + 1;
      }

      for (const proName of evalResult.promotedNames) {
        const id = resolveCanonicalId(proName);
        tierMap.set(id, "LEAGUE_1");
        nextBadges.set(id, "PROMOTED");
      }

      for (const [id, b] of nextBadges.entries()) {
        badgeMap.set(id, b);
      }
    }
  }

  const relegationFineByRunner: Record<string, number> = {};
  for (const [id, count] of Object.entries(relegationCountByRunner)) {
    relegationFineByRunner[id] = count * RELEGATION_FINE;
  }

  const totalSplitPointsByRunner: Record<string, number> = {};
  for (const ev of evaluations) {
    for (const row of ev.league1) {
      const id = resolveCanonicalId(row.name);
      totalSplitPointsByRunner[id] = (totalSplitPointsByRunner[id] ?? 0) + row.splitPoints;
    }
    for (const row of ev.subLeague) {
      const id = resolveCanonicalId(row.name);
      totalSplitPointsByRunner[id] = (totalSplitPointsByRunner[id] ?? 0) + row.splitPoints;
    }
  }

  const split3 = evaluations[2];
  // Option A Podium Guardrail: Only runners inside League 1 in Split 3 (and not relegated out on Wk 52 if finalized)
  const split3RelegatedIds = new Set(split3.relegatedNames.map(resolveCanonicalId));
  const eligibleL1Survivors = split3.league1
    .filter((r) => !split3RelegatedIds.has(resolveCanonicalId(r.name)))
    .sort((a, b) => {
      const spA = totalSplitPointsByRunner[resolveCanonicalId(a.name)] ?? 0;
      const spB = totalSplitPointsByRunner[resolveCanonicalId(b.name)] ?? 0;
      if (spB !== spA) return spB - spA;
      if (b.yearlyKmToDate !== a.yearlyKmToDate) {
        return b.yearlyKmToDate - a.yearlyKmToDate;
      }
      return b.annualCompletionPct - a.annualCompletionPct;
    });

  const splitPodiumCashByRunner: Record<string, number> = {};
  let totalSplitPodiumCashInr = 0;
  for (const ev of evaluations) {
    for (const w of ev.splitPodiumWinners) {
      const id = resolveCanonicalId(w.name);
      splitPodiumCashByRunner[id] = (splitPodiumCashByRunner[id] ?? 0) + w.bonusInr;
      totalSplitPodiumCashInr += w.bonusInr;
    }
    for (const cw of ev.challengersSplitWinners) {
      const id = resolveCanonicalId(cw.name);
      splitPodiumCashByRunner[id] = (splitPodiumCashByRunner[id] ?? 0) + cw.bonusInr;
      totalSplitPodiumCashInr += cw.bonusInr;
    }
  }

  const podiumWinners = eligibleL1Survivors.slice(0, 3).map((r, idx) => ({
    place: (idx + 1) as 1 | 2 | 3,
    name: r.name,
    totalSplitPoints: totalSplitPointsByRunner[resolveCanonicalId(r.name)] ?? 0,
    annualCompletionPct: r.annualCompletionPct,
    yearlyKm: r.yearlyKmToDate,
    bonusInr: PODIUM_BONUSES[idx],
    sharePct: Math.round(YEAR_END_PODIUM_SHARES[idx] * 100),
  }));

  const activeSplitDef = getActiveSplitForWeek(Math.min(52, Math.max(1, currentWeek)));
  const activeSplit = evaluations[activeSplitDef.id - 1];

  return {
    splits: evaluations as [SplitEvaluation, SplitEvaluation, SplitEvaluation],
    activeSplit,
    relegationCountByRunner,
    relegationFineByRunner,
    splitPodiumCashByRunner,
    totalSplitPodiumCashInr,
    podiumWinners,
  };
}

/**
 * Allocates the Year-End Championship Vault dynamically across the top 3
 * Premier League Split 3 survivors at 50% / 30% / 20%.
 */
export function allocateDynamicYearEndPodium(
  podiumWinners: SeasonSimulationResult["podiumWinners"],
  remainingPenaltyPoolInr: number
): SeasonSimulationResult["podiumWinners"] {
  const pool = Math.max(0, Math.round(remainingPenaltyPoolInr));
  return podiumWinners.map((w, idx) => ({
    ...w,
    bonusInr: Math.round(pool * (YEAR_END_PODIUM_SHARES[idx] ?? 0)),
    sharePct: Math.round((YEAR_END_PODIUM_SHARES[idx] ?? 0) * 100),
  }));
}

export type SplitReserveLedger = {
  splitId: 1 | 2 | 3;
  isSettled: boolean;
  finesCollectedInr: number;
  vaultReserve30Inr: number;
  splitPool70Inr: number;
  stickerPayoutsInr: number;
  effectivePayoutsInr: number;
  payoutScale: number;
  surplusToVaultInr: number;
  totalToYearEndVaultInr: number;
};

export type SeasonReserveSummary = {
  bySplit: Record<1 | 2 | 3, SplitReserveLedger>;
  totalFinesCollectedInr: number;
  totalStickerSplitPayoutsInr: number;
  totalEffectiveSplitPayoutsInr: number;
  grossYearEndVaultInr: number;
  settledMilestonesInr: number;
  netYearEndVaultInr: number;
};

/**
 * Enforces the 70 / 30 Split Reserve guardrail across all three splits:
 * - On each Deadline Day, 30% of that split's collected fines is locked directly into
 *   the December 31 Year-End Vault.
 * - Up to 70% (`SPLIT_PAYOUT_POOL_RATIO`) funds that split's Premier & Challengers split prizes
 *   plus non-stacking streak/calendar bounties (pro-rating cleanly if fines are lower so out-of-pocket deficit is ₹0).
 * - Any unused portion of the 70% split envelope rolls straight into the Year-End Vault.
 */
export function settleSeasonReserve70_30(input: {
  currentWeek: number;
  splitFinesInr: Record<1 | 2 | 3, number>;
  splitStickerPayoutsInr: Record<1 | 2 | 3, number>;
  seasonMilestonesStickerInr: number;
}): SeasonReserveSummary {
  const bySplit = {} as Record<1 | 2 | 3, SplitReserveLedger>;
  let totalFinesCollectedInr = 0;
  let totalStickerSplitPayoutsInr = 0;
  let totalEffectiveSplitPayoutsInr = 0;
  let grossYearEndVaultInr = 0;

  for (const sp of SPLITS_2027) {
    const id = sp.id;
    const isSettled = input.currentWeek > sp.playoffWeek;
    const fines = Math.max(0, Math.round(input.splitFinesInr[id] ?? 0));
    const sticker = Math.max(0, Math.round(input.splitStickerPayoutsInr[id] ?? 0));

    const vaultReserve30Inr = Math.round(fines * YEAR_END_VAULT_RESERVE_RATIO);
    const splitPool70Inr = Math.max(0, fines - vaultReserve30Inr);
    const effectivePayoutsInr = Math.min(sticker, splitPool70Inr);
    const payoutScale =
      isSettled && sticker > 0
        ? Math.min(1, splitPool70Inr / sticker)
        : 1;
    const surplusToVaultInr = Math.max(0, splitPool70Inr - sticker);
    const totalToYearEndVaultInr = vaultReserve30Inr + surplusToVaultInr;

    bySplit[id] = {
      splitId: id,
      isSettled,
      finesCollectedInr: fines,
      vaultReserve30Inr,
      splitPool70Inr,
      stickerPayoutsInr: sticker,
      effectivePayoutsInr,
      payoutScale,
      surplusToVaultInr,
      totalToYearEndVaultInr,
    };

    totalFinesCollectedInr += fines;
    totalStickerSplitPayoutsInr += sticker;
    totalEffectiveSplitPayoutsInr += effectivePayoutsInr;
    grossYearEndVaultInr += totalToYearEndVaultInr;
  }

  const rawMilestones = Math.max(0, Math.round(input.seasonMilestonesStickerInr ?? 0));
  const settledMilestonesInr = Math.min(grossYearEndVaultInr, rawMilestones);
  const netYearEndVaultInr = Math.max(0, grossYearEndVaultInr - settledMilestonesInr);

  // Reference SPLIT_PAYOUT_POOL_RATIO so ratio invariant (0.7 + 0.3 = 1.0) stays explicit
  void SPLIT_PAYOUT_POOL_RATIO;

  return {
    bySplit,
    totalFinesCollectedInr,
    totalStickerSplitPayoutsInr,
    totalEffectiveSplitPayoutsInr,
    grossYearEndVaultInr,
    settledMilestonesInr,
    netYearEndVaultInr,
  };
}
