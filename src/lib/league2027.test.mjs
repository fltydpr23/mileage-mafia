// Run: node --experimental-strip-types --test src/lib/league2027.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import {
  allocateDynamicYearEndPodium,
  assignOpeningTiers,
  countZeroWeekFineIncidents,
  get2026SeedRank,
  getBonusThresholdKm,
  simulateSeason2027,
} from "./league2027.ts";

test("2026 seed rank maps Top 6 and Bottom 6 veterans plus aliases", () => {
  assert.equal(get2026SeedRank("PCD"), 1);
  assert.equal(get2026SeedRank("Parikshit"), 1);
  assert.equal(get2026SeedRank("Adhi"), 6);
  assert.equal(get2026SeedRank("Boba"), 7);
  assert.equal(get2026SeedRank("Kumar"), 12);
  assert.equal(get2026SeedRank("New Rookie"), null);
});

test("Opening tiers reserve League 1 for Top 6 pre-cutoff and auto-callup #7 post-cutoff", () => {
  const partialGrid = [
    { name: "PCD" },
    { name: "Adhi" },
    { name: "Boba" }, // #7 in 2026
    { name: "Rookie One" },
  ];

  const preCutoff = assignOpeningTiers(partialGrid, { finalizeCallups: false });
  assert.equal(preCutoff.find((r) => r.name === "PCD")?.openingTier, "LEAGUE_1");
  assert.equal(preCutoff.find((r) => r.name === "Adhi")?.openingTier, "LEAGUE_1");
  assert.equal(preCutoff.find((r) => r.name === "Boba")?.openingTier, "SUB_LEAGUE");
  assert.equal(preCutoff.find((r) => r.name === "Rookie One")?.openingTier, "SUB_LEAGUE");

  // If only 5 of the 2026 Top 6 sign up by cutoff, #7 Boba gets called up to fill the 6th seat
  const kickoffRoster = [
    { name: "PCD" },
    { name: "Loaf" },
    { name: "SD" },
    { name: "Kushal" },
    { name: "Adhi" },
    { name: "Boba" },
    { name: "Sai" },
    { name: "Rookie One" },
  ];
  const finalized = assignOpeningTiers(kickoffRoster, { finalizeCallups: true });
  assert.equal(finalized.filter((r) => r.openingTier === "LEAGUE_1").length, 6);
  assert.equal(finalized.find((r) => r.name === "Boba")?.openingTier, "LEAGUE_1");
  assert.equal(finalized.find((r) => r.name === "Sai")?.openingTier, "SUB_LEAGUE");
});

test("League 1 enforces the 22 km/wk bonus floor while Sub League uses personal weekly target", () => {
  // 800 km target = 15.4 km/wk
  assert.equal(getBonusThresholdKm(800, "SUB_LEAGUE"), 15.4);
  assert.equal(getBonusThresholdKm(800, "LEAGUE_1"), 22);
  // 1560 km target = 30.0 km/wk (exceeds 22 floor)
  assert.equal(getBonusThresholdKm(1560, "LEAGUE_1"), 30);
});

