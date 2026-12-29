import test from "node:test";
import assert from "node:assert/strict";
import { experienceList } from "../data/experience/index.ts";
import {
  buildExperienceItems,
  computeActiveExperienceFromProgress,
  computeContinuousScrollMotion,
  computeExperienceRunwayVh,
  computeExperienceScrollProgressForIndex,
  computeMobileFocusScrollTarget,
  computeMobileVisiblePanelRange,
  computePanelFlexWeight,
  computeTimelineFillFromProgress,
  computeTimelineFillPercent,
  computeTimelineTrackInsetPercent,
  computeVerticalActiveIndex,
  extractPeriodHeadline,
  extractTimelineAnchorYear,
  formatExperiencePeriod,
  getNextExperienceIndex,
  hasSafeExperienceImage,
  stepScrollMomentum,
} from "./experience.ts";

test("experience registry exposes valid records with auto-generated indices", () => {
  assert.equal(Array.isArray(experienceList), true);
  assert.ok(experienceList.length >= 4);
  experienceList.forEach((item, idx) => {
    assert.equal(item.index, String(idx + 1).padStart(2, "0"));
    assert.ok(item.id.length > 0);
    assert.ok(item.company.length > 0);
    assert.ok(item.role.length > 0);
    assert.ok(item.startDate.length > 0);
  });
});

test("formatExperiencePeriod and extractPeriodHeadline format all date combinations safely", () => {
  assert.equal(formatExperiencePeriod("Mar 2023", "Dez 2024"), "Mar 2023 — Dez 2024");
  assert.equal(formatExperiencePeriod("Jan 2024", undefined, true), "Jan 2024 — Atual");
  assert.equal(formatExperiencePeriod("2024", "2024"), "2024");
  assert.equal(formatExperiencePeriod(""), "");
  assert.equal(formatExperiencePeriod("", undefined, true), "Atual");

  assert.equal(extractPeriodHeadline("Mar 2023", "Dez 2024"), "2023–2024");
  assert.equal(extractPeriodHeadline("Jan 2024", undefined, true), "2024–Atual");
  assert.equal(extractPeriodHeadline("Fev 2024", "Out 2024"), "2024");
});

test("hasSafeExperienceImage accepts only relative paths or http(s) URLs", () => {
  assert.equal(hasSafeExperienceImage("/assets/exp/01.jpg"), true);
  assert.equal(hasSafeExperienceImage("https://example.com/photo.jpg"), true);
  assert.equal(hasSafeExperienceImage("http://example.com/photo.jpg"), true);
  assert.equal(hasSafeExperienceImage("javascript:alert(1)"), false);
  assert.equal(hasSafeExperienceImage("data:image/svg+xml,<svg/>"), false);
  assert.equal(hasSafeExperienceImage("   "), false);
});

test("buildExperienceItems indexes dynamically and strips blank optional fields", () => {
  const built = buildExperienceItems([
    {
      id: "a",
      company: "  Ateliê A  ",
      role: " Designer ",
      startDate: "2022",
      description: "   ",
      responsibilities: ["  Pesquisa ", ""],
      activities: [],
    },
    {
      id: "b",
      company: "Estúdio B",
      role: "Assistente",
      startDate: "2023",
      current: true,
    },
  ]);

  assert.equal(built.length, 2);
  assert.equal(built[0].index, "01");
  assert.equal(built[0].company, "Ateliê A");
  assert.equal(built[0].description, undefined);
  assert.deepEqual(built[0].responsibilities, ["Pesquisa"]);
  assert.equal(built[0].activities, undefined);
  assert.equal(built[1].index, "02");
});

test("scroll runway height scales proportionally and disables lock for 0 or 1 item", () => {
  assert.equal(computeExperienceRunwayVh(0), 0);
  assert.equal(computeExperienceRunwayVh(1), 0);
  assert.equal(computeExperienceRunwayVh(2), 158);
  assert.equal(computeExperienceRunwayVh(4), 274);
  assert.ok(computeExperienceRunwayVh(12) <= 540);
});

