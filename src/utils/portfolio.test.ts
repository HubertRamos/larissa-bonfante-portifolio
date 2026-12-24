import test from "node:test";
import assert from "node:assert/strict";
import { portfolioData } from "../data/portfolioData";
import {
  filterProjectsByCategory,
  getAdjacentProjectIndex,
  getCopyrightLine,
  hasConfiguredEmail,
  hasConfiguredUrl,
  formatProbabilityPercent,
  formatCategoryChoice,
  getTopScoredLevel,
  getSortedCategoryProbabilities,
  PHOTO_STACK_TIMING,
  getScatterStartTime,
  getRotatedBoundingBox,
  computePhotoStackLayout,
} from "./portfolio";

test("filterProjectsByCategory returns all projects for Todos and filters specific categories", () => {
  const all = filterProjectsByCategory(portfolioData.projects.items, "Todos");
  assert.equal(all.length, portfolioData.projects.items.length);

  const editorial = filterProjectsByCategory(portfolioData.projects.items, "Editorial");
  assert.equal(editorial.length, 1);
  assert.equal(editorial[0].category, "Editorial");

  const digital = filterProjectsByCategory(portfolioData.projects.items, "Digital");
  assert.equal(digital.length, 1);
  assert.equal(digital[0].category, "Digital");
});

test("getAdjacentProjectIndex wraps around in both directions and handles empty list", () => {
  assert.equal(getAdjacentProjectIndex(0, 4, "prev"), 3);
  assert.equal(getAdjacentProjectIndex(3, 4, "next"), 0);
  assert.equal(getAdjacentProjectIndex(1, 4, "next"), 2);
  assert.equal(getAdjacentProjectIndex(0, 0, "next"), -1);
});

test("getCopyrightLine includes dynamic year and owner name", () => {
  assert.equal(
    getCopyrightLine("Larissa", "Todos os direitos reservados.", 2026),
    "© 2026 Larissa. Todos os direitos reservados."
  );
  const currentYear = new Date().getFullYear();
  assert.ok(getCopyrightLine("Larissa", "Todos os direitos reservados.").includes(String(currentYear)));
});

test("contact configuration guards reject empty placeholders", () => {
  assert.equal(hasConfiguredEmail(""), false);
  assert.equal(hasConfiguredEmail("contato"), false);
  assert.equal(hasConfiguredEmail("larissa@exemplo.com"), true);

  assert.equal(hasConfiguredUrl({ href: "" }), false);
  assert.equal(hasConfiguredUrl({ href: "javascript:alert(1)" }), false);
  assert.equal(hasConfiguredUrl({ href: "https://instagram.com/larissa" }), true);
});

test("decision formatting utilities clamp probabilities and rank results", () => {
  assert.equal(formatProbabilityPercent(0.846), "85%");
  assert.equal(formatProbabilityPercent(1.4), "100%");
  assert.equal(formatProbabilityPercent(-0.2), "0%");
  assert.equal(formatCategoryChoice("direcao_de_arte"), "Direção de Arte");
  assert.equal(formatCategoryChoice("unknown"), "unknown");

  const top = getTopScoredLevel(
    { "0": 0.05, "2": 0.25, "3": 0.7 },
    { "0": "Vago", "2": "Estruturado", "3": "Bem definido" }
  );
  assert.deepEqual(top, { index: "3", label: "Bem definido", probability: 0.7 });

  const sorted = getSortedCategoryProbabilities({
    digital: 0.2,
    editorial: 0.65,
    identidade: 0.15,
  });
  assert.equal(sorted[0].key, "editorial");
  assert.equal(sorted[2].key, "identidade");
});

test("photo stack scatter helpers enforce timing specs, stack centering, and bounds containment", () => {
  // Timing ranges match specification
  assert.ok(PHOTO_STACK_TIMING.dropDuration >= 0.45 && PHOTO_STACK_TIMING.dropDuration <= 0.5);
  assert.ok(PHOTO_STACK_TIMING.dropInterval >= 0.2 && PHOTO_STACK_TIMING.dropInterval <= 0.25);
  assert.ok(PHOTO_STACK_TIMING.scatterDuration >= 0.8 && PHOTO_STACK_TIMING.scatterDuration <= 1.0);

  // Scatter begins only after the last card finishes dropping
  const lastDropEnd =
    3 * PHOTO_STACK_TIMING.dropInterval + PHOTO_STACK_TIMING.dropDuration;
  assert.ok(getScatterStartTime(4) >= lastDropEnd);
  assert.equal(getScatterStartTime(0), 0);

  // Desktop, laptop, tablet, mobile, and 6-card layouts all keep rotated prints inside stage bounds
  for (const width of [342, 390, 768, 1024, 1360]) {
    const layout = computePhotoStackLayout(width, 4);
    assert.equal(layout.poses.length, 4);

    for (const pose of layout.poses) {
      // Every card starts above the visible stage
      assert.ok(pose.dropStartY < -layout.stageH / 2);

      // Stack stays tightly centered with small organic variance
      assert.ok(Math.abs(pose.stackX) <= 12);
      assert.ok(Math.abs(pose.stackY) <= 10);
      assert.ok(Math.abs(pose.stackRotation) <= 6);

      // Final scattered rotated bounding box never clips outside stage
      const box = getRotatedBoundingBox(
        layout.cardW,
        layout.cardH,
        pose.scatterRotation
      );
      assert.ok(Math.abs(pose.scatterX) + box.width / 2 <= layout.stageW / 2 + 1);
      assert.ok(Math.abs(pose.scatterY) + box.height / 2 <= layout.stageH / 2 + 1);
    }

    // All 4 scattered cards occupy distinct quadrants
    const distinctKeys = new Set(
      layout.poses.map((p) => `${Math.sign(p.scatterX)},${Math.sign(p.scatterY)}`)
    );
    assert.equal(distinctKeys.size, 4);
  }

  // Larger sets (6 cards) stay bounded too
  const sixLayout = computePhotoStackLayout(1280, 6);
  assert.equal(sixLayout.poses.length, 6);
  for (const pose of sixLayout.poses) {
    const box = getRotatedBoundingBox(
      sixLayout.cardW,
      sixLayout.cardH,
      pose.scatterRotation
    );
    assert.ok(Math.abs(pose.scatterX) + box.width / 2 <= sixLayout.stageW / 2 + 1);
    assert.ok(Math.abs(pose.scatterY) + box.height / 2 <= sixLayout.stageH / 2 + 1);
  }
});
