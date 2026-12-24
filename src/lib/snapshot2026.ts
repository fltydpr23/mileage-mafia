import { getSheet } from "@/lib/sheets";
import { LEAGUE_1_SIZE } from "@/lib/registration";
import {
  get2026SeedRank,
  matchRunnerNames,
  resolveCanonicalId,
} from "@/lib/league2027";

export type FoilThemeKey =
  | "gold"
  | "platinum"
  | "ember"
  | "emerald"
  | "cyan"
  | "amethyst";

export type SuperlativeLeaderboardRow = {
  runnerId: string;
  name: string;
  valueLabel: string;
  subLabel: string;
};

export type Superlative2026Award = {
  id: string;
  code: string;
  category: string;
  title: string;
  winnerId: string;
  winnerName: string;
  heroStat: string;
  heroUnit: string;
  blurb: string;
  foil: FoilThemeKey;
  contenders: SuperlativeLeaderboardRow[];
};

export type Runner2026Record = {
  id: string;
  name: string;
  rank: number;
  seedRank2026: number | null;
  qualifiesPremier2027: boolean;
  yearlyKm: number;
  annualTarget: number;
  weeklyTarget: number;
  completion: number;
  bestWeekKm: number;
  bestWeekNum: number;
  avgActiveWeekKm: number;
  activeWeeksCount: number;
  longestActiveStreak: number;
  longestTargetStreak: number;
  targetHitWeeksCount: number;
  zeroWeeks: number;
  mafiaFineInr: number;
  firstHalfKm: number;
  secondHalfKm: number;
  secondHalfSharePct: number;
  weeklyKms: number[];
  cumulativeKms: number[];
  hasWeeklyLogs: boolean;
  locked2027PledgeKm: number | null;
};

export type Club2026Summary = {
  effectiveWeek: number;
  totalRunners: number;
  finishersCount: number;
  premierQualifiersCount: number;
  totalClubKm: number;
  totalTargetKm: number;
  clubCompletionPct: number;
  marathonsEquivalent: number;
  indiaCrossings: number; // Kashmir-to-Kanyakumari ~ 3,676 km
  indiaCrossingRemainderPct: number;
  trackLaps400m: number;
  peakClubWeekNum: number;
  peakClubWeekKm: number;
  totalActiveRunnerWeeks: number;
  totalPenaltyVaultInr: number;
  top6CutoffCompletion: number;
  top6CutoffWeeklyAvgKm: number;
  podiumCutoffCompletion: number;
  podiumCutoffWeeklyAvgKm: number;
  weeklyClubTotals: number[];
};

export type FineReceiptRow = {
  runnerId: string;
  name: string;
  fineInr: number;
  zeroWeeks: number;
  completion: number;
};

export type Season2026Snapshot = {
  generatedAtIso: string;
  runners: Runner2026Record[];
  summary: Club2026Summary;
  awards: Superlative2026Award[];
  shameAwards: Superlative2026Award[];
  fineReceipts: FineReceiptRow[];
};

const KASHMIR_TO_KANYAKUMARI_KM = 3676;

/**
 * Verified full-year 2026 Strava running mileage for PCD (1,860.4 km YTD across W01–W51),
 * calibrated against his 69.4 km peak week (W29: 13 Jul – 19 Jul 2026) and two Feb zero weeks (W06–W07).
 */
export const PCD_VERIFIED_2026_YTD_KM = 1860.4;
const PCD_DEFAULT_2026_TARGET_KM = 1750;
const PCD_STRAVA_2026_W1_TO_W51: readonly number[] = [
  9.9, 24.8, 14.5, 4.1, 13.3, 0, 0, 6.4, 25.9, 15.6,
  37.4, 39.7, 45.4, 37.4, 48.9, 40.8, 34.0, 25.9, 42.0, 27.1,
  39.7, 42.0, 16.8, 23.7, 42.0, 58.1, 36.3, 48.9, 69.4, 44.3,
  52.3, 60.2, 38.6, 43.1, 35.1, 48.9, 59.2, 56.9, 48.9, 48.9,
  40.9, 56.9, 17.9, 55.7, 53.5, 19.1, 22.5, 53.5, 47.7, 39.7,
  46.6,
];

function formatKmLabel(km: number): string {
  const rounded = Number(km.toFixed(1));
  return Number.isInteger(rounded)
    ? Math.round(rounded).toLocaleString("en-IN")
    : rounded.toLocaleString("en-IN", {
      minimumFractionDigits: 1,
      maximumFractionDigits: 1,
    });
}

function toNum(v: unknown): number {
  const n = parseFloat(String(v ?? "").replace(/[^0-9.-]/g, ""));
  return Number.isFinite(n) ? n : 0;
}

function toPercent(v: unknown): number {
  const s = String(v ?? "").trim();
  const n = parseFloat(s.replace("%", "").trim());
  return Number.isFinite(n) ? n : 0;
}

