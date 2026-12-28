import type { ExperienceItem } from "../data/experience";
import {
  extractTimelineAnchorYear,
  formatExperiencePeriod,
} from "../utils/experience";

export interface ExperienceTimelineProps {
  items: ExperienceItem[];
  activeIndex: number;
  allExpanded: boolean;
  hasExpandableItems: boolean;
  onSelect: (index: number) => void;
  onToggleExpandAll: () => void;
}

/**
 * Sticky left editorial folio rail (desktop `lg+`) paired with the vertical
 * scroll-drawn spine. Displays a masked rolling Cormorant Garamond year plate,
 * tabular chapter counter, clickable chapter index, and expand-all control.
 */
export function ExperienceTimeline({
  items,
  activeIndex,
  allExpanded,
  hasExpandableItems,
  onSelect,
  onToggleExpandAll,
}: ExperienceTimelineProps) {
  const count = items.length;
  if (count === 0) return null;

  const safeActive = Math.max(0, Math.min(count - 1, activeIndex));
  const activeItem = items[safeActive];
  const activeAnchor = extractTimelineAnchorYear(
    activeItem.startDate,
    activeItem.endDate,
    activeItem.current
  );
  const activePeriod = formatExperiencePeriod(
    activeItem.startDate,
    activeItem.endDate,
    activeItem.current
  );

  return (
    <nav
      aria-label="Índice da linha do tempo de experiências"
      className="sticky top-28 flex flex-col"
    >
      {/* Rolling serif year plate */}
      <div className="flex flex-col">
        <div
          aria-live="polite"
          className="flex items-baseline gap-3 text-[11px] font-medium uppercase tracking-[0.2em] tabular-nums text-[#9A9A9A]"
        >
          <span>Capítulo</span>
          <span className="text-[#FAFAFA]">
            {String(safeActive + 1).padStart(2, "0")}
          </span>
          <span aria-hidden="true">/</span>
          <span>{String(count).padStart(2, "0")}</span>
        </div>

        <div className="mt-3 flex items-baseline gap-3">
          {/* Masked vertical slot roller (compositor-only transform) */}
          <div
            aria-hidden="true"
            className="h-[4.5rem] overflow-hidden xl:h-[5.25rem]"
          >
            <div
              className="flex flex-col transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] motion-reduce:transition-none will-change-transform"
              style={{
                transform: `translate3d(0, -${(safeActive * 100) / count}%, 0)`,
              }}
            >
              {items.map((item) => {
                const { year } = extractTimelineAnchorYear(
                  item.startDate,
                  item.endDate,
                  item.current
                );
                return (
                  <span
                    key={item.id}
                    className="flex h-[4.5rem] shrink-0 items-center font-display text-[4rem] font-light leading-none tracking-[-0.03em] lining-nums tabular-nums text-[#FAFAFA] xl:h-[5.25rem] xl:text-[4.75rem]"
                  >
                    {year}
                  </span>
                );
              })}
            </div>
          </div>

          {activeAnchor.qualifier && (
            <span className="whitespace-nowrap text-[11px] font-medium uppercase tracking-[0.18em] tabular-nums text-[#A3A3A3]">
              {activeAnchor.qualifier}
            </span>
          )}
        </div>

        {activePeriod && (
          <p className="mt-2 text-[12px] tracking-[0.04em] tabular-nums text-[#9A9A9A]">
            {activePeriod}
          </p>
        )}
      </div>

      {/* Subtle hairline divider */}
      <div className="my-7 h-px w-full bg-white/[0.12]" aria-hidden="true" />

      {/* Clickable chapter jump index */}
      {count > 1 && (
        <ol role="list" className="flex flex-col gap-1">
          {items.map((item, idx) => {
            const isActive = idx === safeActive;
            const isPassed = idx < safeActive;
            const { year } = extractTimelineAnchorYear(
              item.startDate,
              item.endDate,
              item.current
            );

            return (
              <li key={item.id}>
                <button
                  type="button"
                  data-testid={`timeline-marker-${idx}`}
                  aria-current={isActive ? "step" : undefined}
                  aria-label={`Ir para ${item.company} — ${item.role}`}
                  onClick={() => onSelect(idx)}
                  className="group flex min-h-[38px] w-full items-center gap-3 py-1.5 text-left transition-colors duration-200 focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[#FAFAFA]"
                >
                  {/* Animated hairline tick indicator */}
                  <span
                    aria-hidden="true"
                    className={`h-px shrink-0 origin-left transition-[transform,background-color,width] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                      isActive
                        ? "w-5 bg-[#FAFAFA]"
                        : isPassed
                          ? "w-3 bg-[#A3A3A3] group-hover:w-4 group-hover:bg-[#FAFAFA]"
                          : "w-3 bg-white/25 group-hover:w-4 group-hover:bg-white/60"
                    }`}
                  />

                  <span
                    className={`shrink-0 text-[11px] tabular-nums tracking-[0.14em] transition-colors duration-200 ${
                      isActive
                        ? "text-[#FAFAFA]"
                        : isPassed
                          ? "text-[#A3A3A3] group-hover:text-[#FAFAFA]"
                          : "text-[#8A8A8A] group-hover:text-[#D4D4D4]"
                    }`}
                  >
                    {year}
                  </span>

                  <span
                    className={`min-w-0 flex-1 truncate text-[12.5px] transition-colors duration-200 ${
                      isActive
                        ? "font-medium text-[#FAFAFA]"
                        : isPassed
                          ? "text-[#A3A3A3] group-hover:text-[#FAFAFA]"
                          : "text-[#8A8A8A] group-hover:text-[#D4D4D4]"
                    }`}
                  >
                    {item.company}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      )}

      {/* Quiet editorial expand/collapse all toggle */}
      {hasExpandableItems && count > 1 && (
        <div className="mt-7 border-t border-white/[0.1] pt-5">
          <button
            type="button"
            onClick={onToggleExpandAll}
            className="editorial-link whitespace-nowrap text-[11.5px] font-medium uppercase tracking-[0.16em] text-[#A3A3A3] transition-colors duration-200 hover:text-[#FAFAFA]"
          >
            {allExpanded ? "Recolher detalhes" : "Expandir tudo"}
          </button>
        </div>
      )}
    </nav>
  );
}
