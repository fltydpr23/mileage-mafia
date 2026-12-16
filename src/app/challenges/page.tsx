import ChallengesClient from "@/components/ChallengesClient";
import { loadSeasonBundle } from "@/lib/seasonData";
import { getServerDataSource } from "@/lib/dataSourceServer";

export const dynamic = "force-dynamic";

export default async function ChallengesPage({
  searchParams,
}: {
  searchParams?: Promise<{ source?: string }>;
}) {
  const sp = searchParams ? await searchParams : undefined;
  const source = await getServerDataSource(sp?.source);
  const bundle = await loadSeasonBundle(source);
  return (
    <ChallengesClient
      challenges={JSON.parse(JSON.stringify(bundle.challenges))}
      reserve={JSON.parse(JSON.stringify(bundle.reserve))}
      currentWeek={bundle.globalStats.currentWeek}
      penaltyFund={bundle.globalStats.penaltyFund}
    />
  );
}
