function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

/**
 * Computes normalized vertical page scroll progress (0..1).
 * Safely returns 0 when the document does not overflow the viewport.
 */
export function computePageScrollProgress(
  scrollY: number,
  scrollHeight: number,
  innerHeight: number
): number {
  const safeScrollY = Number.isFinite(scrollY) ? Math.max(0, scrollY) : 0;
  const maxScroll = Math.max(
    0,
    (Number.isFinite(scrollHeight) ? scrollHeight : 0) -
      (Number.isFinite(innerHeight) ? innerHeight : 0)
  );
  if (maxScroll <= 0) return 0;
  return clamp(safeScrollY / maxScroll, 0, 1);
}

/**
 * Computes SVG strokeDashoffset from normalized progress (0..1) and circle circumference.
 */
export function computeRingDashOffset(
  progress: number,
  circumference: number
): number {
  const safeProgress = clamp(progress, 0, 1);
  const safeCirc = Number.isFinite(circumference)
    ? Math.max(0, circumference)
    : 0;
  return safeCirc * (1 - safeProgress);
}
