import type { Metadata } from "next";
import Season2026WrappedClient from "@/components/season2026/Season2026WrappedClient";
import { getRegistrationStatus } from "@/lib/registration";
import { getSeason2026Snapshot } from "@/lib/snapshot2026";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "2026 Season Wrapped · Standings & Honours · Mileage Mafia",
  description:
    "Season 2 (2026) final standings, 3D collector foil honours, 52-week cumulative race telemetry, and Premier League qualification cutlines.",
};

export default async function Season2026Page() {
  const snapshot = await getSeason2026Snapshot();
  const status = getRegistrationStatus();

  return (
    <Season2026WrappedClient
      snapshot={snapshot}
      registrationOpen={status !== "closed"}
    />
  );
}
