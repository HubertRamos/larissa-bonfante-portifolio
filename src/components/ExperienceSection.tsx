import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { portfolioData } from "../data/portfolioData";
import type { ExperienceItem } from "../data/experience";
import {
  computeActiveExperienceFromProgress,
  computeExperienceRunwayVh,
  computeExperienceScrollProgressForIndex,
  computeMobileVisiblePanelRange,
  computeTimelineFillFromProgress,
  formatExperiencePeriod,
  getNextExperienceIndex,
  getPanelHighlightLists,
  hasSafeExperienceImage,
} from "../utils/experience";
import { AnimatedContent } from "./AnimatedContent";
import { ExperienceTimeline } from "./ExperienceTimeline";
import { ExperiencePanel } from "./ExperiencePanel";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

export interface ExperienceSectionProps {
  /** Lista opcional (para testes/composições); por padrão usa `portfolioData.experience.items`. */
  items?: ExperienceItem[];
}

export function ExperienceSection({ items: itemsProp }: ExperienceSectionProps) {
  const { experience } = portfolioData;
  const items = itemsProp ?? experience.items;
  const count = items.length;

  const [activeIndex, setActiveIndex] = useState(0);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [renderedSelectedIndex, setRenderedSelectedIndex] = useState<number | null>(null);

  const runwayRef = useRef<HTMLDivElement>(null);
  const fillBarRef = useRef<HTMLDivElement>(null);
  const panelMapRef = useRef<Map<number, HTMLElement>>(new Map());
  const floatingCardRef = useRef<HTMLDivElement>(null);
  const scrimRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const liftTlRef = useRef<gsap.core.Timeline | null>(null);
  const bodyOverflowRef = useRef<string>("");

  const activeIndexRef = useRef(0);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const runwayVh = computeExperienceRunwayVh(count);
  const hasScrollDrive = count > 1 && runwayVh > 0;
  const mobileVisibleRange = computeMobileVisiblePanelRange(activeIndex, count, 2);

  const registerPanel = useCallback((index: number, el: HTMLElement | null) => {
    if (el) {
      panelMapRef.current.set(index, el);
    } else {
      panelMapRef.current.delete(index);
    }
  }, []);

  const closeFloatingCard = useCallback(() => {
    setSelectedIndex(null);
  }, []);

  // Immediately clear lifted card if active experience changes
  useEffect(() => {
    liftTlRef.current?.kill();
    liftTlRef.current = null;
    setSelectedIndex(null);
    setRenderedSelectedIndex(null);
  }, [activeIndex]);

  // Mount portal card immediately when opening
  useEffect(() => {
    if (selectedIndex !== null) {
      setRenderedSelectedIndex(selectedIndex);
    }
  }, [selectedIndex]);

  // Lock page scroll only while the card is lifted forward so touch scrolling stays inside the card
  useEffect(() => {
    if (renderedSelectedIndex === null || typeof document === "undefined") {
      return undefined;
    }

    bodyOverflowRef.current = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = bodyOverflowRef.current;
    };
  }, [renderedSelectedIndex]);

  // Clean uniform-scale pop-out animation (zero text stretching, zero overlap bugs over the timeline)
  useLayoutEffect(() => {
    if (renderedSelectedIndex === null || typeof window === "undefined") {
      return undefined;
    }

    const cardEl = floatingCardRef.current;
    const scrimEl = scrimRef.current;
    if (!cardEl) return undefined;

    liftTlRef.current?.kill();
    liftTlRef.current = null;

    const prefersReduced = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (selectedIndex !== null) {
      if (prefersReduced) {
        gsap.set(cardEl, { opacity: 1, y: 0, scale: 1 });
        if (scrimEl) gsap.set(scrimEl, { opacity: 1 });
        closeBtnRef.current?.focus({ preventScroll: true });
        return undefined;
      }

      const tl = gsap.timeline({
        onComplete: () => {
          closeBtnRef.current?.focus({ preventScroll: true });
        },
      });
      liftTlRef.current = tl;

      gsap.set(cardEl, {
        transformOrigin: "center center",
        opacity: 0,
        y: 18,
        scale: 0.93,
      });
      if (scrimEl) {
        gsap.set(scrimEl, { opacity: 0 });
        tl.to(scrimEl, { opacity: 1, duration: 0.26, ease: "power2.out" }, 0);
      }
      tl.to(
        cardEl,
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.36,
          ease: "power3.out",
        },
        0.02
      );
      return undefined;
    }

    // Smooth reverse settle
    const triggerToFocus = panelMapRef.current.get(renderedSelectedIndex) ?? null;

    if (prefersReduced) {
      setRenderedSelectedIndex(null);
      requestAnimationFrame(() => triggerToFocus?.focus({ preventScroll: true }));
      return undefined;
    }

    const tl = gsap.timeline({
      onComplete: () => {
        setRenderedSelectedIndex(null);
        requestAnimationFrame(() => triggerToFocus?.focus({ preventScroll: true }));
      },
    });
    liftTlRef.current = tl;

    if (scrimEl) {
      tl.to(scrimEl, { opacity: 0, duration: 0.22, ease: "power2.in" }, 0.02);
    }
    tl.to(
      cardEl,
      {
        opacity: 0,
        y: 12,
        scale: 0.94,
        duration: 0.24,
        ease: "power2.in",
      },
      0
    );

    return undefined;
  }, [renderedSelectedIndex, selectedIndex]);

  // Escape key closes the lifted card
  useEffect(() => {
    if (selectedIndex === null || typeof window === "undefined") return undefined;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeFloatingCard();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [closeFloatingCard, selectedIndex]);

  // Keep active index bounded whenever experience count changes
  useEffect(() => {
    if (count === 0) {
      activeIndexRef.current = 0;
      setActiveIndex(0);
      setSelectedIndex(null);
      setRenderedSelectedIndex(null);
      return;
    }
    if (activeIndexRef.current >= count) {
      activeIndexRef.current = count - 1;
      setActiveIndex(count - 1);
    }
  }, [count]);

  // Single ScrollTrigger reusing the portfolio's existing GSAP infrastructure
  useLayoutEffect(() => {
    const runwayEl = runwayRef.current;
    if (!runwayEl || !hasScrollDrive || typeof window === "undefined") {
      return undefined;
    }

    const prefersReduced = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const applyProgress = (progress: number) => {
      const clampedFill = computeTimelineFillFromProgress(progress, count);
      if (fillBarRef.current) {
        fillBarRef.current.style.transform = `scaleX(${clampedFill})`;
      }
      const nextIdx = computeActiveExperienceFromProgress(progress, count);
      if (nextIdx >= 0 && nextIdx !== activeIndexRef.current) {
        activeIndexRef.current = nextIdx;
        setActiveIndex(nextIdx);
      }
    };

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: runwayEl,
        start: "top top",
        end: "bottom bottom",
        invalidateOnRefresh: true,
        onUpdate: (self) => applyProgress(self.progress),
        onRefresh: (self) => applyProgress(self.progress),
      });
    }, runwayRef);

    if (prefersReduced && fillBarRef.current) {
      const rect = runwayEl.getBoundingClientRect();
      const span = Math.max(1, rect.height - window.innerHeight);
      const p = Math.max(0, Math.min(1, -rect.top / span));
      applyProgress(p);
    }

    return () => {
      ctx.revert();
    };
  }, [count, hasScrollDrive]);

  useEffect(() => {
    return () => {
      liftTlRef.current?.kill();
    };
  }, []);

  const selectExperience = useCallback(
    (index: number) => {
      if (count <= 0) return;
      const safeIdx = Math.max(0, Math.min(count - 1, index));
      activeIndexRef.current = safeIdx;
      setActiveIndex(safeIdx);
      setSelectedIndex(null);

      const runwayEl = runwayRef.current;
      if (!runwayEl || !hasScrollDrive || typeof window === "undefined") return;

      const prefersReduced = window.matchMedia?.(
        "(prefers-reduced-motion: reduce)"
      ).matches;

      const rect = runwayEl.getBoundingClientRect();
      const runwayTop = rect.top + window.scrollY;
      const scrollableSpan = Math.max(0, runwayEl.offsetHeight - window.innerHeight);
      if (scrollableSpan <= 0) return;

      const targetProgress = computeExperienceScrollProgressForIndex(
        safeIdx,
        count
      );
      const targetY = runwayTop + targetProgress * scrollableSpan;

      if (fillBarRef.current) {
        fillBarRef.current.style.transform = `scaleX(${computeTimelineFillFromProgress(
          targetProgress,
          count
        )})`;
      }

      window.scrollTo({
        top: Math.round(targetY),
        behavior: prefersReduced ? "auto" : "smooth",
      });
    },
    [count, hasScrollDrive]
  );

  // Horizontal swipe support when the lifted card is closed
  const handleTouchStart = useCallback(
    (event: React.TouchEvent<HTMLDivElement>) => {
      if (!hasScrollDrive || renderedSelectedIndex !== null || event.touches.length !== 1) return;
      touchStartRef.current = {
        x: event.touches[0].clientX,
        y: event.touches[0].clientY,
      };
    },
    [hasScrollDrive, renderedSelectedIndex]
  );

  const handleTouchEnd = useCallback(
    (event: React.TouchEvent<HTMLDivElement>) => {
      const start = touchStartRef.current;
      touchStartRef.current = null;
      if (!start || !hasScrollDrive || renderedSelectedIndex !== null || event.changedTouches.length !== 1) return;

      const dx = event.changedTouches[0].clientX - start.x;
      const dy = event.changedTouches[0].clientY - start.y;
      if (Math.abs(dx) > 54 && Math.abs(dx) > Math.abs(dy) * 1.65) {
        const direction = dx < 0 ? "next" : "prev";
        const nextIdx = getNextExperienceIndex(
          activeIndexRef.current,
          count,
          direction
        );
        if (nextIdx !== activeIndexRef.current) {
          selectExperience(nextIdx);
        }
      }
    },
    [count, hasScrollDrive, renderedSelectedIndex, selectExperience]
  );

  const handleToggleSelect = useCallback((index: number) => {
    setSelectedIndex((prev) => (prev === index ? null : index));
  }, []);

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (!hasScrollDrive || selectedIndex !== null) return;
      if (event.key === "ArrowRight") {
        event.preventDefault();
        selectExperience(
          getNextExperienceIndex(activeIndexRef.current, count, "next")
        );
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        selectExperience(
          getNextExperienceIndex(activeIndexRef.current, count, "prev")
        );
      }
    },
    [count, hasScrollDrive, selectedIndex, selectExperience]
  );

  const floatingItem =
    renderedSelectedIndex !== null && items[renderedSelectedIndex]
      ? items[renderedSelectedIndex]
      : null;
  const floatingPeriod = floatingItem
    ? formatExperiencePeriod(
        floatingItem.startDate,
        floatingItem.endDate,
        floatingItem.current
      )
    : "";
  const floatingHighlights = floatingItem
    ? getPanelHighlightLists(floatingItem)
    : { responsibilities: [], activities: [] };
  const floatingHasLogo = floatingItem
    ? hasSafeExperienceImage(floatingItem.logo)
    : false;

  return (
    <section
      id="experiencia"
      aria-labelledby="experiencia-heading"
      className="relative"
    >
      {/* Title & intro scroll normally ABOVE the sticky horizontal panels stage */}
      <div className="mx-auto w-full max-w-[1360px] px-6 pt-24 pb-8 md:px-12 md:pt-32 md:pb-12">
        <AnimatedContent
          distance={36}
          duration={0.8}
          ease="power3.out"
          threshold={0.18}
          className="max-w-2xl"
        >
          <h2
            id="experiencia-heading"
            className="font-display text-[clamp(2.5rem,5vw,4rem)] leading-[1.02] font-normal tracking-[-0.02em] text-[#FAFAFA]"
          >
            {experience.heading}
          </h2>
          {experience.subtitle && (
            <p className="mt-4 max-w-xl text-sm leading-[1.68] text-[#A3A3A3] md:text-base">
              {experience.subtitle}
            </p>
          )}
        </AnimatedContent>
      </div>

      {/* Empty state */}
      {count === 0 ? (
        <div className="mx-auto w-full max-w-[1360px] px-6 pb-24 md:px-12 md:pb-32">
          <div className="border-t border-b border-white/[0.12] py-16 md:py-20">
            <div className="mx-auto flex max-w-lg flex-col items-center text-center">
              <div
                aria-hidden="true"
                className="mb-6 flex w-full max-w-[240px] items-center gap-3"
              >
                <span className="h-2.5 w-2.5 rounded-full border border-white/40 bg-[#050505]" />
                <span className="h-px flex-1 bg-white/15" />
                <span className="h-2 w-2 rounded-full border border-white/25 bg-[#050505]" />
              </div>
              <p className="font-display text-2xl font-normal text-[#FAFAFA] md:text-3xl">
                Trajetória em atualização
              </p>
              <p className="mt-3 text-sm leading-[1.68] text-[#8A8A8A]">
                Os painéis horizontais e a timeline serão exibidos
                automaticamente assim que as experiências forem adicionadas em{" "}
                <code className="text-[#D4D4D4]">src/data/experience/index.ts</code>.
              </p>
            </div>
          </div>
        </div>
      ) : (
        <div
          ref={runwayRef}
          data-testid="experience-runway"
          style={hasScrollDrive ? { minHeight: `${runwayVh}vh` } : undefined}
          className="relative"
        >
          <div
            data-testid="experience-sticky-stage"
            onKeyDown={handleKeyDown}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
            className={`${
              hasScrollDrive
                ? "sticky top-0 flex min-h-screen flex-col justify-center"
                : "flex flex-col justify-center pb-24 md:pb-32"
            } mx-auto w-full max-w-[1360px] px-4 pt-[72px] pb-6 sm:px-6 md:px-12 md:py-14`}
          >
            {/* Horizontal timeline strictly ABOVE the panels */}
            <div className="mb-4 sm:mb-6 md:mb-9">
              <ExperienceTimeline
                items={items}
                activeIndex={activeIndex}
                fillBarRef={fillBarRef}
                initialProgress={hasScrollDrive ? 0 : 1}
                onSelect={selectExperience}
              />
            </div>

            {/* Resting horizontal panels row — completely frozen when a card pops forward */}
            <div
              role="region"
              aria-label="Painéis de experiência profissional"
              className="flex h-[min(58vh,450px)] min-h-[360px] w-full flex-row border-l border-white/[0.1] md:h-[min(60vh,520px)] md:min-h-[400px]"
            >
              {items.map((item, idx) => (
                <ExperiencePanel
                  key={item.id}
                  item={item}
                  index={idx}
                  total={count}
                  isActive={idx === activeIndex}
                  isSelected={idx === renderedSelectedIndex}
                  isMobileVisible={
                    idx >= mobileVisibleRange.start &&
                    idx <= mobileVisibleRange.end
                  }
                  activeIndex={activeIndex}
                  onSelect={selectExperience}
                  onToggleSelect={handleToggleSelect}
                  registerPanel={registerPanel}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Lifted card overlay rendered in portal: crisp uniform pop-out, zero overlap bugs, zero sibling shifting */}
      {floatingItem &&
        createPortal(
          <div
            className="fixed inset-0 z-[95] flex items-center justify-center p-4 sm:p-6 md:p-10"
            role="presentation"
          >
            {/* Full-viewport soft dim backdrop */}
            <div
              ref={scrimRef}
              aria-hidden="true"
              onClick={closeFloatingCard}
              className="absolute inset-0 cursor-pointer bg-[#050505]/76 backdrop-blur-[4px]"
            />

            {/* Same editorial card aesthetic simply lifted forward with comfortable scrolling */}
            <div
              ref={floatingCardRef}
              role="dialog"
              aria-modal="true"
              aria-label={`${floatingItem.company} — ${floatingItem.role}`}
              data-experience-selected="true"
              data-testid="experience-floating-card"
              className="relative z-10 flex max-h-[82dvh] w-full max-w-[780px] flex-col overflow-hidden rounded-2xl border border-white/22 bg-[#0D0D11] text-[#FAFAFA] shadow-[0_36px_120px_rgba(0,0,0,0.92)] will-change-[transform,opacity]"
            >
              <div className="flex-1 overflow-y-auto overscroll-contain p-6 sm:p-8 md:p-11">
                {/* Clean card metadata row + discrete close button (no heavy modal header chrome) */}
                <div className="flex items-start justify-between gap-4 border-b border-white/[0.12] pb-5">
                  <div className="flex min-w-0 flex-col gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      {floatingHasLogo && (
                        <div className="flex min-h-[34px] shrink-0 items-center justify-center rounded-md border border-white/[0.14] bg-white/[0.04] px-2.5 py-1">
                          <img
                            src={floatingItem.logo}
                            alt={
                              floatingItem.logoAlt ||
                              `Logo de ${floatingItem.company}`
                            }
                            className={`block h-5 w-auto max-w-[100px] object-contain ${
                              floatingItem.logoInvert
                                ? "invert brightness-110"
                                : ""
                            }`}
                          />
                        </div>
                      )}

                      <div className="flex min-w-0 items-baseline gap-2.5">
                        <span className="font-display text-2xl font-light leading-none lining-nums tabular-nums text-[#FAFAFA]">
                          {floatingItem.index}
                        </span>
                        <span className="truncate text-[11px] font-medium uppercase tracking-[0.18em] text-[#D4D4D4] md:text-[12px]">
                          {floatingItem.company}
                        </span>
                      </div>
                    </div>

                    {(floatingPeriod || floatingItem.location) && (
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[10.5px] uppercase tracking-[0.15em] tabular-nums text-[#A3A3A3] md:text-[11px]">
                        {floatingPeriod && <span>{floatingPeriod}</span>}
                        {floatingPeriod && floatingItem.location && (
                          <span aria-hidden="true">·</span>
                        )}
                        {floatingItem.location && (
                          <span>{floatingItem.location}</span>
                        )}
                      </div>
                    )}
                  </div>

                  <button
                    ref={closeBtnRef}
                    type="button"
                    data-testid={`experience-deselect-${renderedSelectedIndex}`}
                    onClick={closeFloatingCard}
                    aria-label="Fechar card em destaque"
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/18 text-[#FAFAFA] transition-colors duration-200 hover:bg-[#FAFAFA] hover:text-[#050505]"
                  >
                    <X className="h-4 w-4" strokeWidth={1.6} />
                  </button>
                </div>

                {/* Primary editorial content */}
                <div className="pt-6 md:pt-7">
                  <h3 className="font-display text-[clamp(1.85rem,6vw,2.6rem)] font-normal leading-[1.06] tracking-[-0.015em] text-[#FAFAFA] md:text-[clamp(2.35rem,3.6vw,3.15rem)] md:leading-[1.04]">
                    {floatingItem.role}
                  </h3>

                  {floatingItem.description && (
                    <p className="mt-4 text-[14.5px] leading-[1.72] text-[#D4D4D4] md:text-[15.5px]">
                      {floatingItem.description}
                    </p>
                  )}

                  {(floatingHighlights.responsibilities.length > 0 ||
                    floatingHighlights.activities.length > 0) && (
                    <div className="mt-7 grid grid-cols-1 gap-6 border-t border-white/[0.12] pt-6 md:grid-cols-2 md:gap-8">
                      {floatingHighlights.responsibilities.length > 0 && (
                        <div>
                          <h4 className="mb-3 text-[10px] font-medium uppercase tracking-[0.2em] text-[#8A8A8A]">
                            Responsabilidades
                          </h4>
                          <ul className="space-y-2 text-[13.5px] leading-[1.6] text-[#D4D4D4] md:text-[14px]">
                            {floatingHighlights.responsibilities.map(
                              (entry, rIdx) => (
                                <li
                                  key={rIdx}
                                  className="flex items-start gap-2.5"
                                >
                                  <span
                                    aria-hidden="true"
                                    className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#FAFAFA]/65"
                                  />
                                  <span>{entry}</span>
                                </li>
                              )
                            )}
                          </ul>
                        </div>
                      )}

                      {floatingHighlights.activities.length > 0 && (
                        <div>
                          <h4 className="mb-3 text-[10px] font-medium uppercase tracking-[0.2em] text-[#8A8A8A]">
                            Atividades
                          </h4>
                          <ul className="space-y-2 text-[13.5px] leading-[1.6] text-[#D4D4D4] md:text-[14px]">
                            {floatingHighlights.activities.map(
                              (entry, aIdx) => (
                                <li
                                  key={aIdx}
                                  className="flex items-start gap-2.5"
                                >
                                  <span
                                    aria-hidden="true"
                                    className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#FAFAFA]/45"
                                  />
                                  <span>{entry}</span>
                                </li>
                              )
                            )}
                          </ul>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
}
