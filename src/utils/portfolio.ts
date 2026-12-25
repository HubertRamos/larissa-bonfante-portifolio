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
  /** Base duration of each photograph's fall into the center stack (seconds) */
  dropDuration: 0.48,
  /** Base interval between consecutive drop starts (seconds) */
  dropInterval: 0.22,
  /** Brief physical settle pause after the last photo lands before simultaneous scatter (seconds) */
  settlePause: 0.08,
  /** Base duration of the simultaneous scatter burst (seconds) */
  scatterDuration: 0.9,
} as const;

export interface PhotoStackTiming {
  dropDuration: number;
  dropInterval: number;
  settlePause: number;
  scatterDuration: number;
  scatterStartTime: number;
}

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
  columns: number;
  rows: number;
  shouldScatter: boolean;
  timing: PhotoStackTiming;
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
 * Deterministic pseudo-random number in [-1, 1] so compositions feel organic
 * yet stay completely stable across renders and resizes.
 */
function seededSigned(index: number, salt: number): number {
  const value = Math.sin((index + 1) * 127.1 + salt * 311.7) * 43758.5453123;
  const frac = value - Math.floor(value);
  return frac * 2 - 1;
}

/**
 * Computes adaptive drop & scatter timing based on the real project count.
 * Small sets keep the tactile cadence; large sets automatically compress the
 * drop interval so the full sequence stays brisk and never drags.
 */
export function getPhotoStackTiming(cardCount: number): PhotoStackTiming {
  if (cardCount <= 0) {
    return {
      dropDuration: 0,
      dropInterval: 0,
      settlePause: 0,
      scatterDuration: 0,
      scatterStartTime: 0,
    };
  }

  if (cardCount === 1) {
    return {
      dropDuration: 0.52,
      dropInterval: 0,
      settlePause: 0,
      scatterDuration: 0,
      scatterStartTime: 0,
    };
  }

  const maxDropSpan = 1.05;
  const dropInterval =
    cardCount <= 4
      ? PHOTO_STACK_TIMING.dropInterval
      : Math.max(0.075, Math.min(PHOTO_STACK_TIMING.dropInterval, maxDropSpan / (cardCount - 1)));

  const dropDuration =
    cardCount >= 8 ? 0.42 : cardCount >= 5 ? 0.45 : PHOTO_STACK_TIMING.dropDuration;

  const settlePause = PHOTO_STACK_TIMING.settlePause;
  const scatterDuration = PHOTO_STACK_TIMING.scatterDuration;
  const scatterStartTime = (cardCount - 1) * dropInterval + dropDuration + settlePause;

  return {
    dropDuration,
    dropInterval,
    settlePause,
    scatterDuration,
    scatterStartTime,
  };
}

/**
 * Computes the timestamp (seconds) when the simultaneous scatter begins.
 * Every card starts moving at this exact instant (zero stagger).
 */
export function getScatterStartTime(cardCount: number): number {
  return getPhotoStackTiming(cardCount).scatterStartTime;
}

function clampOffset(
  value: number,
  halfStage: number,
  halfBox: number,
  padding: number
): number {
  const limit = Math.max(0, halfStage - halfBox - padding);
  return Math.max(-limit, Math.min(limit, value));
}

function chooseColumnCount(
  count: number,
  tier: PhotoStackLayout["tier"],
  stageW: number
): number {
  if (count <= 1) return 1;
  if (count === 2) return tier === "mobile" && stageW < 340 ? 1 : 2;
  if (count === 3) return tier === "mobile" ? 2 : 3;
  if (count === 4) return 2;
  if (count <= 6) return tier === "mobile" ? 2 : 3;
  if (tier === "mobile") return 2;
  if (tier === "tablet") return stageW >= 720 && count >= 7 ? 3 : 2;
  return stageW >= 1120 && count >= 8 ? 4 : 3;
}

