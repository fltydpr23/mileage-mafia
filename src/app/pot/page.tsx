import PotClient from "@/components/PotClient";
import { loadSeasonBundle } from "@/lib/seasonData";

export const dynamic = "force-dynamic";

export default async function PotPage() {
  const bundle = await loadSeasonBundle();
  return <PotClient bundle={JSON.parse(JSON.stringify(bundle))} />;
}