test("scroll progress maps symmetrically forward and backward across counts", () => {
  assert.equal(computeActiveExperienceFromProgress(0, 0), -1);
  assert.equal(computeActiveExperienceFromProgress(0.5, 1), 0);
  assert.equal(computeActiveExperienceFromProgress(NaN, 3), 0);
  assert.equal(computeActiveExperienceFromProgress(-0.5, 3), 0);
  assert.equal(computeActiveExperienceFromProgress(0, 3), 0);
  assert.equal(computeActiveExperienceFromProgress(0.24, 3), 0);
  assert.equal(computeActiveExperienceFromProgress(0.5, 3), 1);
  assert.equal(computeActiveExperienceFromProgress(0.76, 3), 2);
  assert.equal(computeActiveExperienceFromProgress(1.4, 3), 2);

  for (const count of [2, 3, 4, 5]) {
    for (let i = 0; i < count; i += 1) {
      const stop = computeExperienceScrollProgressForIndex(i, count);
      assert.equal(computeActiveExperienceFromProgress(stop, count), i);
    }
  }
});

test("timeline track inset and progressive fill align exactly to first and last markers", () => {
  assert.equal(computeTimelineTrackInsetPercent(1), 50);
  assert.equal(computeTimelineTrackInsetPercent(2), 25);
  assert.equal(computeTimelineTrackInsetPercent(4), 12.5);

  assert.equal(computeTimelineFillPercent(0, 4), 0);
  assert.equal(Math.round(computeTimelineFillPercent(1, 4)), 33);
  assert.equal(Math.round(computeTimelineFillPercent(2, 4)), 67);
  assert.equal(computeTimelineFillPercent(3, 4), 100);

  assert.equal(computeTimelineFillFromProgress(0, 4), 0);
  assert.equal(computeTimelineFillFromProgress(0.5, 4), 0.5);
  assert.equal(computeTimelineFillFromProgress(1.2, 4), 1);
  assert.equal(computeTimelineFillFromProgress(0, 0), 0);
});

test("panel flex weights expand active panel clearly while keeping inactive strips visible", () => {
  assert.equal(computePanelFlexWeight(0, 0, 1), 1);
  assert.ok(computePanelFlexWeight(1, 1, 3) > computePanelFlexWeight(0, 1, 3) * 4);
  assert.ok(computePanelFlexWeight(0, 1, 4) > 0.5);
});

test("computeMobileVisiblePanelRange keeps active card plus at most 2 closed strips on screen", () => {
  assert.deepEqual(computeMobileVisiblePanelRange(0, 0), { start: 0, end: -1 });
  assert.deepEqual(computeMobileVisiblePanelRange(0, 1), { start: 0, end: 0 });
  assert.deepEqual(computeMobileVisiblePanelRange(0, 2), { start: 0, end: 1 });
  assert.deepEqual(computeMobileVisiblePanelRange(1, 3), { start: 0, end: 2 });

  // 4 experiences: always 1 active + 2 closed strips (3 visible)
  assert.deepEqual(computeMobileVisiblePanelRange(0, 4), { start: 0, end: 2 });
  assert.deepEqual(computeMobileVisiblePanelRange(1, 4), { start: 0, end: 2 });
  assert.deepEqual(computeMobileVisiblePanelRange(2, 4), { start: 1, end: 3 });
  assert.deepEqual(computeMobileVisiblePanelRange(3, 4), { start: 1, end: 3 });

  // 6 experiences: sliding window stays bounded to 3 panels containing activeIndex
  for (let active = 0; active < 6; active += 1) {
    const range = computeMobileVisiblePanelRange(active, 6);
    assert.equal(range.end - range.start + 1, 3);
    assert.ok(active >= range.start && active <= range.end);
  }
});

test("keyboard navigation clamps cleanly within bounds", () => {
  assert.equal(getNextExperienceIndex(0, 0, "next"), -1);
  assert.equal(getNextExperienceIndex(0, 3, "prev"), 0);
  assert.equal(getNextExperienceIndex(1, 3, "next"), 2);
  assert.equal(getNextExperienceIndex(2, 3, "next"), 2);
});

