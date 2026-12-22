import { getSheet } from "@/lib/sheets";
import { getRegistrationStatus, LEAGUE_1_SIZE, POT_SHARE } from "@/lib/registration";
import {
  assignOpeningTiers,
  matchRunnerNames,
  resolveCanonicalId,
  type LeagueTier,
} from "@/lib/league2027";
import { PCD_VERIFIED_2026_YTD_KM } from "@/lib/snapshot2026";

export type WaitingRoomEntrant = {
  entryNo: number;
  timestamp: string;
  name: string;
  pledgeKm: number;
  weeklyTarget: number;
  monthlyTarget: number;
  paymentStatus: string;
  pb5k: string | null;
  pb10k: string | null;
  isVet: boolean;
  km2026: number | null;
  target2026: number | null;
  seed2026: number | null;
  openingTier: LeagueTier;
};

export type WaitingRoomSummary = {
  entrants: WaitingRoomEntrant[];
  totalEntrants: number;
  vetCount: number;
  rookieCount: number;
  league1Count: number;
  league1Capacity: number;
  subLeagueCount: number;
  totalPotInr: number;
  totalPledgedKm: number;
  avgPledgeKm: number;
};

function toNum(v: unknown): number {
  const n = parseFloat(String(v ?? "").replace(/[^0-9.-]/g, ""));
  return Number.isFinite(n) ? n : 0;
}

export async function getWaitingRoomData(): Promise<WaitingRoomSummary> {
  const [onboardingRows, leaderboardRows] = await Promise.all([
    getSheet("Onboarding_2027!A2:L500", { bypassCache: true }).catch(() => []),
    getSheet("Leaderboard!A2:P200").catch(() => []),
  ]);

  // Extract 2026 veterans from the main Leaderboard tab
  const vets2026: { name: string; targetKm: number; loggedKm: number }[] = [];
  for (const r of leaderboardRows ?? []) {
    const nameStr = String(r?.[8] ?? r?.[0] ?? "").trim();
    if (!nameStr) continue;
    const isPcd = resolveCanonicalId(nameStr) === "pcd";
    const targetKm = toNum(r?.[9] ?? r?.[5]) || (isPcd ? 1750 : 0);
    const rawLoggedKm = toNum(r?.[10] ?? r?.[1]);
    const loggedKm = isPcd
      ? Math.max(rawLoggedKm, PCD_VERIFIED_2026_YTD_KM)
      : rawLoggedKm;
    vets2026.push({ name: nameStr, targetKm, loggedKm });
  }

  const baseEntrants: Omit<WaitingRoomEntrant, "seed2026" | "openingTier">[] = [];
  const rawRows = onboardingRows ?? [];

  for (let i = 0; i < rawRows.length; i++) {
    const row = rawRows[i];
    const name = String(row?.[1] ?? "").trim();
    const pledgeKm = Math.floor(toNum(row?.[2]));
    if (!name || pledgeKm <= 0) continue;

    const weeklyTarget = toNum(row?.[3]) || Number((pledgeKm / 52).toFixed(1));
    const monthlyTarget = toNum(row?.[4]) || Number((pledgeKm / 12).toFixed(1));
    const paymentStatus = String(row?.[7] ?? "PENDING_VERIFICATION").trim();
    const pb5k = String(row?.[8] ?? "").trim() || null;
    const pb10k = String(row?.[9] ?? "").trim() || null;
    const categoryRaw = String(row?.[10] ?? "").trim().toLowerCase();

    const matchedVet = vets2026.find((v) => matchRunnerNames(v.name, name));
    const isVet = categoryRaw === "veteran" || (categoryRaw === "" && Boolean(matchedVet));

    baseEntrants.push({
      entryNo: i + 1,
      timestamp: String(row?.[0] ?? "").trim(),
      name,
      pledgeKm,
      weeklyTarget,
      monthlyTarget,
      paymentStatus,
      pb5k,
      pb10k,
      isVet,
      km2026: matchedVet ? Math.round(matchedVet.loggedKm) : null,
      target2026: matchedVet && matchedVet.targetKm > 0 ? Math.round(matchedVet.targetKm) : null,
    });
  }

  const isClosed = getRegistrationStatus() === "closed";
  const entrants: WaitingRoomEntrant[] = assignOpeningTiers(baseEntrants, {
    finalizeCallups: isClosed,
  });

  const totalEntrants = entrants.length;
  const vetCount = entrants.filter((e) => e.isVet).length;
  const rookieCount = totalEntrants - vetCount;
  const league1Count = entrants.filter((e) => e.openingTier === "LEAGUE_1").length;
  const subLeagueCount = totalEntrants - league1Count;
  const totalPotInr = totalEntrants * POT_SHARE;
  const totalPledgedKm = entrants.reduce((sum, e) => sum + e.pledgeKm, 0);
  const avgPledgeKm = totalEntrants > 0 ? Math.round(totalPledgedKm / totalEntrants) : 0;

  return {
    entrants,
    totalEntrants,
    vetCount,
    rookieCount,
    league1Count,
    league1Capacity: LEAGUE_1_SIZE,
    subLeagueCount,
    totalPotInr,
    totalPledgedKm,
    avgPledgeKm,
  };
}