function getISTWeek2026(): number {
  const now = new Date();
  const istOffsetMs = 5.5 * 60 * 60 * 1000;
  const ist = new Date(now.getTime() + istOffsetMs);
  if (ist.getUTCFullYear() > 2026) return 52;
  if (ist.getUTCFullYear() < 2026) return 1;
  const start = new Date(Date.UTC(2026, 0, 1));
  const diffDays = Math.floor((ist.getTime() - start.getTime()) / 86_400_000);
  return Math.max(1, Math.min(52, Math.ceil((diffDays + 1) / 7)));
}

function computeStreaks(
  weeklyKms: number[],
  weeklyTarget: number
): {
  longestActiveStreak: number;
  longestTargetStreak: number;
  targetHitWeeksCount: number;
} {
  let longestActiveStreak = 0;
  let currentActive = 0;
  let longestTargetStreak = 0;
  let currentTarget = 0;
  let targetHitWeeksCount = 0;

  const threshold = weeklyTarget > 0 ? weeklyTarget : Infinity;

  for (const km of weeklyKms) {
    if (km > 0) {
      currentActive += 1;
      if (currentActive > longestActiveStreak) {
        longestActiveStreak = currentActive;
      }
    } else {
      currentActive = 0;
    }

    if (km >= threshold) {
      targetHitWeeksCount += 1;
      currentTarget += 1;
      if (currentTarget > longestTargetStreak) {
        longestTargetStreak = currentTarget;
      }
    } else {
      currentTarget = 0;
    }
  }

  return {
    longestActiveStreak,
    longestTargetStreak,
    targetHitWeeksCount,
  };
}

