// Run: node --experimental-strip-types --test src/lib/challenges2027.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { evaluateClubChallenges } from "./challenges2027.ts";

test("Streaks & Iron Eight reset at the start of every split and settle per split", () => {
  const weeklyKms = new Array(52).fill(0);
  // Split 1 (Wks 1-16): 10 straight target weeks (25 km >= 22 km floor)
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

  // Split 1: Double Tap (₹100) + Monthly Grinder (₹250) + Iron Eight (₹500) = ₹850, Birthday 2× (+12.5 SP)
  const s1 = evalResult.bySplit[1].byRunnerId["adhi"];
  assert.equal(s1.totalCashEarnedInr, 850);
  assert.equal(s1.totalBonusPoints, 57.5); // 5 + 15 + 25 + 12.5

  // Split 2: Streak reset at Wk 18! Earned Double Tap (₹100) + Monthly Grinder (₹250) = ₹350, B2B fines = ₹500 -> Net -₹150
  const s2 = evalResult.bySplit[2].byRunnerId["adhi"];
  assert.equal(s2.currentTargetStreak, 4);
  assert.equal(s2.currentActiveStreak, 4);
  assert.equal(s2.totalCashEarnedInr, 350);
  assert.equal(s2.finesOwedInr, 500);
  assert.equal(s2.netWalletInr, -150);
  assert.equal(evalResult.activeSplitId, 2);

  // Season-long milestone winner is separate from split wallets
  assert.equal(evalResult.milestoneWinners["first_500"]?.name, "Adhi");
  assert.equal(evalResult.totalSeasonMilestonesInr, 250);
});

test("Iron Eight can be claimed once per split across multiple splits", () => {
  const weeklyKms = new Array(52).fill(0);
  // 8 active weeks in Split 1 (Wks 1-8) AND 8 active weeks in Split 2 (Wks 18-25)
  for (let w = 0; w < 8; w++) weeklyKms[w] = 10;
  for (let w = 17; w < 25; w++) weeklyKms[w] = 10;

  const evalResult = evaluateClubChallenges(
    [
      {
        name: "Boba",
        annualTargetKm: 1040, // 20 km/wk -> 10 km is active (>0) but not target hit
        yearlyKm: 160,
        completionPct: 15.4,
        weeklyKms,
        hasWeeklyLogs: true,
        tierBySplit: { 1: "SUB_LEAGUE", 2: "SUB_LEAGUE", 3: "SUB_LEAGUE" },
      },
    ],
    26
  );

  assert.equal(evalResult.bySplit[1].byRunnerId["boba"].totalCashEarnedInr, 500);
  assert.equal(evalResult.bySplit[2].byRunnerId["boba"].totalCashEarnedInr, 500);
});