function resolveCardOverlaps(
  items: Array<{ x: number; y: number; rot: number }>,
  cardW: number,
  cardH: number,
  halfStageW: number,
  halfStageH: number,
  edgePad: number,
  minGap: number
): void {
  const boxes = items.map((item) => getRotatedBoundingBox(cardW, cardH, item.rot));
  const iterations = 18;

  for (let pass = 0; pass < iterations; pass++) {
    let moved = false;

    for (let i = 0; i < items.length; i++) {
      for (let j = i + 1; j < items.length; j++) {
        const a = items[i];
        const b = items[j];
        const ba = boxes[i];
        const bb = boxes[j];

        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const minX = (ba.width + bb.width) / 2 + minGap;
        const minY = (ba.height + bb.height) / 2 + minGap;

        const overlapX = minX - Math.abs(dx);
        const overlapY = minY - Math.abs(dy);

        if (overlapX > 0 && overlapY > 0) {
          moved = true;
          if (overlapX < overlapY) {
            const sign = dx === 0 ? (i % 2 === 0 ? 1 : -1) : Math.sign(dx);
            const push = overlapX / 2 + 0.5;
            a.x -= sign * push;
            b.x += sign * push;
          } else {
            const sign = dy === 0 ? (i % 2 === 0 ? 1 : -1) : Math.sign(dy);
            const push = overlapY / 2 + 0.5;
            a.y -= sign * push;
            b.y += sign * push;
          }
        }
      }
    }

    for (let i = 0; i < items.length; i++) {
      items[i].x = clampOffset(items[i].x, halfStageW, boxes[i].width / 2, edgePad);
      items[i].y = clampOffset(items[i].y, halfStageH, boxes[i].height / 2, edgePad);
    }

    if (!moved) break;
  }
}

/**
 * Pure dynamic layout calculator for the falling stack -> simultaneous scatter composition.
 * Adapts automatically to ANY project count (0, 1, 2, 3, 4, 5, 6, 7, 10, 15+)
 * and ANY screen size while keeping every rotated print strictly inside stage bounds
 * with organic variation and zero excessive overlap.
 */
