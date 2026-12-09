import PotClient from "@/components/PotClient";
import { loadSeasonBundle } from "@/lib/seasonData";
import { getServerDataSource } from "@/lib/dataSourceServer";

export const dynamic = "force-dynamic";

export default async function PotPage({
  searchParams,
}: {
  searchParams?: Promise<{ source?: string }>;
}) {
  const sp = searchParams ? await searchParams : undefined;
  const source = await getServerDataSource(sp?.source);
  const bundle = await loadSeasonBundle(source);
  return <PotClient bundle={JSON.parse(JSON.stringify(bundle))} />;
}