test("extractTimelineAnchorYear returns crisp rolling year and qualifier pairs", () => {
  assert.deepEqual(extractTimelineAnchorYear("Jan 2022", "Dez 2022"), {
    year: "2022",
    qualifier: "",
  });
  assert.deepEqual(extractTimelineAnchorYear("Mar 2023", "Jun 2024"), {
    year: "2023",
    qualifier: "— 2024",
  });
  assert.deepEqual(extractTimelineAnchorYear("Jan 2025", undefined, true), {
    year: "2025",
    qualifier: "Atual",
  });
  assert.deepEqual(extractTimelineAnchorYear("", undefined, true), {
    year: "Atual",
    qualifier: "",
  });
});

test("computeVerticalActiveIndex tracks reading focus against measured marker centers", () => {
  assert.equal(computeVerticalActiveIndex([], 100), -1);
  assert.equal(computeVerticalActiveIndex([40], 100), 0);

  const centers = [50, 320, 610, 900];
  assert.equal(computeVerticalActiveIndex(centers, 0), 0);
  assert.equal(computeVerticalActiveIndex(centers, 200), 0);
  assert.equal(computeVerticalActiveIndex(centers, 300), 1);
  assert.equal(computeVerticalActiveIndex(centers, 600), 2);
  assert.equal(computeVerticalActiveIndex(centers, 950), 3);
});

test("computeMobileFocusScrollTarget clamps cleanly inside the runway without unnecessary jumps", () => {
  assert.equal(computeMobileFocusScrollTarget(600, 1000, 1600), 1000);
  assert.equal(computeMobileFocusScrollTarget(1450.4, 1000, 1600), 1450);
  assert.equal(computeMobileFocusScrollTarget(2950, 1000, 1600), 2600);
  assert.equal(computeMobileFocusScrollTarget(500, 900, 0), 900);
  assert.equal(computeMobileFocusScrollTarget(NaN, 800, 1200), 800);
});

test("computeContinuousScrollMotion delivers smooth continuous feedback between discrete stops", () => {
  const single = computeContinuousScrollMotion(0.5, 1, 0);
  assert.equal(single.railProgress, 1);
  assert.equal(single.cardDriftPx, 0);

  const start = computeContinuousScrollMotion(0, 4, 0);
  const midWithinFirst = computeContinuousScrollMotion(0.14, 4, 0);
  const end = computeContinuousScrollMotion(1, 4, 3);

  assert.equal(start.railProgress, 0);
  assert.equal(end.railProgress, 1);
  assert.ok(midWithinFirst.railProgress > start.railProgress);
  assert.ok(midWithinFirst.cardDriftPx < start.cardDriftPx);
  assert.ok(midWithinFirst.sidebarDriftPx < start.sidebarDriftPx);
  assert.ok(end.cardDriftPx < midWithinFirst.cardDriftPx);
  assert.ok(end.sheenPercent > start.sheenPercent);

  const resting = computeContinuousScrollMotion(0.5, 4, 2, 0);
  const moving = computeContinuousScrollMotion(0.5, 4, 2, 1.2);
  assert.ok(moving.velocityGlow > resting.velocityGlow);
  assert.ok(moving.cardDriftPx > resting.cardDriftPx);
});

test("stepScrollMomentum converges smoothly to target with zero overshoot and boundary safety", () => {
  let state = { current: 0, velocity: 0 };
  let settledAt = -1;
  let maxSeen = 0;

  for (let frame = 1; frame <= 180; frame += 1) {
    const next = stepScrollMomentum(state, 0.6, 1 / 60);
    assert.ok(next.current >= state.current - 0.00001);
    maxSeen = Math.max(maxSeen, next.current);
    state = { current: next.current, velocity: next.velocity };
    if (next.settled) {
      settledAt = frame;
      break;
    }
  }

  assert.ok(settledAt > 5 && settledAt <= 180);
  assert.equal(state.current, 0.6);
  assert.equal(state.velocity, 0);
  assert.ok(maxSeen <= 0.601);

  const clampedHigh = stepScrollMomentum({ current: 0.99, velocity: 4 }, 1, 0.05);
  assert.ok(clampedHigh.current <= 1);
  assert.ok(clampedHigh.current >= 0);

  const clampedLow = stepScrollMomentum({ current: 0.01, velocity: -4 }, 0, 0.05);
  assert.ok(clampedLow.current >= 0);
  assert.ok(clampedLow.current <= 1);
});


