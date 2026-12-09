import test from "node:test";
import assert from "node:assert/strict";
import { simulateSeason2027 } from "./league2027.ts";
import { evaluateClubChallenges } from "./challenges2027.ts";
import {
  buildRunnerProfile2027,
  CHALLENGER_ACCENT_HEX,
  computeMonthlyTotalsFromWeeks,
  parsePbImpliedPace,
  PREMIER_ACCENT_HEX,
} from "./runnerProfile2027.ts";

test("parsePbImpliedPace computes min/km pace from MM:SS and H:MM:SS cleanly", () => {
  assert.equal(parsePbImpliedPace("24:30", 5), "4:54/km");
  assert.equal(parsePbImpliedPace("51:00", 10), "5:06/km");
  assert.equal(parsePbImpliedPace("1:00:00", 10), "6:00/km");
  assert.equal(parsePbImpliedPace("—", 5), null);
  assert.equal(parsePbImpliedPace(null, 5), null);
});

test("buildRunnerProfile2027 builds 52-week habit bar, week quality, chase gaps, and privacy-safe birthday flag", () => {
  const runners = [
    { name: "PCD", annualTargetKm: 1300, weeklyKms: [30, 30, 25, 25], openingTier: "LEAGUE_1" },
    { name: "Raja", annualTargetKm: 1000, weeklyKms: [24, 22, 12, 10], openingTier: "LEAGUE_1" },
    { name: "Adhi", annualTargetKm: 800, weeklyKms: [23.8, 14.5, 0, 0], openingTier: "LEAGUE_1" },
  ];

  const sim = simulateSeason2027(runners, 4);
  const chal = evaluateClubChallenges(
    runners.map((r) => ({
      name: r.name,
      annualTargetKm: r.annualTargetKm,
      yearlyKm: r.weeklyKms.reduce((a, b) => a + b, 0),
      completionPct: (r.weeklyKms.reduce((a, b) => a + b, 0) / r.annualTargetKm) * 100,
      weeklyKms: r.weeklyKms,
      hasWeeklyLogs: true,
    })),
    4
  );

  const profile = buildRunnerProfile2027({
    runnerName: "Adhi",
    annualTargetKm: 800,
    yearlyKm: 38.3,
    completionPct: 4.8,
    weeklyKms: [23.8, 14.5, 0, 0],
    currentWeek: 4,
    zeroWeekFinesInr: 250,
    projectedFinishKm: 650,
    overallPeers: [
      { name: "PCD", yearlyKm: 110, annualTarget: 1300, completion: 8.5, rank: 1 },
      { name: "Raja", yearlyKm: 68, annualTarget: 1000, completion: 6.8, rank: 2 },
      { name: "Adhi", yearlyKm: 38.3, annualTarget: 800, completion: 4.8, rank: 3 },
    ],
    simulation: sim,
    challenges: chal,
    onboardingMeta: {
      isVet: true,
      seed2026: 6,
      km2026: 910,
      pb5k: "24:30",
      pb10k: "51:00",
      dobIso: "1997-04-30",
    },
    nowMs: Date.UTC(2027, 3, 29, 12, 0, 0),
  });

  assert.equal(profile.identity.division, "LEAGUE_1");
  assert.equal(profile.identity.accentHex, PREMIER_ACCENT_HEX);
  assert.equal(profile.identity.isBirthdayWeek, true);
  assert.equal("dobIso" in profile.identity, false);

  // Premier League 22 km floor applied to 800 km runner (15.4/wk personal)
  assert.equal(profile.topStrip.thisWeek.thresholdKm, 22);
  assert.equal(profile.topStrip.thisWeek.isFloorApplied, true);
  assert.equal(profile.topStrip.thisWeek.zeroWeekRisk, true);

  // 52-week habit bar: W1 hit (>=22), W2 partial (14.5 < 22 -> lowest under target!), W3 zero, W4 zero, W5..52 upcoming
  assert.equal(profile.training.habitWeeks.length, 52);
  assert.equal(profile.training.habitWeeks[0].status, "hit");
  assert.equal(profile.training.habitWeeks[0].flooredPts, 23);
  assert.equal(profile.training.habitWeeks[0].bonusPts, 10);
  assert.equal(profile.training.habitWeeks[1].status, "partial");
  assert.equal(profile.training.habitWeeks[1].isLowestUnderTarget, true);
  assert.deepEqual(profile.training.lowestUnderTarget, { week: 2, km: 14.5 });
  assert.equal(profile.training.habitWeeks[2].status, "zero");
  assert.equal(profile.training.habitWeeks[4].status, "upcoming");
  assert.equal(profile.chase.fullClubYearlyTable.length, 3);

  // Week quality breakdown over 4 elapsed weeks: 1 hit, 1 solid (14.5 >= 11), 0 light, 2 zero
  assert.equal(profile.training.weekQuality.hitCount, 1);
  assert.equal(profile.training.weekQuality.solidCount, 1);
  assert.equal(profile.training.weekQuality.zeroCount, 2);

  // Benchmarks & chase
  assert.equal(profile.training.benchmarks.pb5kPace, "4:54/km");
  assert.equal(profile.chase.splitChase.ahead?.name, "Raja");
  assert.equal(profile.splitsAndMoney.money.zeroWeekFinesInr, 250);
  assert.equal(profile.splitsAndMoney.money.zeroWeekPairsCount, 1);
});

test("Challengers runner uses personal weekly target and monthly totals sum elapsed mileage", () => {
  const weeks = [16, 16, 16, 16, 20, 20];
  const monthly = computeMonthlyTotalsFromWeeks(weeks, 6, 2027);
  const sumMonthly = Math.round(monthly.reduce((s, m) => s + m.km, 0));
  assert.equal(sumMonthly, 104);

  const sim = simulateSeason2027(
    [{ name: "Kilian", annualTargetKm: 800, weeklyKms: weeks, openingTier: "SUB_LEAGUE" }],
    6
  );
  const profile = buildRunnerProfile2027({
    runnerName: "Kilian",
    annualTargetKm: 800,
    yearlyKm: 104,
    completionPct: 13,
    weeklyKms: weeks,
    currentWeek: 6,
    zeroWeekFinesInr: 0,
    projectedFinishKm: 900,
    overallPeers: [{ name: "Kilian", yearlyKm: 104, annualTarget: 800, completion: 13, rank: 1 }],
    simulation: sim,
    challenges: null,
  });

  assert.equal(profile.identity.division, "SUB_LEAGUE");
  assert.equal(profile.identity.accentHex, CHALLENGER_ACCENT_HEX);
  assert.equal(profile.topStrip.thisWeek.thresholdKm, 15.4);
  assert.equal(profile.topStrip.thisWeek.isFloorApplied, false);
  assert.equal(profile.training.weekQuality.hitCount, 6);
});
