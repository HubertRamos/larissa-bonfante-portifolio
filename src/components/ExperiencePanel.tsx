import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import type { ExperienceItem } from "../data/experience";
import {
  computePanelFlexWeight,
  extractPeriodHeadline,
  formatExperiencePeriod,
  getPanelHighlightLists,
  hasSafeExperienceImage,
} from "../utils/experience";

export interface ExperiencePanelProps {
  item: ExperienceItem;
  index: number;
  total: number;
  isActive: boolean;
  isSelected: boolean;
  activeIndex: number;
  onSelect: (index: number) => void;
  onToggleSelect: (index: number) => void;
  onClearSelect: () => void;
}

/**
 * Architectural horizontal expanding panel (desktop) that adapts cleanly into
 * an intentional editorial accordion stack on mobile viewports.
 *
 * Background photography is intentionally omitted; an optional dynamic logo slot
 * adapts cleanly without reserving empty space when absent.
 *
 * Scroll lock behavior:
 * On desktop, internal card scrolling stays disabled (`overflow-hidden`) until
 * the user explicitly clicks the active card to select/unlock it for reading,
 * preventing accidental wheel trapping while scrolling the page timeline.
 */
export function ExperiencePanel({
  item,
  index,
  total,
  isActive,
  isSelected,
  activeIndex,
  onSelect,
  onToggleSelect,
  onClearSelect,
}: ExperiencePanelProps) {
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const [hasOverflow, setHasOverflow] = useState(false);

  const period = formatExperiencePeriod(
    item.startDate,
    item.endDate,
    item.current
  );
  const compactPeriod = extractPeriodHeadline(
    item.startDate,
    item.endDate,
    item.current
  );
  const hasLogo = hasSafeExperienceImage(item.logo);
  const { responsibilities, activities } = getPanelHighlightLists(item);
  const flexWeight = computePanelFlexWeight(index, activeIndex, total);

  // Detect whether active panel content exceeds viewport height so subtle hint appears only when helpful
  useEffect(() => {
    const el = scrollAreaRef.current;
    if (!el || !isActive) return undefined;

    const measure = () => {
      setHasOverflow(el.scrollHeight > el.clientHeight + 4);
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [isActive, item]);

  // Reset internal scroll smoothly to top when exiting selected reading mode
  useEffect(() => {
    if (!isSelected && scrollAreaRef.current) {
      scrollAreaRef.current.scrollTo({ top: 0, behavior: "smooth" });
    }
  }, [isSelected]);

  const handlePanelClick = () => {
    if (!isActive) {
      onSelect(index);
      return;
    }
    if (!isSelected) {
      onToggleSelect(index);
    }
  };

  return (
    <>
      {/* Desktop: side-by-side horizontal expanding panel */}
      <article
        data-testid={`experience-panel-${index}`}
        data-active={isActive ? "true" : "false"}
        data-selected={isSelected ? "true" : "false"}
        data-experience-selected={isSelected ? "true" : undefined}
        aria-expanded={isActive}
        style={{
          flexGrow: flexWeight,
          flexBasis: "0%",
        }}
        className={`group relative hidden h-full min-w-[68px] overflow-hidden border-r border-white/[0.1] transition-[flex-grow,background-color,border-color,box-shadow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] first:border-l md:flex ${
          isActive
            ? isSelected
              ? "z-20 cursor-auto border-white/55 bg-[#101014]/96 shadow-[0_0_0_1px_rgba(250,250,250,0.45),0_24px_64px_rgba(0,0,0,0.68)]"
              : "cursor-pointer bg-[#0B0B0E]/92 hover:border-white/[0.22] hover:bg-[#0D0D11]/95"
            : "cursor-pointer bg-[#08080A]/84 hover:bg-[#111114]/90"
        }`}
        onClick={handlePanelClick}
      >
        {/* Top illuminated hairline signaling locked/selected reading state */}
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 top-0 z-30 h-[2px] origin-left bg-[#FAFAFA] transition-transform duration-300 ease-out ${
            isSelected ? "scale-x-100" : "scale-x-0"
          }`}
        />

        {/* Subtle corner highlight bar when selected */}
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute inset-y-0 left-0 z-30 w-[2px] origin-top bg-[#FAFAFA]/80 transition-transform duration-300 ease-out ${
            isSelected ? "scale-y-100" : "scale-y-0"
          }`}
        />

        {/* Inactive vertical strip trigger (accessible button covering collapsed panel) */}
        <button
          type="button"
          tabIndex={isActive ? -1 : 0}
          aria-hidden={isActive}
          aria-label={`Ver experiência ${item.index}: ${item.company} — ${item.role}`}
          onClick={(e) => {
            e.stopPropagation();
            onSelect(index);
          }}
          className={`absolute inset-0 z-20 flex flex-col items-center justify-between py-7 transition-opacity duration-300 focus-visible:outline-1 focus-visible:outline-offset-[-4px] focus-visible:outline-[#FAFAFA] ${
            isActive ? "pointer-events-none opacity-0" : "opacity-100"
          }`}
        >
          <span className="text-[11px] font-medium tracking-[0.2em] tabular-nums text-[#A3A3A3] transition-colors group-hover:text-[#FAFAFA]">
            {item.index}
          </span>

          <span className="max-h-[260px] truncate text-[12px] font-medium uppercase tracking-[0.18em] text-[#A3A3A3] transition-colors [writing-mode:vertical-rl] rotate-180 group-hover:text-[#FAFAFA]">
            {item.company}
          </span>

          <span className="text-[10px] uppercase tracking-[0.16em] tabular-nums text-[#737373] transition-colors group-hover:text-[#D4D4D4]">
            {compactPeriod || ""}
          </span>
        </button>

        {/* Active expanded editorial content — internal scroll unlocked ONLY when selected */}
        <div
          ref={scrollAreaRef}
          data-testid={`experience-panel-scroll-${index}`}
          className={`relative z-10 flex h-full w-full flex-col justify-between p-8 pb-12 lg:p-11 lg:pb-14 transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isSelected
              ? "overflow-y-auto overscroll-contain"
              : "overflow-hidden"
          } ${
            isActive
              ? "translate-y-0 opacity-100 delay-150"
              : "pointer-events-none translate-y-4 opacity-0 delay-0"
          }`}
        >
          {/* Top metadata row with dynamic optional logo slot */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.12] pb-5">
            <div className="flex min-w-0 items-center gap-3.5">
              {hasLogo && (
                <div className="flex min-h-[38px] shrink-0 items-center justify-center rounded-md border border-white/[0.14] bg-white/[0.04] px-3 py-1.5">
                  <img
                    src={item.logo}
                    alt={item.logoAlt || `Logo de ${item.company}`}
                    loading="lazy"
                    decoding="async"
                    className={`block h-6 w-auto max-w-[116px] object-contain ${
                      item.logoInvert ? "invert brightness-110" : ""
                    }`}
                  />
                </div>
              )}

              <div className="flex min-w-0 items-baseline gap-3">
                <span className="font-display text-2xl font-light leading-none lining-nums tabular-nums text-[#FAFAFA]">
                  {item.index}
                </span>
                <span className="truncate text-[12px] font-medium uppercase tracking-[0.2em] text-[#D4D4D4]">
                  {item.company}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] uppercase tracking-[0.16em] tabular-nums text-[#A3A3A3]">
              {period && <span>{period}</span>}
              {period && item.location && <span aria-hidden="true">·</span>}
              {item.location && <span>{item.location}</span>}
            </div>
          </div>

          {/* Primary editorial narrative */}
          <div className="mt-auto pt-8">
            <h3 className="font-display text-[clamp(2rem,3.4vw,3.15rem)] font-normal leading-[1.04] tracking-[-0.015em] text-[#FAFAFA]">
              {item.role}
            </h3>

            {item.description && (
              <p className="mt-4 max-w-2xl text-[14px] leading-[1.7] text-[#D4D4D4] lg:text-[15px]">
                {item.description}
              </p>
            )}

            {(responsibilities.length > 0 || activities.length > 0) && (
              <div className="mt-6 grid grid-cols-1 gap-6 border-t border-white/[0.1] pt-5 lg:grid-cols-2">
                {responsibilities.length > 0 && (
                  <div>
                    <h4 className="mb-2.5 text-[10px] font-medium uppercase tracking-[0.22em] text-[#8A8A8A]">
                      Responsabilidades
                    </h4>
                    <ul className="space-y-1.5 text-[13px] leading-[1.55] text-[#D4D4D4]">
                      {responsibilities.map((entry, rIdx) => (
                        <li key={rIdx} className="flex items-start gap-2.5">
                          <span
                            aria-hidden="true"
                            className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#FAFAFA]/60"
                          />
                          <span>{entry}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {activities.length > 0 && (
                  <div>
                    <h4 className="mb-2.5 text-[10px] font-medium uppercase tracking-[0.22em] text-[#8A8A8A]">
                      Atividades
                    </h4>
                    <ul className="space-y-1.5 text-[13px] leading-[1.55] text-[#D4D4D4]">
                      {activities.map((entry, aIdx) => (
                        <li key={aIdx} className="flex items-start gap-2.5">
                          <span
                            aria-hidden="true"
                            className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#FAFAFA]/45"
                          />
                          <span>{entry}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Bottom-edge subtle selection affordance / unlock feedback */}
        {isActive && (
          <div
            className={`pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-center justify-between px-8 py-3 transition-opacity duration-300 lg:px-11 ${
              isSelected
                ? "bg-gradient-to-t from-[#101014] via-[#101014]/90 to-transparent opacity-100"
                : hasOverflow
                  ? "bg-gradient-to-t from-[#0B0B0E] via-[#0B0B0E]/88 to-transparent opacity-100"
                  : "opacity-0 group-hover:opacity-100"
            }`}
          >
            <div className="flex items-center gap-2 text-[10px] uppercase tracking-[0.2em]">
              {isSelected ? (
                <>
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 rounded-full bg-[#FAFAFA]"
                  />
                  <span className="text-[#FAFAFA]">
                    Selecionado · Scroll interno ativo
                  </span>
                </>
              ) : (
                <span className="text-[#8A8A8A]">
                  {hasOverflow
                    ? "Clique no card para rolar o conteúdo"
                    : "Clique para selecionar"}
                </span>
              )}
            </div>

            {isSelected && (
              <button
                type="button"
                data-testid={`experience-deselect-${index}`}
                aria-label="Concluir leitura do card"
                onClick={(e) => {
                  e.stopPropagation();
                  onClearSelect();
                }}
                className="pointer-events-auto inline-flex items-center gap-1.5 text-[10px] uppercase tracking-[0.18em] text-[#D4D4D4] transition-colors hover:text-[#FAFAFA] focus-visible:outline-1 focus-visible:outline-offset-2 focus-visible:outline-[#FAFAFA]"
              >
                <span>Fechar</span>
                <X className="h-3 w-3" strokeWidth={1.75} />
              </button>
            )}
          </div>
        )}
      </article>

      {/* Mobile: intentional editorial stacked accordion with dynamic optional logo */}
      <article
        data-testid={`experience-panel-mobile-${index}`}
        data-active={isActive ? "true" : "false"}
        data-selected={isSelected ? "true" : "false"}
        className={`relative overflow-hidden border-t transition-colors duration-300 last:border-b md:hidden ${
          isActive && isSelected
            ? "border-[#FAFAFA]/45 bg-[#101014]/96"
            : "border-white/[0.12] bg-[#08080A]/88"
        }`}
      >
        <button
          type="button"
          aria-expanded={isActive}
          onClick={handlePanelClick}
          className="flex min-h-[60px] w-full items-center justify-between gap-4 px-5 py-3.5 text-left focus-visible:outline-1 focus-visible:outline-offset-[-2px] focus-visible:outline-[#FAFAFA]"
        >
          <span className="flex min-w-0 items-center gap-3">
            <span
              className={`shrink-0 text-[11px] font-medium tracking-[0.18em] tabular-nums transition-colors ${
                isActive ? "text-[#FAFAFA]" : "text-[#737373]"
              }`}
            >
              {item.index}
            </span>
            <span
              className={`truncate text-[14px] font-medium transition-colors ${
                isActive ? "text-[#FAFAFA]" : "text-[#A3A3A3]"
              }`}
            >
              {item.company}
            </span>
          </span>
          <span className="shrink-0 text-[10px] uppercase tracking-[0.16em] tabular-nums text-[#8A8A8A]">
            {compactPeriod || ""}
          </span>
        </button>

        <div
          className={`grid transition-[grid-template-rows,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isActive
              ? "grid-rows-[1fr] opacity-100"
              : "grid-rows-[0fr] opacity-0"
          }`}
        >
          <div className="overflow-hidden">
            <div className="px-5 pb-6 pt-1">
              {hasLogo && (
                <div className="mb-4 inline-flex min-h-[38px] items-center justify-center rounded-md border border-white/[0.14] bg-white/[0.04] px-3 py-1.5">
                  <img
                    src={item.logo}
                    alt={item.logoAlt || `Logo de ${item.company}`}
                    loading="lazy"
                    decoding="async"
                    className={`block h-6 w-auto max-w-[132px] object-contain ${
                      item.logoInvert ? "invert brightness-110" : ""
                    }`}
                  />
                </div>
              )}

              <div className="mb-2 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] uppercase tracking-[0.15em] tabular-nums text-[#A3A3A3]">
                {period && <span>{period}</span>}
                {period && item.location && <span aria-hidden="true">·</span>}
                {item.location && <span>{item.location}</span>}
              </div>

              <h3 className="font-display text-[1.95rem] font-normal leading-[1.06] tracking-[-0.015em] text-[#FAFAFA]">
                {item.role}
              </h3>

              {item.description && (
                <p className="mt-3 text-[14px] leading-[1.68] text-[#D4D4D4]">
                  {item.description}
                </p>
              )}

              {responsibilities.length > 0 && (
                <div className="mt-4 border-t border-white/[0.1] pt-3.5">
                  <h4 className="mb-2 text-[10px] font-medium uppercase tracking-[0.2em] text-[#8A8A8A]">
                    Responsabilidades
                  </h4>
                  <ul className="space-y-1.5 text-[13px] leading-[1.55] text-[#D4D4D4]">
                    {responsibilities.map((entry, rIdx) => (
                      <li key={rIdx} className="flex items-start gap-2">
                        <span
                          aria-hidden="true"
                          className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#FAFAFA]/60"
                        />
                        <span>{entry}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {activities.length > 0 && (
                <div className="mt-4 border-t border-white/[0.1] pt-3.5">
                  <h4 className="mb-2 text-[10px] font-medium uppercase tracking-[0.2em] text-[#8A8A8A]">
                    Atividades
                  </h4>
                  <ul className="space-y-1.5 text-[13px] leading-[1.55] text-[#D4D4D4]">
                    {activities.map((entry, aIdx) => (
                      <li key={aIdx} className="flex items-start gap-2">
                        <span
                          aria-hidden="true"
                          className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#FAFAFA]/45"
                        />
                        <span>{entry}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        </div>
      </article>
    </>
  );
}
