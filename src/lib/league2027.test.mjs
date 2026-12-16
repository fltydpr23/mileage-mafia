// Run: node --experimental-strip-types --test src/lib/league2027.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import {
  allocateDynamicYearEndPodium,
  assignOpeningTiers,
  countZeroWeekFineIncidents,
  get2026SeedRank,
  getBonusThresholdKm,
  settleSeasonReserve70_30,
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

test("Both divisions use each runner's personal weekly target (Annual Target ÷ 52)", () => {
  // 800 km target = 15.4 km/wk in both Premier League and Challengers
  assert.equal(getBonusThresholdKm(800, "SUB_LEAGUE"), 15.4);
  assert.equal(getBonusThresholdKm(800, "LEAGUE_1"), 15.4);
  // 1560 km target = 30.0 km/wk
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
    // #6 in L1: Raja runs 14 km/wk in Splits 1-2 (< 15.4/wk personal target -> 0 bonuses = 224 SP -> Auto Relegated!),
    // then surges to 26 km/wk in Split 3 while down in Challengers (944 km = 118% yearly completion)
    {
      name: "Raja",
      annualTargetKm: 800,
      weeklyKms: Array.from({ length: 52 }, (_, i) => (i >= 34 ? 26 : 14)),
    },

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

  // Verify Raja missed +10 bonuses in Split 1 (14 km < 15.4 km personal weekly target)
  const rajaS1 = s1.league1.find((r) => r.name === "Raja");
  assert.equal(rajaS1?.bonusWeeksHit, 0);
  assert.equal(rajaS1?.splitPoints, 224);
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
  // Split 1 Challengers: #1 Boba gets ₹400, #2 Bhat won Playoff (31 vs 24 km) so gets ₹250
  assert.deepEqual(
    fullYearSim.splits[0].challengersSplitWinners.map((w) => ({
      name: w.name,
      bonusInr: w.bonusInr,
      reason: w.reason,
    })),
    [
      { name: "Boba", bonusInr: 400, reason: "AUTO_PROMOTE" },
      { name: "Bhat", bonusInr: 250, reason: "PLAYOFF_WIN" },
    ]
  );
  // Split 2 Challengers: #1 Adhi (320 SP) gets ₹400, #2 Raja (14 km) loses Playoff to Boba (20 km) so #2 gets ₹0!
  assert.deepEqual(
    fullYearSim.splits[1].challengersSplitWinners.map((w) => ({
      name: w.name,
      bonusInr: w.bonusInr,
    })),
    [{ name: "Adhi", bonusInr: 400 }]
  );
  // Total across 3 splits = S1 (2250 + 650) + S2 (2250 + 400) + S3 (2250 + 400, Bhat 18 km < Boba 20 km in Wk 52 Playoff) = 8200
  assert.equal(fullYearSim.totalSplitPodiumCashInr, 8200);

  // Dynamic Year-End Podium splits remaining Penalty Pool 50% / 30% / 20%
  const dyn = allocateDynamicYearEndPodium(fullYearSim.podiumWinners, 8000);
  assert.deepEqual(
    dyn.map((w) => w.bonusInr),
    [4000, 2400, 1600]
  );
  // Raja has 104% completion (832 / 800 km) down in Sub League, must NOT be on the podium!
  assert.equal(fullYearSim.podiumWinners.some((p) => p.name === "Raja"), false);
});

test("70/30 Split Reserve locks >=30% of fines for Year-End Vault and caps low-fine splits at 70%", () => {
  const res = settleSeasonReserve70_30({
    currentWeek: 53,
    // S1 low fines (₹2,000), S2 healthy fines (₹8,000), S3 moderate fines (₹6,000) = ₹16,000 total
    splitFinesInr: { 1: 2000, 2: 8000, 3: 6000 },
    // S1 sticker ₹4,000 (> 70% of 2000 = ₹1,400), S2 sticker ₹4,500 (<= 70% of 8000 = ₹5,600), S3 sticker ₹4,200 (= 70% of 6000)
    splitStickerPayoutsInr: { 1: 4000, 2: 4500, 3: 4200 },
    seasonMilestonesStickerInr: 1100,
  });

  // Split 1 pro-rated to ₹1,400 (scale = 0.35), ₹600 locked in vault
  assert.equal(res.bySplit[1].effectivePayoutsInr, 1400);
  assert.equal(res.bySplit[1].totalToYearEndVaultInr, 600);
  assert.equal(res.bySplit[1].payoutScale, 0.35);

  // Split 2 paid 100% (₹4,500), ₹2,400 reserve + ₹1,100 surplus = ₹3,500 to vault
  assert.equal(res.bySplit[2].effectivePayoutsInr, 4500);
  assert.equal(res.bySplit[2].payoutScale, 1);
  assert.equal(res.bySplit[2].totalToYearEndVaultInr, 3500);

  // Split 3 paid 100% (₹4,200), ₹1,800 to vault
  assert.equal(res.bySplit[3].effectivePayoutsInr, 4200);
  assert.equal(res.bySplit[3].totalToYearEndVaultInr, 1800);

  // Gross vault = 600 + 3500 + 1800 = ₹5,900; minus ₹1,100 milestones = ₹4,800 net Year-End Podium Vault
  assert.equal(res.grossYearEndVaultInr, 5900);
  assert.equal(res.settledMilestonesInr, 1100);
  assert.equal(res.netYearEndVaultInr, 4800);
  // Zero out-of-pocket invariant: total paid + net vault === total fines collected (₹16,000)
  assert.equal(
    res.totalEffectiveSplitPayoutsInr + res.settledMilestonesInr + res.netYearEndVaultInr,
    res.totalFinesCollectedInr
  );
});

test("Back-to-back zero week fine counter bills ₹250 per consecutive pair", () => {
  const wks = [10, 0, 0, 12, 0, 15, 0, 0, 0, 0];
  const res = countZeroWeekFineIncidents(wks, 10);
  // Weeks 2-3 (1st pair), Week 5 single zero (no fine), Weeks 7-8 (2nd pair), Weeks 9-10 (3rd pair) = 3 incidents = ₹750
  assert.equal(res.incidents, 3);
  assert.equal(res.totalFineInr, 750);
});