test("Hybrid Split Points, 1 Auto + 1 Playoff promotion/relegation, ₹250 fines, and Option A Podium work end-to-end", () => {
  const mkWeeks = (regularKm, playoff17Km = 20) => {
    const arr = new Array(52).fill(regularKm);
    arr[16] = playoff17Km; // Week 17 (index 16)
    return arr;
  };

  const runners = [
    // League 1 starters
    { name: "PCD", annualTargetKm: 1750, weeklyKms: mkWeeks(38, 35) },
    { name: "Loaf", annualTargetKm: 1700, weeklyKms: mkWeeks(35, 30) },
    { name: "SD", annualTargetKm: 2100, weeklyKms: mkWeeks(34, 30) },
    { name: "Kushal", annualTargetKm: 1400, weeklyKms: mkWeeks(28, 25) },
    // #5 in L1: Adhi runs 20 km/wk (320 SP), enters Week 17 Playoff and runs 24 km
    { name: "Adhi", annualTargetKm: 2000, weeklyKms: mkWeeks(20, 24) },
    // #6 in L1: Raja runs 16 km/wk on 800 target -> misses 22 km L1 bonus floor -> 256 SP -> Auto Relegated!
    { name: "Raja", annualTargetKm: 800, weeklyKms: mkWeeks(16, 16) },

    // Sub League starters
    // #1 in Sub: Boba runs 20 km/wk on 1040 target (20 km/wk -> hits +10 every week = 320 + 160 = 480 SP) -> Auto Promoted!
    { name: "Boba", annualTargetKm: 1040, weeklyKms: mkWeeks(20, 20) },
    // #2 in Sub: Bhat runs 18 km/wk on 936 target (18 km/wk -> hits +10 = 288 + 160 = 448 SP), runs 31 km in Week 17 Playoff -> Beats Adhi (24 km)!
    { name: "Bhat", annualTargetKm: 936, weeklyKms: mkWeeks(18, 31) },
    { name: "Sai", annualTargetKm: 830, weeklyKms: mkWeeks(12, 12) },
    { name: "Rookie", annualTargetKm: 800, weeklyKms: mkWeeks(10, 10) },
  ];

  // Evaluate at Week 18 (Split 1 completed, Split 2 underway)
  const sim = simulateSeason2027(runners, 18);
  const s1 = sim.splits[0];
  const s2 = sim.splits[1];

  // Verify Raja didn't get cheap +10 bonuses in League 1 (16 km < 22 km floor)
  const rajaS1 = s1.league1.find((r) => r.name === "Raja");
  assert.equal(rajaS1?.bonusWeeksHit, 0);
  assert.equal(rajaS1?.splitPoints, 256);
  assert.equal(rajaS1?.zone, "AUTO_RELEGATE");

  // Verify Boba got +10 bonuses in Sub League (20 km >= 20 km personal target)
  const bobaS1 = s1.subLeague.find((r) => r.name === "Boba");
  assert.equal(bobaS1?.bonusWeeksHit, 16);
  assert.equal(bobaS1?.splitPoints, 480);

  // Verify Week 17 Playoff: Bhat (31 km) beat Adhi (24 km)
  assert.equal(s1.playoff?.defenderName, "Adhi");
  assert.equal(s1.playoff?.challengerName, "Bhat");
  assert.equal(s1.playoff?.challengerPromoted, true);
  assert.deepEqual(s1.relegatedNames, ["Raja", "Adhi"]);
  assert.deepEqual(s1.promotedNames, ["Boba", "Bhat"]);

  // Verify Split 2 tiers, Badges of Shame/Honor, and ₹250 Relegation Fines
  assert.equal(s2.league1.length, 6);
  assert.equal(s2.league1.find((r) => r.name === "Boba")?.badgeEnteringSplit, "PROMOTED");
  assert.equal(s2.league1.find((r) => r.name === "Bhat")?.badgeEnteringSplit, "PROMOTED");
  assert.equal(s2.subLeague.find((r) => r.name === "Raja")?.badgeEnteringSplit, "RELEGATED");
  assert.equal(s2.subLeague.find((r) => r.name === "Adhi")?.badgeEnteringSplit, "RELEGATED");
  assert.equal(sim.relegationFineByRunner["raja"], 250);
  assert.equal(sim.relegationFineByRunner["adhi"], 250);

  // Evaluate at Season End (Week 53): Option A Podium Guardrail excludes Sub League even if someone there had 120% target completion
  const fullYearSim = simulateSeason2027(runners, 53);
  assert.equal(fullYearSim.podiumWinners.length, 3);
  assert.equal(fullYearSim.podiumWinners[0].bonusInr, 5000);
  // Split 1 completed -> Premier League Top 3 earn ₹1,000 / ₹750 / ₹500
  assert.equal(fullYearSim.splits[0].splitPodiumWinners.length, 3);
  assert.deepEqual(
    fullYearSim.splits[0].splitPodiumWinners.map((w) => w.bonusInr),
    [1000, 750, 500]
  );
  assert.equal(fullYearSim.totalSplitPodiumCashInr, 6750);

  // Dynamic Year-End Podium splits remaining Penalty Pool 50% / 30% / 20%
  const dyn = allocateDynamicYearEndPodium(fullYearSim.podiumWinners, 8000);
  assert.deepEqual(
    dyn.map((w) => w.bonusInr),
    [4000, 2400, 1600]
  );
  // Raja has 104% completion (832 / 800 km) down in Sub League, must NOT be on the podium!
  assert.equal(fullYearSim.podiumWinners.some((p) => p.name === "Raja"), false);
});

test("Back-to-back zero week fine counter bills ₹250 per consecutive pair", () => {
  const wks = [10, 0, 0, 12, 0, 15, 0, 0, 0, 0];
  const res = countZeroWeekFineIncidents(wks, 10);
  // Weeks 2-3 (1st pair), Week 5 single zero (no fine), Weeks 7-8 (2nd pair), Weeks 9-10 (3rd pair) = 3 incidents = ₹750
  assert.equal(res.incidents, 3);
  assert.equal(res.totalFineInr, 750);
});
