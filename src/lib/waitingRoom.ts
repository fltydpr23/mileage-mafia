import { getSheet } from "@/lib/sheets";
import { POT_SHARE } from "@/lib/registration";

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
};

export type WaitingRoomSummary = {
  entrants: WaitingRoomEntrant[];
  totalEntrants: number;
  vetCount: number;
  rookieCount: number;
  totalPotInr: number;
  totalPledgedKm: number;
  avgPledgeKm: number;
};

function toNum(v: unknown): number {
  const n = parseFloat(String(v ?? "").replace(/[^0-9.-]/g, ""));
  return Number.isFinite(n) ? n : 0;
}

function norm(v: unknown): string {
  return String(v ?? "")
    .trim()
    .toLowerCase()
    .replace(/[\u200B-\u200D\uFEFF]/g, "");
}

const ALIASES: Record<string, string[]> = {
  pcd: ["pcd", "parikshit", "parikshit d", "p.c.d.", "p.c.d", "p c d", "parikshit choudhary", "pari"],
  boba: ["boba", "boba fett"],
  raja: ["raja", "rajasharavana"],
  sd: ["sd", "shreyas", "shreyas d"],
  loaf: ["loaf", "loafcat"],
};

function normMatch(a: string, b: string): boolean {
  const na = norm(a);
  const nb = norm(b);
  if (!na || !nb) return false;
  if (na === nb) return true;
  for (const list of Object.values(ALIASES)) {
    const nList = list.map(norm);
    if (nList.includes(na) && nList.includes(nb)) return true;
  }
  if (na.length >= 3 && nb.length >= 3) {
    if (na.startsWith(nb) || nb.startsWith(na)) return true;
  }
  return false;
}

export async function getWaitingRoomData(): Promise<WaitingRoomSummary> {
  const [onboardingRows, leaderboardRows] = await Promise.all([
    getSheet("Onboarding_2027!A2:K500").catch(() => []),
    getSheet("Leaderboard!A2:P200").catch(() => []),
  ]);

  // Extract 2026 veterans from the main Leaderboard tab
  const vets2026: { name: string; targetKm: number; loggedKm: number }[] = [];
  for (const r of leaderboardRows ?? []) {
    const nameStr = String(r?.[8] ?? r?.[0] ?? "").trim();
    if (!nameStr) continue;
    const targetKm = toNum(r?.[9] ?? r?.[5]);
    const loggedKm = toNum(r?.[10] ?? r?.[1]);
    vets2026.push({ name: nameStr, targetKm, loggedKm });
  }

  const entrants: WaitingRoomEntrant[] = [];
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

    const matchedVet = vets2026.find((v) => normMatch(v.name, name));
    const isVet = categoryRaw === "veteran" || (categoryRaw === "" && Boolean(matchedVet));

    entrants.push({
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

  const totalEntrants = entrants.length;
  const vetCount = entrants.filter((e) => e.isVet).length;
  const rookieCount = totalEntrants - vetCount;
  const totalPotInr = totalEntrants * POT_SHARE;
  const totalPledgedKm = entrants.reduce((sum, e) => sum + e.pledgeKm, 0);
  const avgPledgeKm = totalEntrants > 0 ? Math.round(totalPledgedKm / totalEntrants) : 0;

  return {
    entrants,
    totalEntrants,
    vetCount,
    rookieCount,
    totalPotInr,
    totalPledgedKm,
    avgPledgeKm,
  };
}

