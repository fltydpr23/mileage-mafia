import LeaderboardWrapper from "@/components/LeaderboardWrapper";
import { simulateSeason2027, type SeasonSimulationResult } from "@/lib/league2027";
import { getServerDataSource } from "@/lib/dataSourceServer";
import {
  loadSeasonBundle,
  type EnrichedRunner,
  type LeaderboardGlobalStats,
} from "@/lib/seasonData";

export const dynamic = "force-dynamic";

export type { EnrichedRunner, LeaderboardGlobalStats };

const EMPTY_SIMULATION: SeasonSimulationResult = simulateSeason2027([], 1);

export default async function LeaderboardPage({
  searchParams,
}: {
  searchParams?: Promise<{ source?: string }>;
}) {
  const sp = searchParams ? await searchParams : undefined;
  const source = await getServerDataSource(sp?.source);

  try {
    const bundle = await loadSeasonBundle(source);
    return (
      <LeaderboardWrapper
        runners={JSON.parse(JSON.stringify(bundle.runners))}
        simulation={JSON.parse(JSON.stringify(bundle.simulation))}
        globalStats={JSON.parse(JSON.stringify(bundle.globalStats))}
      />
    );
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : String(err);
    console.error("[LeaderboardPage Error]:", message);
    return (
      <LeaderboardWrapper
        runners={[]}
        simulation={EMPTY_SIMULATION}
        globalStats={{
          totalRunners: 0,
          league1Count: 0,
          subLeagueCount: 0,
          currentWeek: 1,
          totalKm: 0,
          totalTargetKm: 0,
          totalPot: 0,
          oathPot: 0,
          penaltyFund: 0,
          zeroKmFinesTotal: 0,
          relegationFinesTotal: 0,
          bountiesEarnedTotal: 0,
          isManual: source === "sheets",
          dataSource: source,
        }}
      />
    );
  }
}
