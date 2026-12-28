import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { portfolioData } from "../data/portfolioData";
import type { ExperienceItem } from "../data/experience";
import {
  computeActiveExperienceFromProgress,
  computeExperienceRunwayVh,
  computeExperienceScrollProgressForIndex,
  computeTimelineFillFromProgress,
  getNextExperienceIndex,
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
  const runwayRef = useRef<HTMLDivElement>(null);
  const fillBarRef = useRef<HTMLDivElement>(null);
  const activeIndexRef = useRef(0);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);

  const runwayVh = computeExperienceRunwayVh(count);
  const hasScrollDrive = count > 1 && runwayVh > 0;

  // Release reading selection whenever the active experience changes
  useEffect(() => {
    setSelectedIndex(null);
  }, [activeIndex]);

  // Allow exiting card reading mode via Escape key or clicking outside the selected card
  useEffect(() => {
    if (selectedIndex === null || typeof window === "undefined") return undefined;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSelectedIndex(null);
      }
    };

    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Element | null;
      if (target && target.closest("[data-experience-selected='true']")) return;
      setSelectedIndex(null);
    };

    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
    };
  }, [selectedIndex]);

  // Keep active index bounded whenever experience count changes
  useEffect(() => {
    if (count === 0) {
      activeIndexRef.current = 0;
      setActiveIndex(0);
      setSelectedIndex(null);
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

    // Ensure initial bar matches current scroll position immediately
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

  // Synchronize direct clicks/taps/keys back to the exact scroll-runway stop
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

  // Subtle horizontal swipe support that never interferes with vertical scrolling or reading mode
  const handleTouchStart = useCallback(
    (event: React.TouchEvent<HTMLDivElement>) => {
      if (!hasScrollDrive || selectedIndex !== null || event.touches.length !== 1) return;
      touchStartRef.current = {
        x: event.touches[0].clientX,
        y: event.touches[0].clientY,
      };
    },
    [hasScrollDrive, selectedIndex]
  );

  const handleTouchEnd = useCallback(
    (event: React.TouchEvent<HTMLDivElement>) => {
      const start = touchStartRef.current;
      touchStartRef.current = null;
      if (!start || !hasScrollDrive || selectedIndex !== null || event.changedTouches.length !== 1) return;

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
    [count, hasScrollDrive, selectedIndex, selectExperience]
  );

  const handleToggleSelect = useCallback((index: number) => {
    setSelectedIndex((prev) => (prev === index ? null : index));
  }, []);

  const handleClearSelect = useCallback(() => {
    setSelectedIndex(null);
  }, []);

  // Keyboard Left/Right navigation strictly when focused inside the experience stage
  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLDivElement>) => {
      if (!hasScrollDrive) return;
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
    [count, hasScrollDrive, selectExperience]
  );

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

      {/* Empty state — zero fabricated companies, roles, dates, or images */}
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
        /* Scroll-driven sticky runway strictly wrapping timeline + expanding panels */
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
                ? "sticky top-0 flex min-h-screen flex-col justify-start md:justify-center"
                : "flex flex-col justify-center pb-24 md:pb-32"
            } mx-auto w-full max-w-[1360px] px-6 pt-20 pb-10 md:px-12 md:py-14`}
          >
            {/* Horizontal timeline strictly ABOVE the panels */}
            <div className="mb-6 md:mb-9">
              <ExperienceTimeline
                items={items}
                activeIndex={activeIndex}
                fillBarRef={fillBarRef}
                initialProgress={hasScrollDrive ? 0 : 1}
                onSelect={selectExperience}
              />
            </div>

            {/* Expanding horizontal panels (desktop) / editorial accordion (mobile) */}
            <div
              role="region"
              aria-label="Painéis de experiência profissional"
              className="flex w-full flex-col md:h-[min(60vh,520px)] md:min-h-[400px] md:flex-row"
            >
              {items.map((item, idx) => (
                <ExperiencePanel
                  key={item.id}
                  item={item}
                  index={idx}
                  total={count}
                  isActive={idx === activeIndex}
                  isSelected={idx === activeIndex && selectedIndex === idx}
                  activeIndex={activeIndex}
                  onSelect={selectExperience}
                  onToggleSelect={handleToggleSelect}
                  onClearSelect={handleClearSelect}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
