// Run: node --experimental-strip-types --test src/lib/registration.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import {
  DOUBLE_UP_FINE_WRITEOFF,
  LEAGUE_1_SIZE,
  RELEGATION_FINE,
  RULES,
  WEEKLY_BONUS_POINTS,
  ZERO_WEEK_FINE,
  getRegistrationStatus,
  getTimeLeft,
  validateDob,
  validatePbTime,
} from "./registration.ts";

const close = Date.parse("2027-01-15T23:59:59+05:30");
const DAY = 86_400_000;

test("open well before the cutoff", () => {
  assert.equal(getRegistrationStatus(close - 30 * DAY), "open");
});

test("closing-soon inside 7 days", () => {
  assert.equal(getRegistrationStatus(close - 3 * DAY), "closing-soon");
});

test("closed at the cutoff", () => {
  assert.equal(getRegistrationStatus(close), "closed");
});

test("still open one second before", () => {
  assert.notEqual(getRegistrationStatus(close - 1000), "closed");
});

test("time left is never negative", () => {
  assert.deepEqual(getTimeLeft(close + 5000), { days: 0, hours: 0, minutes: 0, seconds: 0 });
});

test("time left breaks down correctly", () => {
  const t = getTimeLeft(close - (2 * DAY + 3 * 3_600_000 + 4 * 60_000 + 5000));
  assert.deepEqual(t, { days: 2, hours: 3, minutes: 4, seconds: 5 });
});

test("validateDob accepts valid ISO and DD/MM/YYYY dates", () => {
  assert.deepEqual(validateDob("1998-07-14"), { ok: true, iso: "1998-07-14" });
  assert.deepEqual(validateDob("5/9/2001"), { ok: true, iso: "2001-09-05" });
  assert.deepEqual(validateDob("2000-02-29"), { ok: true, iso: "2000-02-29" });
});

test("validateDob rejects impossible calendar dates and out-of-range years", () => {
  assert.equal(validateDob("").ok, false);
  assert.equal(validateDob("2001-02-29").ok, false);
  assert.equal(validateDob("31/04/1999").ok, false);
  assert.equal(validateDob("2022-05-10").ok, false);
  assert.equal(validateDob("1920-01-01").ok, false);
});

test("validatePbTime allows blank and valid 2026 times, rejects invalid text", () => {
  assert.deepEqual(validatePbTime("", "5k"), { ok: true, formatted: null });
  assert.deepEqual(validatePbTime("24:30", "5k"), { ok: true, formatted: "24:30" });
  assert.deepEqual(validatePbTime("51:05", "10k"), { ok: true, formatted: "51:05" });
  assert.deepEqual(validatePbTime("64:20", "10k"), { ok: true, formatted: "1:04:20" });
  assert.deepEqual(validatePbTime("1:02:15", "10k"), { ok: true, formatted: "1:02:15" });

  assert.equal(validatePbTime("sub 25", "5k").ok, false);
  assert.equal(validatePbTime("09:00", "5k").ok, false);
  assert.equal(validatePbTime("20:00", "10k").ok, false);
});

test("2027 league constants and unified ₹250 fine parameters are locked", () => {
  assert.equal(LEAGUE_1_SIZE, 6);
  assert.equal(WEEKLY_BONUS_POINTS, 10);
  assert.equal(ZERO_WEEK_FINE, 250);
  assert.equal(RELEGATION_FINE, 250);
  assert.equal(DOUBLE_UP_FINE_WRITEOFF, 250);
  assert.ok(RULES.some((r) => r.title === "Double-Up Fine Write-Off"));
  assert.ok(RULES.length >= 11);
});
