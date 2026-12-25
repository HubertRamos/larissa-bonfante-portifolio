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
  getPhotoStackTiming,
  getScatterStartTime,
  getRotatedBoundingBox,
  computePhotoStackLayout,
} from "./portfolio";

test("filterProjectsByCategory returns all projects for Todos and filters specific categories", () => {
  const sample = [
    { ...portfolioData.projects.items[0], id: "p1", category: "Editorial" as const },
    { ...portfolioData.projects.items[0], id: "p2", category: "Digital" as const },
    { ...portfolioData.projects.items[0], id: "p3", category: "Coleção" as const },
  ];

  const all = filterProjectsByCategory(sample, "Todos");
  assert.equal(all.length, sample.length);

  const editorial = filterProjectsByCategory(sample, "Editorial");
  assert.equal(editorial.length, 1);
  assert.equal(editorial[0].category, "Editorial");

  const digital = filterProjectsByCategory(sample, "Digital");
  assert.equal(digital.length, 1);
  assert.equal(digital[0].category, "Digital");

  const colecao = filterProjectsByCategory(sample, "Coleção");
  assert.equal(colecao.length, 1);
  assert.equal(colecao[0].category, "Coleção");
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
  // Base timing ranges match specification
  assert.ok(PHOTO_STACK_TIMING.dropDuration >= 0.45 && PHOTO_STACK_TIMING.dropDuration <= 0.5);
  assert.ok(PHOTO_STACK_TIMING.dropInterval >= 0.2 && PHOTO_STACK_TIMING.dropInterval <= 0.25);
  assert.ok(PHOTO_STACK_TIMING.scatterDuration >= 0.8 && PHOTO_STACK_TIMING.scatterDuration <= 1.0);

  // Scatter begins only after the last card finishes dropping
  const lastDropEnd =
    3 * PHOTO_STACK_TIMING.dropInterval + PHOTO_STACK_TIMING.dropDuration;
  assert.ok(getScatterStartTime(4) >= lastDropEnd);
  assert.equal(getScatterStartTime(0), 0);

  // Adaptive timing compresses drop interval for larger sets so animations stay brisk
  const t4 = getPhotoStackTiming(4);
  const t12 = getPhotoStackTiming(12);
  assert.ok(t12.dropInterval < t4.dropInterval);
  assert.ok(t12.scatterStartTime < 1.8);

  // 0 projects returns empty layout safely
  const emptyLayout = computePhotoStackLayout(1280, 0);
  assert.equal(emptyLayout.poses.length, 0);
  assert.equal(emptyLayout.shouldScatter, false);

  // 1 project falls straight into center with no scatter
  for (const width of [360, 768, 1280]) {
    const single = computePhotoStackLayout(width, 1);
    assert.equal(single.shouldScatter, false);
    assert.equal(single.poses.length, 1);
    assert.equal(single.poses[0].scatterX, 0);
    assert.equal(single.poses[0].scatterY, 0);
    assert.equal(single.poses[0].scatterRotation, 0);
    assert.ok(single.poses[0].dropStartY < -single.stageH / 2);
  }

  // 2 projects scatter balanced left/right on tablet & desktop
  for (const width of [768, 1280]) {
    const two = computePhotoStackLayout(width, 2);
    assert.equal(two.shouldScatter, true);
    assert.ok(two.poses[0].scatterX < 0);
    assert.ok(two.poses[1].scatterX > 0);
  }

  // 4 projects occupy distinct quadrants and stay strictly inside stage bounds
  for (const width of [342, 390, 768, 1024, 1360]) {
    const layout = computePhotoStackLayout(width, 4);
    assert.equal(layout.poses.length, 4);
    assert.equal(layout.shouldScatter, true);

    for (const pose of layout.poses) {
      assert.ok(pose.dropStartY < -layout.stageH / 2);
      assert.ok(Math.abs(pose.stackX) <= 12);
      assert.ok(Math.abs(pose.stackY) <= 10);
      assert.ok(Math.abs(pose.stackRotation) <= 6);

      const box = getRotatedBoundingBox(
        layout.cardW,
        layout.cardH,
        pose.scatterRotation
      );
      assert.ok(Math.abs(pose.scatterX) + box.width / 2 <= layout.stageW / 2 + 1);
      assert.ok(Math.abs(pose.scatterY) + box.height / 2 <= layout.stageH / 2 + 1);
    }

    const distinctKeys = new Set(
      layout.poses.map((p) => `${Math.sign(p.scatterX)},${Math.sign(p.scatterY)}`)
    );
    assert.equal(distinctKeys.size, 4);
  }

  // Dynamic sets (2, 3, 5, 6, 7, 10, 12) stay strictly bounded and readable without excessive overlap
  for (const width of [360, 768, 1280]) {
    for (const count of [2, 3, 5, 6, 7, 10, 12]) {
      const layout = computePhotoStackLayout(width, count);
      assert.equal(layout.poses.length, count);
      assert.equal(layout.shouldScatter, true);
      if (count > 6) {
        assert.ok(layout.rows >= 2);
      }

      for (const pose of layout.poses) {
        assert.ok(pose.dropStartY < -layout.stageH / 2);
        const box = getRotatedBoundingBox(
          layout.cardW,
          layout.cardH,
          pose.scatterRotation
        );
        assert.ok(
          Math.abs(pose.scatterX) + box.width / 2 <= layout.stageW / 2 + 1,
          `Out of X bounds for count=${count}, width=${width}`
        );
        assert.ok(
          Math.abs(pose.scatterY) + box.height / 2 <= layout.stageH / 2 + 1,
          `Out of Y bounds for count=${count}, width=${width}`
        );
      }

      // Ensure no two cards are heavily buried on top of each other
      for (let i = 0; i < layout.poses.length; i++) {
        for (let j = i + 1; j < layout.poses.length; j++) {
          const a = layout.poses[i];
          const b = layout.poses[j];
          const overlapX = Math.max(
            0,
            layout.cardW - Math.abs(a.scatterX - b.scatterX)
          );
          const overlapY = Math.max(
            0,
            layout.cardH - Math.abs(a.scatterY - b.scatterY)
          );
          const overlapRatio = (overlapX * overlapY) / (layout.cardW * layout.cardH);
          assert.ok(
            overlapRatio < 0.08,
            `Excessive overlap (${overlapRatio.toFixed(2)}) for count=${count}, width=${width}`
          );
        }
      }
    }
  }
});
