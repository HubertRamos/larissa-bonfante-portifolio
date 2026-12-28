import { Plus } from "lucide-react";
import type { ExperienceItem } from "../data/experience";
import {
  formatExperiencePeriod,
  getPanelHighlightLists,
  hasSafeExperienceImage,
} from "../utils/experience";

export interface ExperiencePanelProps {
  item: ExperienceItem;
  index: number;
  isActive: boolean;
  isPassed: boolean;
  isExpanded: boolean;
  showSpineNode: boolean;
  onFocusNode: (index: number) => void;
  onToggleExpand: (index: number) => void;
  registerMarker?: (index: number, el: HTMLElement | null) => void;
  registerChapter?: (index: number, el: HTMLElement | null) => void;
}

/**
 * Editorial vertical chronicle chapter aligned to the scroll-drawn spine.
 * Renders all primary context (period, company, optional logo, role, summary)
 * immediately at AA contrast, and smoothly expands detailed numbered lists
 * (`Responsabilidades` / `Atividades`) inline without shifting or trapping scroll.
 */
export function ExperiencePanel({
  item,
  index,
  isActive,
  isPassed,
  isExpanded,
  showSpineNode,
  onFocusNode,
  onToggleExpand,
  registerMarker,
  registerChapter,
}: ExperiencePanelProps) {
  const period = formatExperiencePeriod(
    item.startDate,
    item.endDate,
    item.current
  );
  const hasLogo = hasSafeExperienceImage(item.logo);
  const { responsibilities, activities } = getPanelHighlightLists(item);
  const hasDetails = responsibilities.length > 0 || activities.length > 0;
  const detailsId = `experience-details-${item.id}`;

  return (
    <article
      ref={(el) => registerChapter?.(index, el)}
      id={`experiencia-${item.id}`}
      data-testid={`experience-panel-${index}`}
      data-active={isActive ? "true" : "false"}
      data-expanded={isExpanded ? "true" : "false"}
      className="group relative flex w-full items-stretch gap-4 sm:gap-6 md:gap-9"
    >
      {/* Left diamond node column centered dead-on the vertical spine */}
      {showSpineNode && (
        <div className="relative flex w-7 shrink-0 justify-center md:w-8">
          <div className="pt-[1.125rem] md:pt-[1.875rem]">
            <button
              ref={(el) => registerMarker?.(index, el)}
              type="button"
              data-testid={`timeline-node-${index}`}
              aria-current={isActive ? "step" : undefined}
              aria-label={`Destacar experiência ${item.index}: ${item.company} — ${item.role}`}
              onClick={() => onFocusNode(index)}
              className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-none focus-visible:outline-1 focus-visible:outline-offset-[-4px] focus-visible:outline-[#FAFAFA]"
            >
              {/* Crisp double-frame outer rotated diamond for the active chapter */}
              <span
                aria-hidden="true"
                className={`absolute h-[18px] w-[18px] rotate-45 border transition-[transform,opacity,border-color] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
                  isActive
                    ? "scale-100 border-[#FAFAFA]/80 opacity-100"
                    : "scale-50 border-white/30 opacity-0 group-hover:scale-90 group-hover:opacity-60"
                }`}
              />
              {/* Core geometric diamond pin */}
              <span
                aria-hidden="true"
                className={`relative block h-2.5 w-2.5 rotate-45 border transition-[transform,background-color,border-color] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
                  isActive
                    ? "scale-100 border-[#FAFAFA] bg-[#FAFAFA]"
                    : isPassed
                      ? "scale-90 border-[#FAFAFA] bg-[#FAFAFA]"
                      : "scale-90 border-white/45 bg-[#050505] group-hover:border-[#FAFAFA]"
                }`}
              />
            </button>
          </div>
        </div>
      )}

      {/* Open editorial monograph row separated by a single top hairline */}
      <div
        className={`min-w-0 flex-1 border-t py-8 transition-colors duration-300 md:py-11 ${
          isActive
            ? "border-white/[0.28]"
            : "border-white/[0.12] group-hover:border-white/[0.2]"
        }`}
      >
        {/* Top unboxed metadata row + optional dynamic logo */}
        <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2.5">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] uppercase tracking-[0.16em] tabular-nums md:text-[11.5px]">
            <span
              className={`font-medium transition-colors duration-300 ${
                isActive ? "text-[#FAFAFA]" : "text-[#A3A3A3]"
              }`}
            >
              {item.index}
            </span>

            {period && (
              <>
                <span aria-hidden="true" className="text-white/25">
                  ·
                </span>
                <span
                  className={`transition-colors duration-300 ${
                    isActive ? "text-[#E5E5E5]" : "text-[#9A9A9A]"
                  }`}
                >
                  {period}
                </span>
              </>
            )}

            {item.location && (
              <>
                <span aria-hidden="true" className="text-white/25">
                  ·
                </span>
                <span className="text-[#949494]">{item.location}</span>
              </>
            )}
          </div>

          {hasLogo && (
            <div
              className={`flex shrink-0 items-center justify-center border border-white/[0.14] bg-white/[0.03] px-2.5 py-1.5 transition-opacity duration-300 ${
                isActive ? "opacity-100" : "opacity-75 group-hover:opacity-100"
              }`}
            >
              <img
                src={item.logo}
                alt={item.logoAlt || `Logo de ${item.company}`}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                className={`block h-4 w-auto max-w-[96px] object-contain md:h-5 md:max-w-[112px] ${
                  item.logoInvert ? "invert brightness-110" : ""
                }`}
              />
            </div>
          )}
        </div>

        {/* Company + oversized editorial role headline */}
        <div className="mt-5 md:mt-6">
          <p
            className={`text-[12px] font-medium uppercase tracking-[0.18em] transition-colors duration-300 md:text-[12.5px] ${
              isActive
                ? "text-[#D4D4D4]"
                : "text-[#9A9A9A] group-hover:text-[#D4D4D4]"
            }`}
          >
            {item.company}
          </p>

          <h3
            className={`mt-2 max-w-3xl font-display text-[clamp(1.85rem,5.2vw,2.6rem)] font-normal leading-[1.06] tracking-[-0.015em] transition-[color,transform] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none md:text-[clamp(2.25rem,3.3vw,3.05rem)] md:leading-[1.03] ${
              isActive
                ? "translate-x-0 text-[#FAFAFA] md:translate-x-1"
                : "text-[#D4D4D4] group-hover:text-[#FAFAFA] md:group-hover:translate-x-1"
            }`}
          >
            {item.role}
          </h3>
        </div>

        {/* Editorial summary */}
        {item.description && (
          <p
            className={`mt-4 max-w-[62ch] text-[14.5px] leading-[1.72] transition-colors duration-300 md:mt-5 md:text-[15.5px] ${
              isActive
                ? "text-[#D4D4D4]"
                : "text-[#A3A3A3] group-hover:text-[#CCCCCC]"
            }`}
          >
            {item.description}
          </p>
        )}

        {/* Inline expand trigger & smooth monograph drawer */}
        {hasDetails && (
          <div className="mt-6 md:mt-7">
            <button
              type="button"
              data-testid={`experience-toggle-${index}`}
              aria-expanded={isExpanded}
              aria-controls={detailsId}
              onClick={() => onToggleExpand(index)}
              className="group/btn inline-flex min-h-[44px] items-center gap-2.5 whitespace-nowrap py-2 pr-3 text-[11.5px] font-medium uppercase tracking-[0.18em] text-[#D4D4D4] transition-colors duration-200 hover:text-[#FAFAFA] focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[#FAFAFA] sm:min-h-[38px]"
            >
              <span className="editorial-link">
                {isExpanded ? "Ocultar detalhes" : "Ver atribuições"}
              </span>
              <Plus
                aria-hidden="true"
                strokeWidth={1.5}
                className={`h-3.5 w-3.5 shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
                  isExpanded
                    ? "rotate-45 text-[#FAFAFA]"
                    : "rotate-0 text-[#A3A3A3] group-hover/btn:text-[#FAFAFA]"
                }`}
              />
            </button>

            <div
              id={detailsId}
              role="region"
              aria-label={`Detalhes de ${item.company}`}
              className={`grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none ${
                isExpanded
                  ? "grid-rows-[1fr] opacity-100"
                  : "grid-rows-[0fr] opacity-0"
              }`}
            >
              <div className="overflow-hidden">
                <div className="mt-4 grid grid-cols-1 gap-8 border-t border-white/[0.1] pt-6 md:grid-cols-2 md:gap-12 md:pt-7">
                  {responsibilities.length > 0 && (
                    <div>
                      <h4 className="mb-4 text-[11px] font-medium uppercase tracking-[0.2em] text-[#9A9A9A]">
                        Responsabilidades
                      </h4>
                      <ol className="space-y-3 text-[13.5px] leading-[1.65] text-[#D4D4D4] md:text-[14px]">
                        {responsibilities.map((entry, rIdx) => (
                          <li
                            key={rIdx}
                            className="flex items-baseline gap-3.5"
                          >
                            <span
                              aria-hidden="true"
                              className="w-5 shrink-0 text-[11px] tabular-nums tracking-[0.08em] text-[#8A8A8A]"
                            >
                              {String(rIdx + 1).padStart(2, "0")}
                            </span>
                            <span className="min-w-0 flex-1">{entry}</span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}

                  {activities.length > 0 && (
                    <div>
                      <h4 className="mb-4 text-[11px] font-medium uppercase tracking-[0.2em] text-[#9A9A9A]">
                        Atividades
                      </h4>
                      <ol className="space-y-3 text-[13.5px] leading-[1.65] text-[#D4D4D4] md:text-[14px]">
                        {activities.map((entry, aIdx) => (
                          <li
                            key={aIdx}
                            className="flex items-baseline gap-3.5"
                          >
                            <span
                              aria-hidden="true"
                              className="w-5 shrink-0 text-[11px] tabular-nums tracking-[0.08em] text-[#8A8A8A]"
                            >
                              {String(aIdx + 1).padStart(2, "0")}
                            </span>
                            <span className="min-w-0 flex-1">{entry}</span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </article>
  );
}
