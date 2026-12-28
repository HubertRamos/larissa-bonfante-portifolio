import type { ExperienceInput, ExperienceItem } from "../data/experience";

export function normalizeExperienceText(value?: string): string {
  return typeof value === "string" ? value.trim() : "";
}

export function formatExperiencePeriod(
  startDate: string,
  endDate?: string,
  current?: boolean
): string {
  const start = normalizeExperienceText(startDate);
  const end = normalizeExperienceText(endDate);

  if (!start && !end) return current ? "Atual" : "";
  if (!start) return end;
  if (end) {
    return start.toLowerCase() === end.toLowerCase()
      ? start
      : `${start} — ${end}`;
  }
  return current ? `${start} — Atual` : start;
}

/**
 * Produces a compact period headline ideal for narrow horizontal timeline markers.
 * Examples: "Mar 2023", "2024" -> "2023–2024"; "Jan 2024", current -> "2024–Atual".
 */
export function extractPeriodHeadline(
  startDate: string,
  endDate?: string,
  current?: boolean
): string {
  const extractToken = (value?: string): string => {
    const clean = normalizeExperienceText(value);
    if (!clean) return "";
    const yearMatch = clean.match(/\b(19|20)\d{2}\b/);
    return yearMatch ? yearMatch[0] : clean;
  };

  const start = extractToken(startDate);
  const end = extractToken(endDate);

  if (!start && !end) return current ? "Atual" : "";
  if (!start) return end;
  if (end) return start === end ? start : `${start}–${end}`;
  return current ? `${start}–Atual` : start;
}

export function hasSafeExperienceImage(src?: string): boolean {
  const clean = normalizeExperienceText(src);
  if (!clean) return false;
  return (
    clean.startsWith("/") ||
    clean.startsWith("https://") ||
    clean.startsWith("http://")
  );
}

export function buildExperienceItems(
  inputs: ExperienceInput[]
): ExperienceItem[] {
  return inputs.map((item, idx) => {
    const responsibilities = item.responsibilities
      ?.map((entry) => entry.trim())
      .filter(Boolean);
    const activities = item.activities
      ?.map((entry) => entry.trim())
      .filter(Boolean);

    return {
      ...item,
      company: item.company.trim(),
      role: item.role.trim(),
      startDate: item.startDate.trim(),
      endDate: normalizeExperienceText(item.endDate) || undefined,
      location: normalizeExperienceText(item.location) || undefined,
      description: normalizeExperienceText(item.description) || undefined,
      responsibilities:
        responsibilities && responsibilities.length > 0
          ? responsibilities
          : undefined,
      activities:
        activities && activities.length > 0 ? activities : undefined,
      logo: normalizeExperienceText(item.logo) || undefined,
      logoAlt: normalizeExperienceText(item.logoAlt) || undefined,
      index: String(idx + 1).padStart(2, "0"),
    };
  });
}

function clamp(value: number, min: number, max: number): number {
  if (!Number.isFinite(value)) return min;
  return Math.max(min, Math.min(max, value));
}

/**
 * Computes proportional scroll-runway height (in viewport-height units) for the
 * sticky expanding-panels stage. Zero or one item uses natural height (no lock).
 */
export function computeExperienceRunwayVh(count: number): number {
  if (count <= 1) return 0;
  // ~72vh per transition gives unhurried scroll rhythm without trapping the user
  return Math.min(620, Math.round(100 + (count - 1) * 72));
}

/**
 * Maps continuous runway scroll progress (0..1) into the active experience index (0..count-1),
 * aligned symmetrically with timeline marker centers at `i / (count - 1)`.
 */
export function computeActiveExperienceFromProgress(
  progress: number,
  count: number
): number {
  if (count <= 0) return -1;
  if (count === 1) return 0;
  const p = clamp(progress, 0, 1);
  return Math.min(count - 1, Math.round(p * (count - 1)));
}

/**
 * Maps a selected experience index back to the exact scroll progress stop (0..1)
 * corresponding to the center of that timeline marker.
 */
export function computeExperienceScrollProgressForIndex(
  index: number,
  count: number
): number {
  if (count <= 1) return 0;
  const safeIdx = clamp(Math.round(index), 0, count - 1);
  return safeIdx / (count - 1);
}

/**
 * Computes progressive timeline fill ratio (0..1) spanning EXACTLY from the center
 * of the first marker (0) to the center of the last marker (1).
 */
export function computeTimelineFillFromProgress(
  progress: number,
  count: number
): number {
  if (count <= 1) return count === 1 ? 1 : 0;
  return clamp(progress, 0, 1);
}

