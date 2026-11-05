// Run: node --experimental-strip-types --test src/components/registration/bib/barcode.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { barPattern, hashString } from "./barcode.ts";

test("same seed gives the same bars", () => {
  assert.deepEqual(barPattern("adhi|1200|7"), barPattern("adhi|1200|7"));
});

test("different seeds give different bars", () => {
  assert.notDeepEqual(barPattern("adhi|1200|7"), barPattern("adhi|1200|8"));
});

test("every width is an integer from 1 to 4", () => {
  for (const w of barPattern("any seed at all", 200)) {
    assert.ok(Number.isInteger(w) && w >= 1 && w <= 4, `bad width ${w}`);
  }
});

test("respects the requested count", () => {
  assert.equal(barPattern("x", 10).length, 10);
});

test("hash is a stable unsigned 32-bit integer", () => {
  const h = hashString("mileage mafia");
  assert.equal(h, hashString("mileage mafia"));
  assert.ok(Number.isInteger(h) && h >= 0 && h <= 0xffffffff);
});

test("empty seed does not collapse to a constant pattern", () => {
  const p = barPattern("");
  assert.equal(p.length, 48);
  assert.ok(new Set(p).size > 1);
});

