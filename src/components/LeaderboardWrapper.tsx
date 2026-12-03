"use client";

import React from "react";
import HubClient from "./HubClient";
import type { EnrichedRunner, LeaderboardGlobalStats } from "@/app/leaderboard/page";
import type { SeasonSimulationResult } from "@/lib/league2027";

interface LeaderboardWrapperProps {
  runners: EnrichedRunner[];
  simulation: SeasonSimulationResult;
  globalStats: LeaderboardGlobalStats;
}

export default function LeaderboardWrapper({
  runners,
  simulation,
  globalStats,
}: LeaderboardWrapperProps) {
  return (
    <HubClient
      runners={runners}
      simulation={simulation}
      globalStats={globalStats}
    />
  );
}