/**
 * Computes discrete marker-aligned fill percentage (0..100) for a given active index.
 */
export function computeTimelineFillPercent(
  activeIndex: number,
  count: number
): number {
  if (count <= 1) return count === 1 ? 100 : 0;
  const safeIdx = clamp(activeIndex, 0, count - 1);
  return (safeIdx / (count - 1)) * 100;
}

/**
 * Computes exact horizontal track inset percentage so the timeline connecting line
 * starts at the center of marker 0 and ends at the center of marker (count - 1).
 */
export function computeTimelineTrackInsetPercent(count: number): number {
  if (count <= 1) return 50;
  return 50 / count;
}

/**
 * Computes smooth flex-grow weight for expanding horizontal panels.
 * Weights stay stable while the active card pops forward in reading mode
 * so neighboring strips never shift or get pushed sideways.
 */
export function computePanelFlexWeight(
  index: number,
  activeIndex: number,
  count: number
): number {
  if (count <= 1) return 1;
  if (index === activeIndex) {
    return count <= 2 ? 3.8 : count <= 4 ? 4.8 : 5.4;
  }
  return count <= 3 ? 0.85 : 0.68;
}

/**
 * Computes the inclusive index range of panels visible on mobile so that
 * when collapsed (reading mode closed), the screen shows only the active panel
 * plus up to `maxClosedPanels` (default: 2) nearest collapsed strips.
 */
export function computeMobileVisiblePanelRange(
  activeIndex: number,
  count: number,
  maxClosedPanels = 2
): { start: number; end: number } {
  if (count <= 0) return { start: 0, end: -1 };
  const maxVisible = Math.min(count, Math.max(1, maxClosedPanels + 1));
  const safeActive = clamp(Math.round(activeIndex), 0, count - 1);
  const start = Math.max(0, Math.min(safeActive - 1, count - maxVisible));
  return { start, end: start + maxVisible - 1 };
}

/**
 * Combines responsibilities and activities without duplicating identical entries.
 */
export function getPanelHighlightLists(item: ExperienceItem): {
  responsibilities: string[];
  activities: string[];
} {
  return {
    responsibilities:
      item.responsibilities?.map((s) => s.trim()).filter(Boolean) ?? [],
    activities: item.activities?.map((s) => s.trim()).filter(Boolean) ?? [],
  };
}

/**
 * Safely wraps/clamps keyboard navigation between experiences.
 */
export function getNextExperienceIndex(
  currentIndex: number,
  count: number,
  direction: "prev" | "next"
): number {
  if (count <= 0) return -1;
  if (direction === "next") {
    return Math.min(count - 1, currentIndex + 1);
  }
  return Math.max(0, currentIndex - 1);
}

/**
 * Extracts a clean 4-digit year (or compact token) for the sticky rolling chapter display.
 * Prefers the start year so every milestone shows a crisp chronological anchor.
 */
export function extractTimelineAnchorYear(
  startDate: string,
  endDate?: string,
  current?: boolean
): { year: string; qualifier: string } {
  const startClean = normalizeExperienceText(startDate);
  const endClean = normalizeExperienceText(endDate);
  const startYear = startClean.match(/\b(19|20)\d{2}\b/)?.[0] ?? "";
  const endYear = endClean.match(/\b(19|20)\d{2}\b/)?.[0] ?? "";

  if (startYear) {
    if (current && !endYear) {
      return { year: startYear, qualifier: "Atual" };
    }
    if (endYear && endYear !== startYear) {
      return { year: startYear, qualifier: `— ${endYear}` };
    }
    return { year: startYear, qualifier: "" };
  }

  if (endYear) {
    return { year: endYear, qualifier: "" };
  }

  return {
    year: current ? "Atual" : startClean || "—",
    qualifier: "",
  };
}

/**
 * Determines which vertical timeline milestone is currently active based on measured
 * marker center coordinates (relative to the timeline container) and the current
 * reading focal position (also relative to the timeline container).
 */
export function computeVerticalActiveIndex(
  markerCenters: number[],
  localFocalY: number,
  leadOffsetPx = 28
): number {
  const count = markerCenters.length;
  if (count === 0) return -1;
  if (count === 1) return 0;

  let active = 0;
  for (let i = 0; i < count; i += 1) {
    if (markerCenters[i] <= localFocalY + leadOffsetPx) {
      active = i;
    } else {
      break;
    }
  }
  return active;
}

