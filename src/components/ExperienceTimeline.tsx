import type { RefObject } from "react";
import type { ExperienceItem } from "../data/experience";
import {
  computeTimelineFillFromProgress,
  computeTimelineTrackInsetPercent,
  extractPeriodHeadline,
  formatExperiencePeriod,
} from "../utils/experience";

export interface ExperienceTimelineProps {
  items: ExperienceItem[];
  activeIndex: number;
  /** Ref directly animated via compositor `scaleX` by the single ScrollTrigger loop. */
  fillBarRef: RefObject<HTMLDivElement | null>;
  /** Initial progress fallback (0..1) for first paint / reduced motion. */
  initialProgress?: number;
  onSelect: (index: number) => void;
}

/**
 * Minimal horizontal timeline positioned strictly above the expanding panels.
 *
 * Line alignment guarantee:
 * Every column has equal flex share (`flex-1`), so placing the line track at
 * `left: 50/N %` and `right: 50/N %` mathematically anchors the start at the
 * exact center of the first marker and the end at the exact center of the last.
 * Positioning the track at `bottom-[11.5px]` aligns it precisely through the
 * center of the fixed `h-6` (24px) marker row regardless of label line wrapping.
 */
export function ExperienceTimeline({
  items,
  activeIndex,
  fillBarRef,
  initialProgress = 0,
  onSelect,
}: ExperienceTimelineProps) {
  const count = items.length;
  if (count === 0) return null;

  const insetPct = computeTimelineTrackInsetPercent(count);
  const initialScale = computeTimelineFillFromProgress(initialProgress, count);
  const needsMobileScroll = count > 4;

  return (
    <nav
      aria-label="Linha do tempo de experiências profissionais"
      className="w-full overflow-x-auto pb-1"
    >
      <div
        className={`relative mx-auto w-full ${
          needsMobileScroll ? "min-w-[440px] md:min-w-0" : ""
        }`}
      >
        {/* Connecting horizontal track anchored strictly between first and last marker centers */}
        {count > 1 && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-[12px] h-px -translate-y-1/2 bg-white/15"
            style={{
              left: `${insetPct}%`,
              right: `${insetPct}%`,
            }}
          >
            <div
              ref={fillBarRef}
              data-testid="experience-timeline-fill"
              className="h-full w-full origin-left bg-[#FAFAFA] will-change-transform"
              style={{
                transform: `scaleX(${initialScale})`,
              }}
            />
          </div>
        )}

        <ol
          role="list"
          className="relative z-10 flex w-full items-end"
        >
          {items.map((item, idx) => {
            const isActive = idx === activeIndex;
            const isPassed = idx < activeIndex;
            const fullPeriod = formatExperiencePeriod(
              item.startDate,
              item.endDate,
              item.current
            );
            const compactPeriod = extractPeriodHeadline(
              item.startDate,
              item.endDate,
              item.current
            );

            return (
              <li
                key={item.id}
                className="flex min-w-0 flex-1 flex-col items-center"
              >
                <button
                  type="button"
                  data-testid={`timeline-marker-${idx}`}
                  aria-current={isActive ? "step" : undefined}
                  aria-label={`${item.company} — ${item.role}${
                    fullPeriod ? ` (${fullPeriod})` : ""
                  }`}
                  onClick={() => onSelect(idx)}
                  className="group flex w-full flex-col items-center text-center focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[#FAFAFA]"
                >
                  {/* Metadata strictly above the connecting line — never crossed */}
                  <span className="mb-3 flex max-w-full flex-col items-center gap-0.5 px-0.5 sm:mb-3.5 sm:px-2.5">
                    <span
                      className={`hidden max-w-full truncate text-[12px] font-medium tracking-[0.02em] transition-colors duration-300 md:block ${
                        isActive
                          ? "text-[#FAFAFA]"
                          : isPassed
                            ? "text-[#D4D4D4] group-hover:text-[#FAFAFA]"
                            : "text-[#737373] group-hover:text-[#D4D4D4]"
                      }`}
                    >
                      {item.company}
                    </span>
                    <span
                      className={`max-w-full whitespace-nowrap text-[10px] uppercase tracking-[0.05em] tabular-nums transition-colors duration-300 sm:text-[11px] sm:tracking-[0.14em] ${
                        isActive
                          ? "text-[#FAFAFA] md:text-[#A3A3A3]"
                          : isPassed
                            ? "text-[#A3A3A3] group-hover:text-[#D4D4D4]"
                            : "text-[#737373] group-hover:text-[#A3A3A3]"
                      }`}
                    >
                      {compactPeriod || item.index}
                    </span>
                  </span>

                  {/* Fixed-height marker row so dot center always aligns dead-on the line */}
                  <span className="flex h-6 w-6 items-center justify-center">
                    <span
                      aria-hidden="true"
                      className={`block rounded-full transition-all duration-300 ease-out ${
                        isActive
                          ? "h-3 w-3 bg-[#FAFAFA] ring-4 ring-[#FAFAFA]/20"
                          : isPassed
                            ? "h-2 w-2 bg-[#FAFAFA] group-hover:scale-125"
                            : "h-2 w-2 border border-white/40 bg-[#050505] group-hover:border-[#FAFAFA]/80"
                      }`}
                    />
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </nav>
  );
}
