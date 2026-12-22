import { getSheet } from "@/lib/sheets";
import { LEAGUE_1_SIZE } from "@/lib/registration";
import {
  countZeroWeekFineIncidents,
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
  syndicateTier: "Godfather" | "Underboss" | "Area Don" | "Soldier" | "Associate";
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

export type Season2026Snapshot = {
  generatedAtIso: string;
  runners: Runner2026Record[];
  summary: Club2026Summary;
  awards: Superlative2026Award[];
};

const KASHMIR_TO_KANYAKUMARI_KM = 3676;

function toNum(v: unknown): number {
  const n = parseFloat(String(v ?? "").replace(/[^0-9.-]/g, ""));
  return Number.isFinite(n) ? n : 0;
}

function toPercent(v: unknown): number {
  const s = String(v ?? "").trim();
  const n = parseFloat(s.replace("%", "").trim());
  return Number.isFinite(n) ? n : 0;
}

function getSyndicateTier(
  km: number
): "Godfather" | "Underboss" | "Area Don" | "Soldier" | "Associate" {
  if (km >= 1800) return "Godfather";
  if (km >= 1000) return "Underboss";
  if (km >= 500) return "Area Don";
  if (km >= 250) return "Soldier";
  return "Associate";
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
  const [leaderboardRaw, weeklyRaw, onboardingRaw] = await Promise.all([
    getSheet("Leaderboard!A2:ZZ200").catch(() => []),
    getSheet("API_Weekly!A2:E4000").catch(() => []),
    getSheet("Onboarding_2027!A2:L500").catch(() => []),
  ]);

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

  const parsedRunners = (leaderboardRaw ?? [])
    .map((r) => {
      const nameStr = String(r?.[8] ?? r?.[0] ?? "").trim();
      if (!nameStr) return null;

      const id = resolveCanonicalId(nameStr);
      const isRaja = nameStr.toLowerCase() === "raja";
      const sheetFine = isRaja ? 0 : Math.abs(toNum(r?.[14]));
      const sheetZeroWeeks = toNum(r?.[15]);

      const rawWeeklyKms = new Array<number>(52).fill(0);
      const runnerLogs = allWeeklyLogs
        .filter((log) => matchRunnerNames(log.name, nameStr))
        .sort((a, b) => a.weekNum - b.weekNum);

      for (const log of runnerLogs) {
        rawWeeklyKms[log.weekNum - 1] = Number(log.km.toFixed(2));
      }

      const seasonSlice = rawWeeklyKms.slice(0, effectiveWeek);
      const totalFromLogs = seasonSlice.reduce((sum, k) => sum + k, 0);
      const hasWeeklyLogs = totalFromLogs > 0;

      const yearlyKmRaw = toNum(r?.[10]) || totalFromLogs;
      const yearlyKm = Number(yearlyKmRaw.toFixed(1));
      const annualTarget = Math.round(toNum(r?.[9]));
      const weeklyTarget =
        toNum(r?.[12]) ||
        (annualTarget > 0 ? Number((annualTarget / 52).toFixed(1)) : 0);

      const completion =
        toPercent(r?.[11]) ||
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

      const computedB2B = hasWeeklyLogs
        ? countZeroWeekFineIncidents(rawWeeklyKms, effectiveWeek)
        : { incidents: 0, totalFineInr: 0 };

      const zeroWeeks =
        sheetZeroWeeks > 0
          ? sheetZeroWeeks
          : hasWeeklyLogs
          ? Math.max(0, effectiveWeek - activeWeeksCount)
          : 0;

      const mafiaFineInr = isRaja
        ? 0
        : sheetFine > 0
        ? Math.round(sheetFine)
        : computedB2B.totalFineInr;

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
        syndicateTier: getSyndicateTier(yearlyKm),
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
  const totalClubKm = Math.round(runners.reduce((s, r) => s + r.yearlyKm, 0));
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

  const awards = buildSuperlativeAwards(runners, effectiveWeek);

  return {
    generatedAtIso: new Date().toISOString(),
    runners,
    summary,
    awards,
  };
}

function buildSuperlativeAwards(
  runners: Runner2026Record[],
  effectiveWeek: number
): Superlative2026Award[] {
  if (runners.length === 0) return [];

  const awards: Superlative2026Award[] = [];

  // 1. Season 2 Title Leader (Highest Completion %)
  const byCompletion = [...runners].sort((a, b) => b.completion - a.completion);
  const champ = byCompletion[0];
  awards.push({
    id: "crown_champion",
    code: "HONOUR 01",
    category: "Season Standings Leader",
    title: "The Crown Standard",
    winnerId: champ.id,
    winnerName: champ.name,
    heroStat: `${champ.completion.toFixed(1)}%`,
    heroUnit: "of annual oath",
    blurb: `${Math.round(champ.yearlyKm).toLocaleString("en-IN")} km banked against a ${champ.annualTarget.toLocaleString("en-IN")} km contract.`,
    foil: "gold",
    contenders: byCompletion.slice(0, 3).map((r) => ({
      runnerId: r.id,
      name: r.name,
      valueLabel: `${r.completion.toFixed(1)}%`,
      subLabel: `${Math.round(r.yearlyKm).toLocaleString("en-IN")} / ${r.annualTarget.toLocaleString("en-IN")} km`,
    })),
  });

  // 2. Raw Volume Leader (Most KM Logged)
  const byVolume = [...runners].sort((a, b) => b.yearlyKm - a.yearlyKm);
  const volKing = byVolume[0];
  awards.push({
    id: "volume_overlord",
    code: "HONOUR 02",
    category: "Most Total Distance",
    title: "Mileage Godfather",
    winnerId: volKing.id,
    winnerName: volKing.name,
    heroStat: Math.round(volKing.yearlyKm).toLocaleString("en-IN"),
    heroUnit: "kilometres logged",
    blurb: `Averaged ${(volKing.yearlyKm / Math.max(1, effectiveWeek)).toFixed(1)} km per week across the 2026 season.`,
    foil: "platinum",
    contenders: byVolume.slice(0, 3).map((r) => ({
      runnerId: r.id,
      name: r.name,
      valueLabel: `${Math.round(r.yearlyKm).toLocaleString("en-IN")} km`,
      subLabel: `${r.syndicateTier} · ${r.avgActiveWeekKm} km/active wk`,
    })),
  });

  // 3. Single-Week Record (Peak Week)
  const byPeakWeek = [...runners].sort((a, b) => b.bestWeekKm - a.bestWeekKm);
  const peakKing = byPeakWeek[0];
  awards.push({
    id: "peak_week_monster",
    code: "HONOUR 03",
    category: "Biggest Single Week",
    title: "Redline Week",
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

  // 4. Iron Metronome (Awarded to Adhi for week-in, week-out steady pacing & consistency)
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
    code: "HONOUR 04",
    category: "Week-In, Week-Out Consistency",
    title: "Iron Metronome",
    winnerId: iron.id,
    winnerName: iron.name,
    heroStat: `${iron.longestActiveStreak}`,
    heroUnit: "straight active weeks",
    blurb: `Showed up in ${iron.activeWeeksCount} of ${effectiveWeek} weeks at a steady ${iron.avgActiveWeekKm} km/wk clip.`,
    foil: "emerald",
    contenders: byConsistency.slice(0, 3).map((r) => ({
      runnerId: r.id,
      name: r.name,
      valueLabel: `${r.longestActiveStreak}w streak`,
      subLabel: `${r.activeWeeksCount}/${effectiveWeek} active · ${r.avgActiveWeekKm} km/wk`,
    })),
  });

  // 5. Quota Hitman (Most Weekly Targets Cleared)
  const byQuotaHits = [...runners].sort((a, b) => {
    if (b.targetHitWeeksCount !== a.targetHitWeeksCount) {
      return b.targetHitWeeksCount - a.targetHitWeeksCount;
    }
    return b.longestTargetStreak - a.longestTargetStreak;
  });
  const hitman = byQuotaHits[0];
  awards.push({
    id: "quota_hitman",
    code: "HONOUR 05",
    category: "Weekly Contract Execution",
    title: "Quota Hitman",
    winnerId: hitman.id,
    winnerName: hitman.name,
    heroStat: `${hitman.targetHitWeeksCount}`,
    heroUnit: "weekly quotas cleared",
    blurb: `Hit or beat ${hitman.weeklyTarget} km/wk across ${hitman.targetHitWeeksCount} weeks (best run: ${hitman.longestTargetStreak} in a row).`,
    foil: "cyan",
    contenders: byQuotaHits.slice(0, 3).map((r) => ({
      runnerId: r.id,
      name: r.name,
      valueLabel: `${r.targetHitWeeksCount} hits`,
      subLabel: `${r.longestTargetStreak}w quota streak · ${r.weeklyTarget} km/wk`,
    })),
  });

  // 6. Second-Half Closer (Strongest H2 Volume)
  const bySecondHalf = [...runners].sort(
    (a, b) => b.secondHalfKm - a.secondHalfKm
  );
  const closer = bySecondHalf[0];
  awards.push({
    id: "second_half_closer",
    code: "HONOUR 06",
    category: "Back-Half Acceleration",
    title: "Title Run-In Closer",
    winnerId: closer.id,
    winnerName: closer.name,
    heroStat: Math.round(closer.secondHalfKm).toLocaleString("en-IN"),
    heroUnit: "km in second half",
    blurb: `Dropped ${closer.secondHalfSharePct}% of their entire season mileage after the mid-year turn.`,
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
