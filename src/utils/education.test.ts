import test from "node:test";
import assert from "node:assert/strict";
import { educationList } from "../data/education";
import { portfolioData } from "../data/portfolioData";
import {
  computeScrollStackItemTransform,
  computeScrollStackSpacerHeight,
  parseStackPosition,
} from "../components/ScrollStack";

test("education registry exposes valid example certifications with auto-generated indices", () => {
  assert.equal(educationList.length, 2);
  assert.equal(portfolioData.education.items.length, 2);
  assert.equal(portfolioData.education.heading, "Formação e Certificações");
  assert.equal(educationList[0].index, "01");
  assert.equal(educationList[1].index, "02");
  for (const item of educationList) {
    assert.ok(item.id.trim().length > 0);
    assert.ok(item.title.trim().length > 0);
    assert.ok(item.institution.trim().length > 0);
    assert.ok(item.image?.startsWith("/assets/certificados/"));
  }
});

test("parseStackPosition resolves percentages, pixels, and invalid values safely", () => {
  assert.equal(parseStackPosition("14%", 1000), 140);
  assert.equal(parseStackPosition("120px", 1000), 120);
  assert.equal(parseStackPosition(80, 1000), 80);
  assert.equal(parseStackPosition("invalid", 1000), 0);
  assert.equal(parseStackPosition(Number.NaN, 1000), 0);
});

test("ScrollStack handles 0 and 1 items with zero artificial spacing or transform", () => {
  assert.equal(computeScrollStackSpacerHeight(0, 144), 0);
  assert.equal(computeScrollStackSpacerHeight(1, 144), 0);
  assert.equal(computeScrollStackSpacerHeight(3, 144), 144);

  const single = computeScrollStackItemTransform({
    index: 0,
    totalItems: 1,
    scrollTop: 2200,
    cardTop: 2000,
    lastCardTop: 2000,
    containerHeight: 900,
    itemStackDistance: 22,
    itemScale: 0.032,
    baseScale: 0.88,
    stackPositionPx: 126,
    scaleEndPositionPx: 72,
    rotationAmount: 2,
    blurAmount: 1,
    holdDistancePx: 144,
    cardTops: [2000],
  });

  assert.deepEqual(single, {
    translateY: 0,
    scale: 1,
    rotation: 0,
    blur: 0,
    pinned: false,
  });
});

test("ScrollStack pins, scales, and cleanly releases decks across 2, 3, 5, and 10 items", () => {
  const containerHeight = 900;
  const stackPositionPx = parseStackPosition("14%", containerHeight); // 126
  const scaleEndPositionPx = parseStackPosition("8%", containerHeight); // 72
  const itemStackDistance = 22;
  const itemDistance = 72;
  const cardHeight = 460;
  const holdDistancePx = 144;
  const itemScale = 0.032;
  const baseScale = 0.88;

  for (const total of [2, 3, 5, 10]) {
    const startY = 2000;
    const cardTops = Array.from(
      { length: total },
      (_, i) => startY + i * (cardHeight + itemDistance)
    );
    const lastCardTop = cardTops[total - 1];
    const lastPinStart =
      lastCardTop - stackPositionPx - itemStackDistance * (total - 1);
    const pinEnd = lastPinStart + holdDistancePx;
    const naturalDeckBottom = lastCardTop + cardHeight + holdDistancePx;

    // Before the first card reaches stack position: no pinning, no NaN
    const before = computeScrollStackItemTransform({
      index: 0,
      totalItems: total,
      scrollTop: startY - 500,
      cardTop: cardTops[0],
      lastCardTop,
      containerHeight,
      itemStackDistance,
      itemScale,
      baseScale,
      stackPositionPx,
      scaleEndPositionPx,
      rotationAmount: 0,
      blurAmount: 0,
      holdDistancePx,
      cardTops,
    });
    assert.equal(before.pinned, false);
    assert.equal(before.translateY, 0);
    assert.equal(before.scale, 1);

    // At the exact moment the full deck is stacked: verify monotonic scale and zero overlap past spacer
    let prevScale = -1;
    let prevTop = -1;

    for (let i = 0; i < total; i++) {
      const result = computeScrollStackItemTransform({
        index: i,
        totalItems: total,
        scrollTop: lastPinStart,
        cardTop: cardTops[i],
        lastCardTop,
        containerHeight,
        itemStackDistance,
        itemScale,
        baseScale,
        stackPositionPx,
        scaleEndPositionPx,
        rotationAmount: 0,
        blurAmount: 0,
        holdDistancePx,
        cardTops,
      });

      assert.ok(Number.isFinite(result.translateY));
      assert.ok(Number.isFinite(result.scale));
      assert.equal(result.pinned, true);
      assert.ok(result.scale >= baseScale && result.scale <= 1);
      assert.ok(result.scale >= prevScale);
      prevScale = result.scale;

      const visualViewportTop = cardTops[i] + result.translateY - lastPinStart;
      assert.equal(
        Math.round(visualViewportTop),
        Math.round(stackPositionPx + i * itemStackDistance)
      );
      assert.ok(visualViewportTop > prevTop);
      prevTop = visualViewportTop;
    }

    // After pinEnd: every card stays strictly inside natural bottom + spacer height
    for (let i = 0; i < total; i++) {
      const after = computeScrollStackItemTransform({
        index: i,
        totalItems: total,
        scrollTop: pinEnd + 400,
        cardTop: cardTops[i],
        lastCardTop,
        containerHeight,
        itemStackDistance,
        itemScale,
        baseScale,
        stackPositionPx,
        scaleEndPositionPx,
        rotationAmount: 0,
        blurAmount: 0,
        holdDistancePx,
        cardTops,
      });

      assert.equal(after.pinned, false);
      const docBottom = cardTops[i] + after.translateY + cardHeight;
      assert.ok(
        docBottom <= naturalDeckBottom + 1,
        `Card ${i} of ${total} exceeded deck spacer bottom (${docBottom} > ${naturalDeckBottom})`
      );
    }
  }
});
