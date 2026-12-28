import { useEffect, useRef, useState, type CSSProperties } from "react";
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
  isMobileVisible: boolean;
  activeIndex: number;
  onSelect: (index: number) => void;
  onToggleSelect: (index: number) => void;
  registerPanel?: (index: number, el: HTMLElement | null) => void;
}

/**
 * Architectural horizontal expanding panel shared across mobile and desktop.
 *
 * Mobile behavior:
 * - Shows the active panel + up to 2 adjacent closed strips.
 *
 * Reading / pop-out behavior:
 * - Clicking/tapping the active card never pushes neighboring strips sideways.
 * - Instead, ExperienceSection lifts an elevated floating copy straight out
 *   of this panel's exact position with smooth scrolling unlocked.
 */
export function ExperiencePanel({
  item,
  index,
  total,
  isActive,
  isSelected,
  isMobileVisible,
  activeIndex,
  onSelect,
  onToggleSelect,
  registerPanel,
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

  const desktopWeight = computePanelFlexWeight(index, activeIndex, total);
  const mobileCollapsedOut = !isMobileVisible;
  const mobileWeight = isMobileVisible ? (isActive ? 4.6 : 0.72) : 0;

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

  const handlePanelClick = () => {
    if (!isActive) {
      onSelect(index);
      return;
    }
    onToggleSelect(index);
  };

  return (
    <article
      ref={(el) => registerPanel?.(index, el)}
      data-testid={`experience-panel-${index}`}
      data-active={isActive ? "true" : "false"}
      data-selected={isSelected ? "true" : "false"}
      data-mobile-visible={mobileCollapsedOut ? "false" : "true"}
      aria-expanded={isActive}
      style={
        {
          "--exp-grow-mobile": String(mobileWeight),
          "--exp-grow-desktop": String(desktopWeight),
          flexBasis: "0%",
        } as CSSProperties
      }
      className={`group relative flex h-full [flex-grow:var(--exp-grow-mobile)] overflow-hidden transition-[flex-grow,min-width,opacity,background-color,border-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] md:[flex-grow:var(--exp-grow-desktop)] md:min-w-[68px] md:border-r md:border-white/[0.1] md:opacity-100 md:pointer-events-auto ${
        mobileCollapsedOut
          ? "pointer-events-none min-w-0 border-r-0 opacity-0"
          : "min-w-[40px] border-r border-white/[0.1] opacity-100 sm:min-w-[46px]"
      } ${
        isActive
          ? "cursor-pointer bg-[#0B0B0E]/92 hover:border-white/[0.22] hover:bg-[#0D0D11]/95"
          : "cursor-pointer bg-[#08080A]/84 hover:bg-[#111114]/90"
      }`}
      onClick={handlePanelClick}
    >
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
        className={`absolute inset-0 z-20 flex flex-col items-center justify-between py-4 transition-opacity duration-300 focus-visible:outline-1 focus-visible:outline-offset-[-4px] focus-visible:outline-[#FAFAFA] md:py-7 ${
          isActive ? "pointer-events-none opacity-0" : "opacity-100"
        }`}
      >
        <span className="text-[10px] font-medium tracking-[0.16em] tabular-nums text-[#A3A3A3] transition-colors group-hover:text-[#FAFAFA] md:text-[11px] md:tracking-[0.2em]">
          {item.index}
        </span>

        <span className="max-h-[210px] truncate text-[10px] font-medium uppercase tracking-[0.14em] text-[#A3A3A3] transition-colors [writing-mode:vertical-rl] rotate-180 group-hover:text-[#FAFAFA] md:max-h-[260px] md:text-[12px] md:tracking-[0.18em]">
          {item.company}
        </span>

        <span className="hidden text-[10px] uppercase tracking-[0.16em] tabular-nums text-[#737373] transition-colors group-hover:text-[#D4D4D4] md:block">
          {compactPeriod || ""}
        </span>
      </button>

      {/* Active resting panel content — gently fades when lifted forward so no double text shows */}
      <div
        ref={scrollAreaRef}
        data-testid={`experience-panel-scroll-${index}`}
        className={`relative z-10 flex h-full w-full flex-col justify-between overflow-hidden p-4 pb-11 transition-[opacity,transform] duration-250 ease-[cubic-bezier(0.22,1,0.36,1)] sm:p-6 sm:pb-12 md:p-8 md:pb-12 lg:p-11 lg:pb-14 ${
          isActive
            ? isSelected
              ? "translate-y-0 opacity-0"
              : "translate-y-0 opacity-100 delay-150"
            : "pointer-events-none translate-y-4 opacity-0 delay-0"
        }`}
      >
        {/* Top metadata row with dynamic optional logo slot */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.12] pb-3 sm:gap-3 md:gap-4 md:pb-5">
          <div className="flex min-w-0 items-center gap-2.5 md:gap-3.5">
            {hasLogo && (
              <div className="flex min-h-[30px] shrink-0 items-center justify-center rounded-md border border-white/[0.14] bg-white/[0.04] px-2 py-1 md:min-h-[38px] md:px-3 md:py-1.5">
                <img
                  src={item.logo}
                  alt={item.logoAlt || `Logo de ${item.company}`}
                  loading="lazy"
                  decoding="async"
                  className={`block h-4 w-auto max-w-[84px] object-contain md:h-6 md:max-w-[116px] ${
                    item.logoInvert ? "invert brightness-110" : ""
                  }`}
                />
              </div>
            )}

            <div className="flex min-w-0 items-baseline gap-2 md:gap-3">
              <span className="font-display text-lg font-light leading-none lining-nums tabular-nums text-[#FAFAFA] md:text-2xl">
                {item.index}
              </span>
              <span className="truncate text-[10px] font-medium uppercase tracking-[0.14em] text-[#D4D4D4] md:text-[12px] md:tracking-[0.2em]">
                {item.company}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[9.5px] uppercase tracking-[0.12em] tabular-nums text-[#A3A3A3] md:gap-x-3 md:gap-y-1 md:text-[11px] md:tracking-[0.16em]">
            {period && <span>{period}</span>}
            {period && item.location && <span aria-hidden="true">·</span>}
            {item.location && <span>{item.location}</span>}
          </div>
        </div>

        {/* Primary editorial narrative */}
        <div className="mt-auto pt-4 md:pt-8">
          <h3 className="font-display text-[clamp(1.35rem,5vw,1.9rem)] font-normal leading-[1.06] tracking-[-0.015em] text-[#FAFAFA] md:text-[clamp(2rem,3.4vw,3.15rem)] md:leading-[1.04]">
            {item.role}
          </h3>

          {item.description && (
            <p className="mt-2.5 max-w-2xl text-[12.5px] leading-[1.6] text-[#D4D4D4] sm:text-[13.5px] md:mt-4 md:text-[14px] md:leading-[1.7] lg:text-[15px]">
              {item.description}
            </p>
          )}

          {(responsibilities.length > 0 || activities.length > 0) && (
            <div className="mt-4 grid grid-cols-1 gap-4 border-t border-white/[0.1] pt-3.5 md:mt-6 md:gap-6 md:pt-5 lg:grid-cols-2">
              {responsibilities.length > 0 && (
                <div>
                  <h4 className="mb-1.5 text-[9.5px] font-medium uppercase tracking-[0.18em] text-[#8A8A8A] md:mb-2.5 md:text-[10px] md:tracking-[0.22em]">
                    Responsabilidades
                  </h4>
                  <ul className="space-y-1 text-[12px] leading-[1.5] text-[#D4D4D4] md:space-y-1.5 md:text-[13px] md:leading-[1.55]">
                    {responsibilities.map((entry, rIdx) => (
                      <li key={rIdx} className="flex items-start gap-2 md:gap-2.5">
                        <span
                          aria-hidden="true"
                          className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-[#FAFAFA]/60 md:mt-2"
                        />
                        <span>{entry}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {activities.length > 0 && (
                <div>
                  <h4 className="mb-1.5 text-[9.5px] font-medium uppercase tracking-[0.18em] text-[#8A8A8A] md:mb-2.5 md:text-[10px] md:tracking-[0.22em]">
                    Atividades
                  </h4>
                  <ul className="space-y-1 text-[12px] leading-[1.5] text-[#D4D4D4] md:space-y-1.5 md:text-[13px] md:leading-[1.55]">
                    {activities.map((entry, aIdx) => (
                      <li key={aIdx} className="flex items-start gap-2 md:gap-2.5">
                        <span
                          aria-hidden="true"
                          className="mt-[7px] h-1 w-1 shrink-0 rounded-full bg-[#FAFAFA]/45 md:mt-2"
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

      {/* Bottom-edge subtle cue inviting the user to pop the card forward */}
      {isActive && !isSelected && (
        <div
          className={`pointer-events-none absolute inset-x-0 bottom-0 z-20 flex items-center justify-between px-4 py-2.5 transition-opacity duration-300 sm:px-6 md:px-8 md:py-3 lg:px-11 ${
            hasOverflow
              ? "bg-gradient-to-t from-[#0B0B0E] via-[#0B0B0E]/88 to-transparent opacity-100"
              : "opacity-0 group-hover:opacity-100"
          }`}
        >
          <span className="text-[9px] uppercase tracking-[0.14em] text-[#8A8A8A] md:text-[10px] md:tracking-[0.2em]">
            {hasOverflow ? (
              <>
                <span className="md:hidden">Toque para destacar e ler</span>
                <span className="hidden md:inline">
                  Clique para destacar e rolar
                </span>
              </>
            ) : (
              <>
                <span className="md:hidden">Toque para destacar</span>
                <span className="hidden md:inline">
                  Clique para destacar
                </span>
              </>
            )}
          </span>
        </div>
      )}
    </article>
  );
}
