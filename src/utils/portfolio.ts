import type { PortfolioProject, ProjectCategory, SocialLink } from "../data/portfolioData";

export interface BriefEvaluationResponse {
  minimalistFit: {
    probability: number;
    confidence: number;
  };
  category: {
    choice: string;
    confidence: number;
    probabilities: Record<string, number>;
  };
  clarity: {
    score: number;
    maxScore: number;
    confidence: number;
    legend: Record<string, string>;
    probabilities: Record<string, number>;
  };
}

export const CATEGORY_LABELS: Record<string, string> = {
  identidade: "Identidade",
  editorial: "Editorial",
  digital: "Digital",
  direcao_de_arte: "Direção de Arte",
  other: "Outra categoria",
};

export function filterProjectsByCategory(
  projects: PortfolioProject[],
  category: ProjectCategory
): PortfolioProject[] {
  if (category === "Todos") {
    return projects;
  }
  return projects.filter((project) => project.category === category);
}

export function getAdjacentProjectIndex(
  currentIndex: number,
  total: number,
  direction: "prev" | "next"
): number {
  if (total <= 0) {
    return -1;
  }
  if (direction === "next") {
    return (currentIndex + 1) % total;
  }
  return (currentIndex - 1 + total) % total;
}

export function getCopyrightLine(name: string, rightsText: string, year = new Date().getFullYear()): string {
  return `© ${year} ${name}. ${rightsText}`;
}

export function hasConfiguredUrl(link: Pick<SocialLink, "href">): boolean {
  const trimmed = link.href.trim();
  return trimmed.startsWith("https://") || trimmed.startsWith("http://") || trimmed.startsWith("mailto:");
}

export function hasConfiguredEmail(email: string): boolean {
  const trimmed = email.trim();
  return trimmed.length > 3 && trimmed.includes("@") && trimmed.includes(".");
}

export function formatProbabilityPercent(value: number): string {
  const clamped = Math.max(0, Math.min(1, value));
  return `${Math.round(clamped * 100)}%`;
}

export function formatCategoryChoice(choiceKey: string): string {
  return CATEGORY_LABELS[choiceKey] ?? choiceKey;
}

export function getTopScoredLevel(
  probabilities: Record<string, number>,
  legend: Record<string, string>
): { index: string; label: string; probability: number } | null {
  const entries = Object.entries(probabilities);
  if (entries.length === 0) {
    return null;
  }
  const sorted = [...entries].sort((a, b) => b[1] - a[1]);
  const [index, probability] = sorted[0];
  return {
    index,
    label: legend[index] ?? `Nível ${index}`,
    probability,
  };
}

export function getSortedCategoryProbabilities(
  probabilities: Record<string, number>
): Array<{ key: string; label: string; probability: number }> {
  return Object.entries(probabilities)
    .map(([key, probability]) => ({
      key,
      label: formatCategoryChoice(key),
      probability,
    }))
    .sort((a, b) => b.probability - a.probability);
}

export const PHOTO_STACK_TIMING = {
  /** Duration of each photograph's fall into the center stack (seconds) */
  dropDuration: 0.48,
  /** Interval between consecutive drop starts (seconds) */
  dropInterval: 0.22,
  /** Brief physical settle pause after the last photo lands before simultaneous scatter (seconds) */
  settlePause: 0.08,
  /** Duration of the simultaneous scatter burst (seconds) */
  scatterDuration: 0.9,
} as const;

export interface StackCardPose {
  /** Offset from stage center while piled in the stack */
  stackX: number;
  stackY: number;
  stackRotation: number;
  /** Offset from stage center after simultaneous scatter */
  scatterX: number;
  scatterY: number;
  scatterRotation: number;
  /** Initial drop Y offset above the stage center (always negative, outside top edge) */
  dropStartY: number;
  /** Subtle horizontal drift while falling straight down */
  dropStartX: number;
  /** Slight rotation angle as the print enters the fall */
  dropStartRotation: number;
}

