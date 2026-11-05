// Run: node --experimental-strip-types --test src/lib/registration.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { getRegistrationStatus, getTimeLeft } from "./registration.ts";

const close = Date.parse("2027-01-08T23:59:59+05:30");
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

