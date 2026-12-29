import test from "node:test";
import assert from "node:assert/strict";
import {
  computePageScrollProgress,
  computeRingDashOffset,
} from "./scrollProgress.ts";

test("computePageScrollProgress clamps cleanly across scroll bounds and short pages", () => {
  assert.equal(computePageScrollProgress(0, 900, 900), 0);
  assert.equal(computePageScrollProgress(200, 600, 900), 0);
  assert.equal(computePageScrollProgress(-50, 3000, 1000), 0);
  assert.equal(computePageScrollProgress(0, 3000, 1000), 0);
  assert.equal(computePageScrollProgress(1000, 3000, 1000), 0.5);
  assert.equal(computePageScrollProgress(2000, 3000, 1000), 1);
  assert.equal(computePageScrollProgress(2500, 3000, 1000), 1);
  assert.equal(computePageScrollProgress(NaN, 3000, 1000), 0);
});

test("computeRingDashOffset maps 0..1 progress cleanly to full..empty offset", () => {
  const circ = 100;
  assert.equal(computeRingDashOffset(0, circ), 100);
  assert.equal(computeRingDashOffset(0.25, circ), 75);
  assert.equal(computeRingDashOffset(0.5, circ), 50);
  assert.equal(computeRingDashOffset(1, circ), 0);
  assert.equal(computeRingDashOffset(1.4, circ), 0);
  assert.equal(computeRingDashOffset(-0.2, circ), 100);
});