export function computePhotoStackLayout(
  containerWidth: number,
  count: number
): PhotoStackLayout {
  const safeCount = Math.max(0, Math.floor(count));
  const stageW = Math.max(280, Math.round(containerWidth));
  const tier: PhotoStackLayout["tier"] =
    stageW < 640 ? "mobile" : stageW < 1024 ? "tablet" : "desktop";

  const timing = getPhotoStackTiming(safeCount);
  const edgePad = tier === "mobile" ? 10 : tier === "tablet" ? 16 : 20;

  if (safeCount === 0) {
    return {
      tier,
      stageW,
      stageH: 0,
      cardW: 0,
      cardH: 0,
      columns: 0,
      rows: 0,
      shouldScatter: false,
      timing,
      poses: [],
    };
  }

  // Single featured project: falls directly into center with zero artificial stack or scatter
  if (safeCount === 1) {
    const cardW =
      tier === "mobile"
        ? Math.min(stageW - 12, 420)
        : tier === "tablet"
          ? Math.min(stageW * 0.78, 560)
          : Math.min(stageW * 0.62, 680);
    const cardH = Math.round(cardW * (tier === "mobile" ? 0.68 : 0.625));
    const stageH = cardH + (tier === "mobile" ? 36 : 56);
    const halfStageH = stageH / 2;

    return {
      tier,
      stageW,
      stageH,
      cardW: Math.round(cardW),
      cardH,
      columns: 1,
      rows: 1,
      shouldScatter: false,
      timing,
      poses: [
        {
          stackX: 0,
          stackY: 0,
          stackRotation: 0,
          scatterX: 0,
          scatterY: 0,
          scatterRotation: 0,
          dropStartY: -Math.round(halfStageH + cardH + 120),
          dropStartX: 0,
          dropStartRotation: 0,
        },
      ],
    };
  }

  const columns = chooseColumnCount(safeCount, tier, stageW);
  const rows = Math.ceil(safeCount / columns);
  const gapX = tier === "mobile" ? 18 : tier === "tablet" ? 30 : 42;
  const gapY = tier === "mobile" ? 28 : tier === "tablet" ? 40 : 48;
  const organicMarginX = tier === "mobile" ? 10 : tier === "tablet" ? 22 : 34;
  const organicMarginY = tier === "mobile" ? 14 : tier === "tablet" ? 26 : 36;

  // Derive responsive card width from real available width, columns, and safe organic room
  const maxRawCardW = Math.floor(
    (stageW - edgePad * 2 - (columns - 1) * gapX - organicMarginX * 2) / columns
  );

  let cardW: number;
  let aspectRatio: number;

  if (tier === "mobile") {
    const cap = safeCount === 2 ? 176 : safeCount === 3 ? 148 : 144;
    cardW = Math.min(cap, Math.max(108, maxRawCardW));
    aspectRatio = safeCount === 2 ? 0.92 : 0.94;
  } else if (tier === "tablet") {
    const cap = safeCount === 2 ? 300 : safeCount === 3 ? 236 : safeCount === 4 ? 256 : 226;
    cardW = Math.min(cap, Math.max(164, maxRawCardW));
    aspectRatio = 0.78;
  } else {
    const cap =
      safeCount === 2
        ? 360
        : safeCount === 3
          ? 300
          : safeCount === 4
            ? 292
            : safeCount <= 6
              ? 282
              : 256;
    cardW = Math.min(cap, Math.max(188, maxRawCardW));
    aspectRatio = 0.76;
  }

  const cardH = Math.round(cardW * aspectRatio);

  // Compute adaptive stage height from actual rows + organic scatter room
  const extraRotPad = Math.round(cardW * 0.085);
  const verticalSpan =
    safeCount === 2
      ? Math.max(tier === "mobile" ? 320 : 420, cardH + organicMarginY * 4 + extraRotPad * 2)
      : safeCount === 3
        ? Math.max(
            tier === "mobile" ? 430 : 520,
            (tier === "mobile" ? 2 : 1.78) * (cardH + gapY) + organicMarginY * 2 + extraRotPad * 2
          )
        : Math.max(
            tier === "mobile" ? 430 : tier === "tablet" ? 540 : 588,
            rows * cardH + (rows - 1) * gapY + edgePad * 2 + organicMarginY * 2 + extraRotPad * 2
          );

  const stageH = Math.round(verticalSpan);
  const halfStageW = stageW / 2;
  const halfStageH = stageH / 2;

  const stackScale = tier === "mobile" ? 0.62 : tier === "tablet" ? 0.82 : 1;
  const rotRange = tier === "mobile" ? 3.8 : tier === "tablet" ? 4.8 : 5.6;

  // Build organic target coordinates tailored to count & tier
  const targets: Array<{ x: number; y: number; rot: number }> = [];

  if (safeCount === 2) {
    if (columns === 1) {
      targets.push(
        { x: -10, y: -(cardH * 0.56 + gapY * 0.5), rot: -3.2 },
        { x: 10, y: cardH * 0.56 + gapY * 0.5, rot: 2.8 }
      );
    } else {
      const spreadX = Math.min(halfStageW - cardW * 0.62 - edgePad, stageW * 0.23);
      const offsetY = tier === "mobile" ? 16 : 26;
      targets.push(
        { x: -spreadX, y: -offsetY, rot: tier === "mobile" ? -3.4 : -4.4 },
        { x: spreadX, y: offsetY, rot: tier === "mobile" ? 3.0 : 3.8 }
      );
    }
  } else if (safeCount === 3) {
    if (tier === "mobile") {
      const spreadX = Math.min(halfStageW - cardW * 0.56 - edgePad, stageW * 0.26);
      const rowY = cardH * 0.58 + gapY * 0.45;
      targets.push(
        { x: -spreadX, y: -rowY * 0.86, rot: -3.2 },
        { x: spreadX, y: -rowY * 0.66, rot: 3.1 },
        { x: 6, y: rowY * 0.84, rot: -2.1 }
      );
    } else {
      const spreadX = Math.min(halfStageW - cardW * 0.56 - edgePad, stageW * 0.29);
      const liftY = Math.min(halfStageH - cardH * 0.56 - edgePad, stageH * 0.19);
      targets.push(
        { x: -spreadX, y: -liftY * 0.72, rot: -4.6 },
        { x: spreadX, y: -liftY * 0.42, rot: 4.1 },
        { x: Math.round(stageW * 0.02), y: liftY * 1.05, rot: -2.2 }
      );
    }
  } else if (safeCount === 4) {
    // Organic asymmetric quadrilateral guaranteeing 4 distinct quadrants on every viewport
    const xBase = stageW * (tier === "mobile" ? 0.26 : tier === "tablet" ? 0.26 : 0.27);
    const yBase = stageH * (tier === "mobile" ? 0.24 : 0.23);
    const quad = [
      { x: -xBase * 1.06, y: -yBase * 1.04, rot: -rotRange },
      { x: xBase * 0.94, y: -yBase * 0.9, rot: rotRange * 0.82 },
      { x: -xBase * 0.86, y: yBase * 0.96, rot: rotRange * 0.62 },
      { x: xBase * 1.06, y: yBase * 1.04, rot: -rotRange * 0.86 },
    ];
    targets.push(...quad);
  } else {
    // Generalized staggered multi-row organic distribution for 5, 6, 7, 10, 15+ projects
    const cellW = cardW + gapX;
    const cellH = cardH + gapY;
    const totalGridH = (rows - 1) * cellH;

    for (let i = 0; i < safeCount; i++) {
      const row = Math.floor(i / columns);
      const col = i % columns;
      const itemsInRow =
        row === rows - 1 ? safeCount - row * columns : columns;
      const rowWidth = (itemsInRow - 1) * cellW;

      const baseX = -rowWidth / 2 + col * cellW;
      const baseY = -totalGridH / 2 + row * cellH;

      // Subtle alternating row offset + seeded editorial drift so it feels curated, never rigid
      const rowDriftX =
        rows > 1 && itemsInRow === columns
          ? (row % 2 === 0 ? -1 : 1) * Math.min(18, gapX * 0.36)
          : 0;
      const jitterX = seededSigned(i, 1.3) * Math.min(20, organicMarginX * 0.65);
      const jitterY =
        seededSigned(i, 2.7) * Math.min(26, organicMarginY * 0.72) +
        (col % 2 === 0 ? -8 : 8) * (tier === "mobile" ? 0.5 : 1);

      const rotSign = i % 2 === 0 ? -1 : 1;
      const rotMag = 1.9 + Math.abs(seededSigned(i, 4.1)) * (rotRange - 1.9);

      targets.push({
        x: baseX + rowDriftX + jitterX,
        y: baseY + jitterY,
        rot: Number((rotSign * rotMag).toFixed(2)),
      });
    }
  }

  // Prevent destructive overlaps while keeping every rotated print strictly inside stage bounds
  const minGap = tier === "mobile" ? 8 : 14;
  resolveCardOverlaps(targets, cardW, cardH, halfStageW, halfStageH, edgePad, minGap);

  const poses: StackCardPose[] = targets.map((target, i) => {
    const stackX = Math.round(seededSigned(i, 5.1) * 10 * stackScale);
    const stackY = Math.round(seededSigned(i, 6.7) * 8 * stackScale);
    const stackRotation = Number((seededSigned(i, 8.3) * 5.2).toFixed(2));

    const dropStartY = -Math.round(
      halfStageH + cardH + 130 + (i % 3) * 28
    );
    const dropStartX = stackX + (i % 2 === 0 ? -12 : 12);
    const dropStartRotation = Number(
      (stackRotation + (i % 2 === 0 ? -3.5 : 3.5)).toFixed(2)
    );

    return {
      stackX,
      stackY,
      stackRotation,
      scatterX: Math.round(target.x),
      scatterY: Math.round(target.y),
      scatterRotation: Number(target.rot.toFixed(2)),
      dropStartY,
      dropStartX,
      dropStartRotation,
    };
  });

  return {
    tier,
    stageW,
    stageH,
    cardW,
    cardH,
    columns,
    rows,
    shouldScatter: true,
    timing,
    poses,
  };
}