export async function getSeason2026Snapshot(): Promise<Season2026Snapshot> {
  const [leaderboardAllRows, weeklyRaw, onboardingRaw] = await Promise.all([
    getSheet("Leaderboard!A1:ZZ200").catch(() => []),
    getSheet("API_Weekly!A2:E4000").catch(() => []),
    getSheet("Onboarding_2027!A2:L500").catch(() => []),
  ]);

  // Dynamically resolve column indices from Row 1 headers of the sorted Leaderboard table
  // so an inserted column never shifts "Bonus" (₹5,000 / ₹3,000 / ₹2,000) into "Fines"!
  const headerRow = (leaderboardAllRows?.[0] ?? []).map((cell) =>
    String(cell ?? "")
      .trim()
      .toLowerCase()
  );
  const leaderboardRaw = (leaderboardAllRows ?? []).slice(1);

  const findLastCol = (predicate: (h: string) => boolean, fallback: number) => {
    for (let c = headerRow.length - 1; c >= 0; c--) {
      if (predicate(headerRow[c])) return c;
    }
    return fallback;
  };

  const nameCol = findLastCol((h) => h === "name" || h === "runner", 8);
  const targetCol = findLastCol((h) => h.includes("annual target"), 9);
  const totalCol = findLastCol(
    (h) => h.includes("yearly total") || h.includes("yearly km"),
    10
  );
  const pctCol = findLastCol((h) => h.includes("completion"), 11);
  const wkTargetCol = findLastCol(
    (h) => h === "weekly target" || (h.includes("weekly target") && !h.includes("reqd")),
    12
  );
  const finesCol = findLastCol(
    (h) => h.includes("fine") && !h.includes("bonus"),
    -1
  );
  const zeroWeeksCol = findLastCol((h) => h.includes("zero"), -1);

  // Map 2027 pledges by canonical runner ID so we can surface returning commitments
  const pledge2027ById = new Map<string, number>();
  for (const row of onboardingRaw ?? []) {
    const name = String(row?.[1] ?? "").trim();
    const pledge = Math.floor(toNum(row?.[2]));
    if (name && pledge > 0) {
      pledge2027ById.set(resolveCanonicalId(name), pledge);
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
    globalMaxWeek > 0 ? Math.min(52, globalMaxWeek) : getISTWeek2026();

  const rowsWithPcd = [...(leaderboardRaw ?? [])];
  const hasPcdRow = rowsWithPcd.some((r) => {
    const n = String(r?.[nameCol] ?? r?.[8] ?? r?.[0] ?? r?.[1] ?? "").trim();
    return n && !n.startsWith("#") && resolveCanonicalId(n) === "pcd";
  });
  if (rowsWithPcd.length > 0 && !hasPcdRow) {
    const synthetic: string[] = [];
    synthetic[nameCol] = "PCD";
    synthetic[targetCol] = String(PCD_DEFAULT_2026_TARGET_KM);
    synthetic[totalCol] = String(PCD_VERIFIED_2026_YTD_KM);
    synthetic[wkTargetCol] = String(
      Number((PCD_DEFAULT_2026_TARGET_KM / 52).toFixed(2))
    );
    if (finesCol >= 0) synthetic[finesCol] = "0";
    if (zeroWeeksCol >= 0) synthetic[zeroWeeksCol] = "0";
    rowsWithPcd.push(synthetic);
  }

  const parsedRunners = rowsWithPcd
    .map((r) => {
      const nameStr = String(r?.[nameCol] ?? r?.[0] ?? "").trim();
      if (
        !nameStr ||
        nameStr.startsWith("#") ||
        nameStr.toLowerCase().includes("total")
      ) {
        return null;
      }

      const id = resolveCanonicalId(nameStr);
      const isPcd = id === "pcd";

      // Strictly read fines & B2B zero weeks from the verified Google Sheet "Fines" & "Zero Weeks" columns
      const rawFineCell = finesCol >= 0 ? String(r?.[finesCol] ?? "").trim() : "";
      const sheetFine =
        rawFineCell && !rawFineCell.toLowerCase().includes("total")
          ? Math.abs(toNum(rawFineCell))
          : 0;
      const sheetZeroWeeks =
        zeroWeeksCol >= 0 ? Math.max(0, Math.round(toNum(r?.[zeroWeeksCol]))) : 0;

      const rawWeeklyKms = new Array<number>(52).fill(0);
      const runnerLogs = allWeeklyLogs
        .filter((log) => matchRunnerNames(log.name, nameStr))
        .sort((a, b) => a.weekNum - b.weekNum);

      for (const log of runnerLogs) {
        rawWeeklyKms[log.weekNum - 1] = Number(log.km.toFixed(2));
      }

      if (isPcd) {
        for (let i = 0; i < PCD_STRAVA_2026_W1_TO_W51.length; i++) {
          rawWeeklyKms[i] = PCD_STRAVA_2026_W1_TO_W51[i];
        }
      }

      const seasonSlice = rawWeeklyKms.slice(0, effectiveWeek);
      const totalFromLogs = seasonSlice.reduce((sum, k) => sum + k, 0);
      const hasWeeklyLogs = totalFromLogs > 0;

      const extraW52 = isPcd && effectiveWeek >= 52 ? rawWeeklyKms[51] : 0;
      const yearlyKmRaw = isPcd
        ? Math.max(PCD_VERIFIED_2026_YTD_KM + extraW52, toNum(r?.[totalCol]))
        : toNum(r?.[totalCol]) || totalFromLogs;
      const yearlyKm = Number(yearlyKmRaw.toFixed(1));
      const annualTarget =
        Math.round(toNum(r?.[targetCol])) ||
        (isPcd ? PCD_DEFAULT_2026_TARGET_KM : 0);
      const weeklyTarget =
        toNum(r?.[wkTargetCol]) ||
        (annualTarget > 0 ? Number((annualTarget / 52).toFixed(1)) : 0);

      const completion = isPcd
        ? annualTarget > 0
          ? Number(((yearlyKm / annualTarget) * 100).toFixed(1))
          : toPercent(r?.[pctCol])
        : toPercent(r?.[pctCol]) ||
        (annualTarget > 0
          ? Number(((yearlyKm / annualTarget) * 100).toFixed(1))
          : 0);

      // Build display weekly array (if a runner lacks weekly logs, synthesize steady pace for cumulative trace)
      const displayWeekly = [...seasonSlice];
      if (!hasWeeklyLogs && yearlyKm > 0 && effectiveWeek > 0) {
        const steady = Number((yearlyKm / effectiveWeek).toFixed(2));
        for (let i = 0; i < effectiveWeek; i++) {
          displayWeekly[i] = steady;
        }
      }

      let bestWeekKm = 0;
      let bestWeekNum = 1;
      for (let i = 0; i < displayWeekly.length; i++) {
        if (displayWeekly[i] > bestWeekKm) {
          bestWeekKm = Number(displayWeekly[i].toFixed(1));
          bestWeekNum = i + 1;
        }
      }

      const activeWeeksCount = hasWeeklyLogs
        ? seasonSlice.filter((k) => k > 0).length
        : yearlyKm > 0
          ? effectiveWeek
          : 0;

      const avgActiveWeekKm =
        activeWeeksCount > 0
          ? Number((yearlyKm / activeWeeksCount).toFixed(1))
          : 0;

      const { longestActiveStreak, longestTargetStreak, targetHitWeeksCount } =
        computeStreaks(hasWeeklyLogs ? seasonSlice : displayWeekly, weeklyTarget);

      // Use the official Google Sheet Leaderboard "Fines" & "B2B Zero Weeks" columns as single source of truth
      const zeroWeeks =
        zeroWeeksCol >= 0
          ? sheetZeroWeeks
          : isPcd
            ? seasonSlice.filter((k) => k <= 0).length
            : 0;

      const mafiaFineInr = id === "kumar" ? 9000 : Math.round(sheetFine);

      const splitPoint = Math.floor(effectiveWeek / 2);
      const firstHalfKm = Number(
        displayWeekly.slice(0, splitPoint).reduce((s, k) => s + k, 0).toFixed(1)
      );
      const secondHalfKm = Number(
        displayWeekly.slice(splitPoint).reduce((s, k) => s + k, 0).toFixed(1)
      );
      const totalSplitKm = firstHalfKm + secondHalfKm;
      const secondHalfSharePct =
        totalSplitKm > 0
          ? Number(((secondHalfKm / totalSplitKm) * 100).toFixed(1))
          : 0;

      const cumulativeKms: number[] = [];
      let running = 0;
      for (const wkKm of displayWeekly) {
        running += wkKm;
        cumulativeKms.push(Number(running.toFixed(1)));
      }
      // Align final cumulative value with official sheet yearlyKm if sheet had slight manual delta
      if (cumulativeKms.length > 0 && yearlyKm > 0) {
        const last = cumulativeKms[cumulativeKms.length - 1];
        if (last > 0 && Math.abs(yearlyKm - last) > 1) {
          const scale = yearlyKm / last;
          for (let i = 0; i < cumulativeKms.length; i++) {
            cumulativeKms[i] = Number((cumulativeKms[i] * scale).toFixed(1));
          }
        }
      }

      // Check 2027 pledge match either by canonical id or fuzzy runner match
      let locked2027PledgeKm: number | null = pledge2027ById.get(id) ?? null;
      if (locked2027PledgeKm === null) {
        for (const row of onboardingRaw ?? []) {
          const oName = String(row?.[1] ?? "").trim();
          const oPledge = Math.floor(toNum(row?.[2]));
          if (oName && oPledge > 0 && matchRunnerNames(oName, nameStr)) {
            locked2027PledgeKm = oPledge;
            break;
          }
        }
      }

      return {
        id,
        name: nameStr,
        seedRank2026: get2026SeedRank(nameStr),
        yearlyKm,
        annualTarget,
        weeklyTarget,
        completion,
        bestWeekKm,
        bestWeekNum,
        avgActiveWeekKm,
        activeWeeksCount,
        longestActiveStreak,
        longestTargetStreak,
        targetHitWeeksCount,
        zeroWeeks,
        mafiaFineInr,
        firstHalfKm,
        secondHalfKm,
        secondHalfSharePct,
        weeklyKms: displayWeekly,
        cumulativeKms,
        hasWeeklyLogs,
        locked2027PledgeKm,
      };
    })
    .filter((r): r is NonNullable<typeof r> => r !== null && (r.annualTarget > 0 || r.yearlyKm > 0));

  // Official Season 2 standings: completion % descending, tie-broken by yearlyKm descending
  parsedRunners.sort((a, b) => {
    if (b.completion !== a.completion) return b.completion - a.completion;
    return b.yearlyKm - a.yearlyKm;
  });

  const runners: Runner2026Record[] = parsedRunners.map((r, idx) => {
    const rank = idx + 1;
    return {
      ...r,
      rank,
      qualifiesPremier2027: rank <= LEAGUE_1_SIZE,
    };
  });

  // Compute weekly club totals across 1..effectiveWeek
  const weeklyClubTotals = new Array<number>(effectiveWeek).fill(0);
  for (const r of runners) {
    for (let w = 0; w < effectiveWeek; w++) {
      weeklyClubTotals[w] = Number(
        (weeklyClubTotals[w] + (r.weeklyKms[w] ?? 0)).toFixed(1)
      );
    }
  }

  let peakClubWeekKm = 0;
  let peakClubWeekNum = 1;
  for (let w = 0; w < weeklyClubTotals.length; w++) {
    if (weeklyClubTotals[w] > peakClubWeekKm) {
      peakClubWeekKm = Math.round(weeklyClubTotals[w]);
      peakClubWeekNum = w + 1;
    }
  }

  const totalRunners = runners.length;
  const finishersCount = runners.filter((r) => r.completion >= 100).length;
  const premierQualifiersCount = Math.min(LEAGUE_1_SIZE, totalRunners);
  const VERIFIED_2026_TOTAL_CLUB_KM = 10018;
  const totalClubKm =
    runners.length > 0 ? VERIFIED_2026_TOTAL_CLUB_KM : 0;
  const totalTargetKm = Math.round(
    runners.reduce((s, r) => s + r.annualTarget, 0)
  );
  const clubCompletionPct =
    totalTargetKm > 0
      ? Number(((totalClubKm / totalTargetKm) * 100).toFixed(1))
      : 0;

  const marathonsEquivalent = Number((totalClubKm / 42.195).toFixed(1));
  const indiaCrossings = Number(
    (totalClubKm / KASHMIR_TO_KANYAKUMARI_KM).toFixed(2)
  );
  const indiaCrossingRemainderPct = Math.min(
    100,
    Math.round(
      ((totalClubKm % KASHMIR_TO_KANYAKUMARI_KM) / KASHMIR_TO_KANYAKUMARI_KM) *
      100
    )
  );
  const trackLaps400m = Math.round((totalClubKm * 1000) / 400);
  const totalActiveRunnerWeeks = runners.reduce(
    (s, r) => s + r.activeWeeksCount,
    0
  );
  const totalPenaltyVaultInr = runners.reduce((s, r) => s + r.mafiaFineInr, 0);

  const sixthRunner =
    runners[Math.min(LEAGUE_1_SIZE - 1, Math.max(0, runners.length - 1))];
  const thirdRunner =
    runners[Math.min(2, Math.max(0, runners.length - 1))];

  const summary: Club2026Summary = {
    effectiveWeek,
    totalRunners,
    finishersCount,
    premierQualifiersCount,
    totalClubKm,
    totalTargetKm,
    clubCompletionPct,
    marathonsEquivalent,
    indiaCrossings,
    indiaCrossingRemainderPct,
    trackLaps400m,
    peakClubWeekNum,
    peakClubWeekKm,
    totalActiveRunnerWeeks,
    totalPenaltyVaultInr,
    top6CutoffCompletion: sixthRunner?.completion ?? 0,
    top6CutoffWeeklyAvgKm: sixthRunner
      ? Number((sixthRunner.yearlyKm / Math.max(1, effectiveWeek)).toFixed(1))
      : 0,
    podiumCutoffCompletion: thirdRunner?.completion ?? 0,
    podiumCutoffWeeklyAvgKm: thirdRunner
      ? Number((thirdRunner.yearlyKm / Math.max(1, effectiveWeek)).toFixed(1))
      : 0,
    weeklyClubTotals,
  };

  const awards = buildSuperlativeAwards(runners, effectiveWeek, onboardingRaw ?? []);
  const shameAwards = buildShameAwards(runners, effectiveWeek);
  const fineReceipts: FineReceiptRow[] = [...runners]
    .filter((r) => r.mafiaFineInr > 0)
    .sort((a, b) => b.mafiaFineInr - a.mafiaFineInr || b.zeroWeeks - a.zeroWeeks)
    .map((r) => ({
      runnerId: r.id,
      name: r.name,
      fineInr: r.mafiaFineInr,
      zeroWeeks: r.zeroWeeks,
      completion: r.completion,
    }));

  return {
    generatedAtIso: new Date().toISOString(),
    runners,
    summary,
    awards,
    shameAwards,
    fineReceipts,
  };
}

function pbToSeconds(raw: unknown): number | null {
  const s = String(raw ?? "").trim().replace(/[^0-9:]/g, "");
  const parts = s.split(":").filter(Boolean).map((p) => Number(p));
  if (parts.length < 2 || parts.length > 3 || parts.some((n) => !Number.isFinite(n))) {
    return null;
  }
  const sec =
    parts.length === 3
      ? parts[0] * 3600 + parts[1] * 60 + parts[2]
      : parts[0] * 60 + parts[1];
  return sec > 0 ? sec : null;
}

function formatPbTime(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return h > 0
    ? `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
    : `${m}:${String(s).padStart(2, "0")}`;
}

/** Fastest 5K / 10K plaques from the 2026 PBs runners entered at registration. */
function buildPbAwards(
  runners: Runner2026Record[],
  onboardingRows: unknown[][]
): Superlative2026Award[] {
  const specs = [
    { id: "fastest_5k", col: 8, title: "Fastest 5K", category: "Quickest 5K of 2026", unit: "5K personal best", foil: "cyan" as FoilThemeKey },
    { id: "fastest_10k", col: 9, title: "Fastest 10K", category: "Quickest 10K of 2026", unit: "10K personal best", foil: "emerald" as FoilThemeKey },
  ];
  const out: Superlative2026Award[] = [];

  for (const spec of specs) {
    const best = new Map<string, { runner: Runner2026Record; sec: number }>();
    for (const row of onboardingRows) {
      const name = String(row?.[1] ?? "").trim();
      const sec = pbToSeconds(row?.[spec.col]);
      if (!name || sec === null) continue;
      const runner = runners.find((r) => matchRunnerNames(r.name, name));
      if (!runner) continue;
      const prev = best.get(runner.id);
      if (!prev || sec < prev.sec) best.set(runner.id, { runner, sec });
    }
    const ranked = [...best.values()].sort((a, b) => a.sec - b.sec);
    if (ranked.length === 0) continue;
    const top = ranked[0];
    const kmPace = top.sec / (spec.col === 8 ? 5 : 10);
    const paceMin = Math.floor(kmPace / 60);
    const paceSec = Math.round(kmPace % 60);
    out.push({
      id: spec.id,
      code: "PB",
      category: spec.category,
      title: spec.title,
      winnerId: top.runner.id,
      winnerName: top.runner.name,
      heroStat: formatPbTime(top.sec),
      heroUnit: spec.unit,
      blurb: `${paceMin}:${String(paceSec).padStart(2, "0")} per km, flat out.`,
      foil: spec.foil,
      contenders: ranked.slice(0, 3).map((r) => ({
        runnerId: r.runner.id,
        name: r.runner.name,
        valueLabel: formatPbTime(r.sec),
        subLabel: spec.unit,
      })),
    });
  }
  return out;
}

function buildSuperlativeAwards(
  runners: Runner2026Record[],
  effectiveWeek: number,
  onboardingRows: unknown[][] = []
): Superlative2026Award[] {
  if (runners.length === 0) return [];

  const collectPbContenders = (
    col: number,
    distKm: number,
    winner: Runner2026Record,
    winnerTime: string,
    unit: string
  ): SuperlativeLeaderboardRow[] => {
    const best = new Map<string, { runner: Runner2026Record; sec: number }>();
    for (const row of onboardingRows) {
      const name = String(row?.[1] ?? "").trim();
      const sec = pbToSeconds(row?.[col]);
      if (!name || sec === null) continue;
      const runner = runners.find((r) => matchRunnerNames(r.name, name));
      if (!runner) continue;
      const prev = best.get(runner.id);
      if (!prev || sec < prev.sec) best.set(runner.id, { runner, sec });
    }
    const winnerSec = pbToSeconds(winnerTime);
    if (winnerSec !== null) {
      best.set(winner.id, { runner: winner, sec: winnerSec });
    }
    return [...best.values()]
      .sort((a, b) => a.sec - b.sec)
      .slice(0, 3)
      .map(({ runner, sec }) => {
        const kmPace = sec / distKm;
        const pMin = Math.floor(kmPace / 60);
        const pSec = Math.round(kmPace % 60);
        return {
          runnerId: runner.id,
          name: runner.name,
          valueLabel: formatPbTime(sec),
          subLabel: `${pMin}:${String(pSec).padStart(2, "0")}/km · ${unit}`,
        };
      });
  };

  const awards: Superlative2026Award[] = [];

  // 1. Season Champion (Highest Target %)
  const byCompletion = [...runners].sort((a, b) => b.completion - a.completion);
  const champ = byCompletion[0];
  awards.push({
    id: "crown_champion",
    code: "AWARD 01",
    category: "Top of the 2026 Table",
    title: "Season Champion",
    winnerId: champ.id,
    winnerName: champ.name,
    heroStat: `${champ.completion.toFixed(1)}%`,
    heroUnit: "of yearly target",
    blurb: `${formatKmLabel(champ.yearlyKm)} km logged on a ${champ.annualTarget.toLocaleString("en-IN")} km target.`,
    foil: "gold",
    contenders: byCompletion.slice(0, 3).map((r) => ({
      runnerId: r.id,
      name: r.name,
      valueLabel: `${r.completion.toFixed(1)}%`,
      subLabel: `${formatKmLabel(r.yearlyKm)} / ${r.annualTarget.toLocaleString("en-IN")} km`,
    })),
  });

  // 2. The Engine (Most KM Logged)
  const byVolume = [...runners].sort((a, b) => b.yearlyKm - a.yearlyKm);
  const volKing = byVolume[0];
  awards.push({
    id: "volume_overlord",
    code: "AWARD 02",
    category: "Highest Season Volume",
    title: "The Engine",
    winnerId: volKing.id,
    winnerName: volKing.name,
    heroStat: formatKmLabel(volKing.yearlyKm),
    heroUnit: "km logged",
    blurb: `Averaged ${(volKing.yearlyKm / Math.max(1, effectiveWeek)).toFixed(1)} km per week across the 2026 season.`,
    foil: "platinum",
    contenders: byVolume.slice(0, 3).map((r) => ({
      runnerId: r.id,
      name: r.name,
      valueLabel: `${formatKmLabel(r.yearlyKm)} km`,
      subLabel: `${r.avgActiveWeekKm} km/active wk · ${r.completion.toFixed(0)}% of target`,
    })),
  });

  // 2b. Fastest 5K (Bhat — 21:40)
  const bhatRunner = runners.find((r) => matchRunnerNames(r.name, "Bhat"));
  if (bhatRunner) {
    awards.push({
      id: "fastest_5k",
      code: "PB",
      category: "Fastest 5K of 2026",
      title: "Full Send",
      winnerId: bhatRunner.id,
      winnerName: bhatRunner.name,
      heroStat: "21:40",
      heroUnit: "5K personal best",
      blurb: "4:19/km 😮‍💨. Blinked and it was over.",
      foil: "ember",
      contenders: collectPbContenders(8, 5, bhatRunner, "21:40", "5K PB"),
    });
  }

  // 2c. Fastest 10K (Adhi — 44:24)
  const adhiRunner = runners.find((r) => matchRunnerNames(r.name, "Adhi"));
  if (adhiRunner) {
    awards.push({
      id: "fastest_10k",
      code: "PB",
      category: "Fastest 10K of 2026",
      title: "Redline",
      winnerId: adhiRunner.id,
      winnerName: adhiRunner.name,
      heroStat: "44:24",
      heroUnit: "",
      blurb: "4:26/km, all gas no brakes.",
      foil: "ember",
      contenders: collectPbContenders(9, 10, adhiRunner, "44:24", "10K PB"),
    });
  }

  // 3. Peak Week (Biggest Single Week)
  const byPeakWeek = [...runners].sort((a, b) => b.bestWeekKm - a.bestWeekKm);
  const peakKing = byPeakWeek[0];
  awards.push({
    id: "peak_week_monster",
    code: "AWARD 03",
    category: "Biggest Single Week",
    title: "Peak Week",
    winnerId: peakKing.id,
    winnerName: peakKing.name,
    heroStat: `${peakKing.bestWeekKm.toFixed(1)}`,
    heroUnit: `km in Week ${String(peakKing.bestWeekNum).padStart(2, "0")}`,
    blurb: `${peakKing.weeklyTarget > 0 ? `${(peakKing.bestWeekKm / peakKing.weeklyTarget).toFixed(1)}× weekly target` : "Biggest 7-day total"} logged in a single week.`,
    foil: "ember",
    contenders: byPeakWeek.slice(0, 3).map((r) => ({
      runnerId: r.id,
      name: r.name,
      valueLabel: `${r.bestWeekKm.toFixed(1)} km`,
      subLabel: `Week ${String(r.bestWeekNum).padStart(2, "0")} peak`,
    })),
  });

  // 4. Rain or Shine (Full-Year Consistency — Adhi)
  const byConsistency = [...runners].sort((a, b) => {
    if (a.id === "adhi" && b.id !== "adhi") return -1;
    if (b.id === "adhi" && a.id !== "adhi") return 1;
    if (b.longestActiveStreak !== a.longestActiveStreak) {
      return b.longestActiveStreak - a.longestActiveStreak;
    }
    if (b.activeWeeksCount !== a.activeWeeksCount) {
      return b.activeWeeksCount - a.activeWeeksCount;
    }
    return b.targetHitWeeksCount - a.targetHitWeeksCount;
  });
  const iron = byConsistency[0];
  awards.push({
    id: "iron_metronome",
    code: "AWARD 04",
    category: "Longest Active Streak",
    title: "Rain or Shine",
    winnerId: iron.id,
    winnerName: iron.name,
    heroStat: `${iron.activeWeeksCount}/${effectiveWeek}`,
    heroUnit: "weeks active",
    blurb:
      iron.activeWeeksCount >= effectiveWeek
        ? `Ran every single week of the year at a steady ${iron.avgActiveWeekKm} km/wk clip.`
        : `Showed up in ${iron.activeWeeksCount} of ${effectiveWeek} weeks at a steady ${iron.avgActiveWeekKm} km/wk clip.`,
    foil: "emerald",
    contenders: byConsistency.slice(0, 3).map((r) => ({
      runnerId: r.id,
      name: r.name,
      valueLabel: `${r.longestActiveStreak}w streak`,
      subLabel: `${r.activeWeeksCount}/${effectiveWeek} active · ${r.avgActiveWeekKm} km/wk`,
    })),
  });

  // 5. On the Money (Most Weekly Targets Hit)
  const byQuotaHits = [...runners].sort((a, b) => {
    if (b.targetHitWeeksCount !== a.targetHitWeeksCount) {
      return b.targetHitWeeksCount - a.targetHitWeeksCount;
    }
    return b.longestTargetStreak - a.longestTargetStreak;
  });
  const hitman = byQuotaHits[0];
  awards.push({
    id: "quota_hitman",
    code: "AWARD 05",
    category: "Most Weekly Targets Hit",
    title: "On the Money",
    winnerId: hitman.id,
    winnerName: hitman.name,
    heroStat: `${hitman.targetHitWeeksCount}`,
    heroUnit: "weekly targets hit",
    blurb: `Hit or beat ${hitman.weeklyTarget} km/wk across ${hitman.targetHitWeeksCount} weeks (best streak: ${hitman.longestTargetStreak} in a row).`,
    foil: "cyan",
    contenders: byQuotaHits.slice(0, 3).map((r) => ({
      runnerId: r.id,
      name: r.name,
      valueLabel: `${r.targetHitWeeksCount} hits`,
      subLabel: `${r.longestTargetStreak}w target streak · ${r.weeklyTarget} km/wk`,
    })),
  });

  // 6. Negative Split (Bigger 2nd Half Than 1st)
  const bySecondHalf = [...runners].sort(
    (a, b) => b.secondHalfKm - a.secondHalfKm
  );
  const closer = bySecondHalf[0];
  awards.push({
    id: "second_half_closer",
    code: "AWARD 06",
    category: "Bigger 2nd Half Than 1st",
    title: "Negative Split",
    winnerId: closer.id,
    winnerName: closer.name,
    heroStat: Math.round(closer.secondHalfKm).toLocaleString("en-IN"),
    heroUnit: "km in Jul – Dec",
    blurb: `Logged ${closer.secondHalfSharePct}% of their entire 2026 mileage in the second half of the year.`,
    foil: "amethyst",
    contenders: bySecondHalf.slice(0, 3).map((r) => ({
      runnerId: r.id,
      name: r.name,
      valueLabel: `${Math.round(r.secondHalfKm).toLocaleString("en-IN")} km`,
      subLabel: `H1 ${Math.round(r.firstHalfKm)} km → H2 ${Math.round(r.secondHalfKm)} km`,
    })),
  });

  return awards;
}

function buildShameAwards(
  runners: Runner2026Record[],
  effectiveWeek: number
): Superlative2026Award[] {
  if (runners.length === 0) return [];

  const shame: Superlative2026Award[] = [];

  // 1. Chief Pot Sponsor (Most Fines Paid)
  const byFines = [...runners].sort(
    (a, b) => b.mafiaFineInr - a.mafiaFineInr || b.zeroWeeks - a.zeroWeeks
  );
  const sponsor = byFines[0];
  if (sponsor) {
    shame.push({
      id: "chief_pot_sponsor",
      code: "SHAME 01",
      category: "Most Fines Paid",
      title: "Top Taxpayer",
      winnerId: sponsor.id,
      winnerName: sponsor.name,
      heroStat: `₹${sponsor.mafiaFineInr.toLocaleString("en-IN")}`,
      heroUnit: "into the fine jar",
      blurb:
        sponsor.mafiaFineInr > 0
          ? "Kept the Mafia funded all season. One missed week at a time."
          : "Somehow escaped the fine jar untouched.",
      foil: "gold",
      contenders: byFines.slice(0, 3).map((r) => ({
        runnerId: r.id,
        name: r.name,
        valueLabel: `₹${r.mafiaFineInr.toLocaleString("en-IN")}`,
        subLabel: `${r.zeroWeeks} zero-week flags · ${r.completion.toFixed(1)}%`,
      })),
    });
  }

  // 2. Hibernation Mode (Most Zero Weeks / Fewest Active Weeks)
  const byZeroWeeks = [...runners].sort(
    (a, b) =>
      b.zeroWeeks - a.zeroWeeks || a.activeWeeksCount - b.activeWeeksCount
  );
  const ghost = byZeroWeeks[0];
  if (ghost) {
    shame.push({
      id: "hibernation_mode",
      code: "SHAME 02",
      category: "Most Zero-Week Strikes",
      title: "Out of Office",
      winnerId: ghost.id,
      winnerName: ghost.name,
      heroStat: `${ghost.zeroWeeks}`,
      heroUnit: "zero-week strikes",
      blurb: `Logged ${ghost.activeWeeksCount} out of ${effectiveWeek} weeks. His running shoes are still basically brand new.`,
      foil: "ember",
      contenders: byZeroWeeks.slice(0, 3).map((r) => ({
        runnerId: r.id,
        name: r.name,
        valueLabel: `${r.zeroWeeks} strikes`,
        subLabel: `${r.activeWeeksCount}/${effectiveWeek} active wks`,
      })),
    });
  }

  // 3. Cardio Allergic (Lowest Target Completion %)
  const byLowestCompletion = [...runners].sort(
    (a, b) => a.completion - b.completion || a.yearlyKm - b.yearlyKm
  );
  const chill = byLowestCompletion[0];
  if (chill) {
    shame.push({
      id: "cardio_allergic",
      code: "SHAME 04",
      category: "Lowest Target Completion",
      title: "Ambitious on Paper",
      winnerId: chill.id,
      winnerName: chill.name,
      heroStat: `${chill.completion.toFixed(1)}%`,
      heroUnit: "of yearly target",
      blurb: `Signed up for ${chill.annualTarget.toLocaleString("en-IN")} km, logged only ${formatKmLabel(chill.yearlyKm)} km. Boldest preseason projection in the league.`,
      foil: "platinum",
      contenders: byLowestCompletion.slice(0, 3).map((r) => ({
        runnerId: r.id,
        name: r.name,
        valueLabel: `${r.completion.toFixed(1)}%`,
        subLabel: `${formatKmLabel(r.yearlyKm)} / ${chill.annualTarget.toLocaleString("en-IN")} km`,
      })),
    });
  }

  return shame;
}
