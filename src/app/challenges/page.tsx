import ChallengesClient from "@/components/ChallengesClient";
import { loadSeasonBundle } from "@/lib/seasonData";

export const dynamic = "force-dynamic";

export default async function ChallengesPage() {
  const bundle = await loadSeasonBundle();
  return (
    <ChallengesClient
      challenges={JSON.parse(JSON.stringify(bundle.challenges))}
      currentWeek={bundle.globalStats.currentWeek}
      penaltyFund={bundle.globalStats.penaltyFund}
    />
  );
}