export interface PhotoStackLayout {
  tier: "mobile" | "tablet" | "desktop";
  stageW: number;
  stageH: number;
  cardW: number;
  cardH: number;
  poses: StackCardPose[];
}

export function getRotatedBoundingBox(
  width: number,
  height: number,
  angleDeg: number
): { width: number; height: number } {
  const rad = (Math.abs(angleDeg) * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  return {
    width: width * cos + height * sin,
    height: width * sin + height * cos,
  };
}

/**
 * Computes the timestamp (seconds) when the simultaneous scatter begins.
 * Every card starts moving at this exact instant (zero stagger).
 */
export function getScatterStartTime(cardCount: number): number {
  if (cardCount <= 0) return 0;
  return (
    (cardCount - 1) * PHOTO_STACK_TIMING.dropInterval +
    PHOTO_STACK_TIMING.dropDuration +
    PHOTO_STACK_TIMING.settlePause
  );
}

const STACK_OFFSETS: ReadonlyArray<{ x: number; y: number; rot: number }> = [
  { x: -10, y: 6, rot: -5.2 },
  { x: 9, y: -4, rot: 4.1 },
  { x: -6, y: -7, rot: -2.6 },
  { x: 5, y: 5, rot: 2.2 },
  { x: -3, y: 2, rot: -3.4 },
  { x: 4, y: -3, rot: 3.1 },
];

const DESKTOP_SCATTER_PRESETS_4: ReadonlyArray<{
  xFrac: number;
  yFrac: number;
  rot: number;
}> = [
  { xFrac: -0.31, yFrac: -0.25, rot: -5.5 },
  { xFrac: 0.25, yFrac: -0.24, rot: 4.4 },
  { xFrac: -0.21, yFrac: 0.25, rot: 3.2 },
  { xFrac: 0.30, yFrac: 0.24, rot: -4.6 },
];

const TABLET_SCATTER_PRESETS_4: ReadonlyArray<{
  xFrac: number;
  yFrac: number;
  rot: number;
}> = [
  { xFrac: -0.27, yFrac: -0.24, rot: -4.8 },
  { xFrac: 0.26, yFrac: -0.21, rot: 4.2 },
  { xFrac: -0.24, yFrac: 0.24, rot: 3.2 },
  { xFrac: 0.27, yFrac: 0.22, rot: -4.1 },
];

const MOBILE_SCATTER_PRESETS_4: ReadonlyArray<{
  xFrac: number;
  yFrac: number;
  rot: number;
}> = [
  { xFrac: -0.27, yFrac: -0.25, rot: -3.6 },
  { xFrac: 0.27, yFrac: -0.21, rot: 3.2 },
  { xFrac: -0.26, yFrac: 0.23, rot: 2.8 },
  { xFrac: 0.27, yFrac: 0.25, rot: -3.4 },
];

function clampOffset(
  value: number,
  halfStage: number,
  halfBox: number,
  padding: number
): number {
  const limit = Math.max(0, halfStage - halfBox - padding);
  return Math.max(-limit, Math.min(limit, value));
}

/**
 * Pure layout calculator for the falling stack -> simultaneous scatter composition.
 * Ensures every card remains strictly inside the stage bounds across mobile, tablet, and desktop.
 */
export function computePhotoStackLayout(
  containerWidth: number,
  count: number
): PhotoStackLayout {
  const stageW = Math.max(280, Math.round(containerWidth));
  const tier: PhotoStackLayout["tier"] =
    stageW < 640 ? "mobile" : stageW < 1024 ? "tablet" : "desktop";

  let cardW: number;
  let cardH: number;
  let stageH: number;
  let edgePad: number;

  if (tier === "mobile") {
    cardW = Math.min(144, Math.max(118, Math.floor((stageW - 50) / 2)));
    cardH = Math.round(cardW * 0.96);
    const rows = Math.max(2, Math.ceil(Math.max(count, 1) / 2));
    stageH = Math.max(430, rows * (cardH + 54) + 46);
    edgePad = 10;
  } else if (tier === "tablet") {
    cardW = Math.min(250, Math.max(192, Math.round(stageW * 0.34)));
    cardH = Math.round(cardW * 0.8);
    const rows = Math.max(2, Math.ceil(Math.max(count, 1) / 2));
    stageH = Math.max(540, rows * (cardH + 58) + 64);
    edgePad = 16;
  } else {
    cardW = Math.min(286, Math.max(226, Math.round(stageW * 0.22)));
    cardH = Math.round(cardW * 0.78);
    const rows = Math.max(2, Math.ceil(Math.max(count, 1) / 2));
    stageH = Math.max(588, Math.min(680, rows * (cardH + 52) + 32));
    edgePad = 18;
  }

  const halfStageW = stageW / 2;
  const halfStageH = stageH / 2;

  const presets =
    tier === "mobile"
      ? MOBILE_SCATTER_PRESETS_4
      : tier === "tablet"
        ? TABLET_SCATTER_PRESETS_4
        : DESKTOP_SCATTER_PRESETS_4;

  const poses: StackCardPose[] = Array.from({ length: count }, (_, i) => {
    const stackSeed = STACK_OFFSETS[i % STACK_OFFSETS.length];
    const stackScale = tier === "mobile" ? 0.65 : tier === "tablet" ? 0.85 : 1;
    const stackX = Math.round(stackSeed.x * stackScale);
    const stackY = Math.round(stackSeed.y * stackScale);
    const stackRotation = stackSeed.rot;

    let rawX = 0;
    let rawY = 0;
    let rot = 0;

    if (count === 1) {
      rawX = 0;
      rawY = 0;
      rot = 0;
    } else if (count === 2) {
      rawX = i === 0 ? -stageW * 0.24 : stageW * 0.24;
      rawY = i === 0 ? -18 : 18;
      rot = i === 0 ? -4 : 3.5;
    } else if (count === 3) {
      const triad = [
        { xFrac: -0.28, yFrac: -0.18, rot: -4.5 },
        { xFrac: 0.28, yFrac: -0.14, rot: 4.0 },
        { xFrac: 0, yFrac: 0.22, rot: -2.0 },
      ][i];
      rawX = triad.xFrac * stageW;
      rawY = triad.yFrac * stageH;
      rot = triad.rot;
    } else if (count === 4) {
      const preset = presets[i];
      rawX = preset.xFrac * stageW;
      rawY = preset.yFrac * stageH;
      rot = preset.rot;
    } else {
      const angle = (i / count) * Math.PI * 2 - Math.PI * 0.72;
      const rx = stageW * (tier === "mobile" ? 0.25 : 0.31);
      const ry = stageH * 0.29;
      rawX = Math.cos(angle) * rx;
      rawY = Math.sin(angle) * ry;
      rot = ((i % 2 === 0 ? -1 : 1) * (2.6 + (i % 3) * 1.4));
    }

    const rotated = getRotatedBoundingBox(cardW, cardH, rot);
    const scatterX = Math.round(
      clampOffset(rawX, halfStageW, rotated.width / 2, edgePad)
    );
    const scatterY = Math.round(
      clampOffset(rawY, halfStageH, rotated.height / 2, edgePad)
    );

    const dropStartY = -Math.round(halfStageH + cardH + 140 + (i % 2) * 30);
    const dropStartX = stackX + (i % 2 === 0 ? -12 : 12);
    const dropStartRotation = stackRotation + (i % 2 === 0 ? -4 : 4);

    return {
      stackX,
      stackY,
      stackRotation,
      scatterX,
      scatterY,
      scatterRotation: rot,
      dropStartY,
      dropStartX,
      dropStartRotation,
    };
  });

  return { tier, stageW, stageH, cardW, cardH, poses };
}
