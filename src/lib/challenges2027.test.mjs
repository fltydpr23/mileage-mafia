// Run: node --experimental-strip-types --test src/lib/challenges2027.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { evaluateClubChallenges } from "./challenges2027.ts";

test("Streaks & Iron Eight reset at the start of every split and settle per split", () => {
  const weeklyKms = new Array(52).fill(0);
  // Split 1 (Wks 1-16): 10 straight target weeks (25 km >= 20 km/wk personal target)
  for (let w = 0; w < 10; w++) weeklyKms[w] = 25;
  // Split 2 (Wks 18-33): Wks 18-21 are 0 km (2 B2B zero pairs = ₹500 fine), then Wks 22-25 hit 25 km
  for (let w = 21; w < 25; w++) weeklyKms[w] = 25;

  const evalResult = evaluateClubChallenges(
    [
      {
        name: "Adhi",
        annualTargetKm: 1040,
        yearlyKm: 550,
        completionPct: 52.9,
        weeklyKms,
        hasWeeklyLogs: true,
        dobIso: "1998-03-15",
        birthdayRunKm: 12.5,
        tierBySplit: { 1: "LEAGUE_1", 2: "LEAGUE_1", 3: "LEAGUE_1" },
      },
    ],
    25 // Active in Split 2 (Wk 25 just completed)
  );

  // Split 1: Non-stacking highest streak tier -> Double Tap (₹0), Monthly Grinder (upgraded -> ₹0),
  // Six-Week Stride (upgraded -> ₹0), Iron Eight (₹300 highest!) = ₹300, 0 challenge SP, all badges unlocked!
  const s1 = evalResult.bySplit[1].byRunnerId["adhi"];
  assert.equal(s1.totalCashEarnedInr, 300);
  assert.equal(s1.totalBonusPoints, 0);
  assert.ok(s1.unlocked.some((u) => u.challengeId === "six_week_stride"));
  assert.ok(s1.unlocked.some((u) => u.challengeId === "iron_eight" && u.cashInr === 300));

  // Split 2: Streak reset at Wk 18! Earned Double Tap (₹0) + Monthly Grinder (₹150) = ₹150, B2B fines = ₹500 -> Net -₹350
  const s2 = evalResult.bySplit[2].byRunnerId["adhi"];
  assert.equal(s2.currentTargetStreak, 4);
  assert.equal(s2.currentActiveStreak, 4);
  assert.equal(s2.totalCashEarnedInr, 150);
  assert.equal(s2.finesOwedInr, 500);
  assert.equal(s2.netWalletInr, -350);
  assert.equal(evalResult.activeSplitId, 2);

  // Season-long milestone winner is separate from split wallets
  assert.equal(evalResult.milestoneWinners["first_500"]?.name, "Adhi");
  assert.equal(evalResult.totalSeasonMilestonesInr, 250);
});

test("Iron Eight requires 8 consecutive weekly target hits (sub-target >0 km runs do not unlock streaks)", () => {
  const targetHitWeeks = new Array(52).fill(0);
  // 8 consecutive target weeks (22 km >= 20 km/wk target) in Split 1 AND Split 2
  for (let w = 0; w < 8; w++) targetHitWeeks[w] = 22;
  for (let w = 17; w < 25; w++) targetHitWeeks[w] = 22;

  const subTargetWeeks = new Array(52).fill(0);
  // 8 active weeks at 10 km (< 20 km/wk target) -> must NOT unlock Six-Week Stride or Iron Eight
  for (let w = 0; w < 8; w++) subTargetWeeks[w] = 10;

  const evalResult = evaluateClubChallenges(
    [
      {
        name: "Boba",
        annualTargetKm: 1040, // 20 km/wk target
        yearlyKm: 352,
        completionPct: 33.8,
        weeklyKms: targetHitWeeks,
        hasWeeklyLogs: true,
        tierBySplit: { 1: "SUB_LEAGUE", 2: "SUB_LEAGUE", 3: "SUB_LEAGUE" },
      },
      {
        name: "Rookie",
        annualTargetKm: 1040, // 20 km/wk target
        yearlyKm: 80,
        completionPct: 7.7,
        weeklyKms: subTargetWeeks,
        hasWeeklyLogs: true,
        tierBySplit: { 1: "SUB_LEAGUE", 2: "SUB_LEAGUE", 3: "SUB_LEAGUE" },
      },
    ],
    26
  );

  assert.equal(evalResult.bySplit[1].byRunnerId["boba"].totalCashEarnedInr, 300);
  assert.equal(evalResult.bySplit[2].byRunnerId["boba"].totalCashEarnedInr, 300);
  assert.equal(evalResult.bySplit[1].byRunnerId["rookie"].unlocked.length, 0);
  assert.equal(evalResult.bySplit[1].byRunnerId["rookie"].totalCashEarnedInr, 0);
});

test("6-week target streak pays ₹200, 12+ target weeks upgrades to ₹400, and Unbroken 52 requires 52/52 >0 km weeks", () => {
  const sixTargetWks = new Array(52).fill(5); // >0 km all 52 weeks (qualifies for Unbroken 52!)
  for (let w = 0; w < 6; w++) sixTargetWks[w] = 21; // 6 straight target weeks (>= 20 km/wk) in Split 1

  const twelveTargetWithOneZero = new Array(52).fill(5);
  for (let w = 0; w < 13; w++) twelveTargetWithOneZero[w] = 25; // 13 straight target weeks in Split 1 -> ₹400 Centurion
  twelveTargetWithOneZero[40] = 0; // 1 zero week in Wk 41 -> breaks Unbroken 52!

  const evalResult = evaluateClubChallenges(
    [
      {
        name: "Sai",
        annualTargetKm: 1040,
        yearlyKm: 356,
        completionPct: 34.2,
        weeklyKms: sixTargetWks,
        hasWeeklyLogs: true,
        tierBySplit: { 1: "SUB_LEAGUE", 2: "SUB_LEAGUE", 3: "SUB_LEAGUE" },
      },
      {
        name: "Loaf",
        annualTargetKm: 1040,
        yearlyKm: 515,
        completionPct: 49.5,
        weeklyKms: twelveTargetWithOneZero,
        hasWeeklyLogs: true,
        tierBySplit: { 1: "LEAGUE_1", 2: "LEAGUE_1", 3: "LEAGUE_1" },
      },
    ],
    52
  );

  assert.equal(evalResult.bySplit[1].byRunnerId["sai"].totalCashEarnedInr, 200);
  assert.equal(evalResult.bySplit[1].byRunnerId["loaf"].totalCashEarnedInr, 400);
  assert.equal(evalResult.bySplit[1].byRunnerId["loaf"].unlocked.length, 5);

  // Only Sai completed all 52 weeks with >0 km; Loaf had 1 zero week (51/52)
  assert.deepEqual(
    evalResult.unbroken52Winners.map((w) => w.name),
    ["Sai"]
  );
  assert.equal(evalResult.unbrokenProgressByRunnerId["loaf"].activeWeeksLogged, 51);
  assert.equal(evalResult.unbrokenProgressByRunnerId["loaf"].isStillUnbroken, false);
});
