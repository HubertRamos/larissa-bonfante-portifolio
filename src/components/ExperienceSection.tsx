import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { portfolioData } from "../data/portfolioData";
import type { ExperienceItem } from "../data/experience";
import {
  computeVerticalActiveIndex,
  getPanelHighlightLists,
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

interface SpineMetrics {
  top: number;
  height: number;
  centers: number[];
}

export function ExperienceSection({
  items: itemsProp,
}: ExperienceSectionProps) {
  const { experience } = portfolioData;
  const items = itemsProp ?? experience.items;
  const count = items.length;

  const [activeIndex, setActiveIndex] = useState(0);
  const [expandedSet, setExpandedSet] = useState<Set<number>>(() =>
    count > 0 ? new Set([0]) : new Set()
  );

  const listRef = useRef<HTMLDivElement>(null);
  const fillBarRef = useRef<HTMLDivElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const markerMapRef = useRef<Map<number, HTMLElement>>(new Map());
  const chapterMapRef = useRef<Map<number, HTMLElement>>(new Map());
  const metricsRef = useRef<SpineMetrics>({ top: 0, height: 0, centers: [] });
  const activeIndexRef = useRef(0);
  const rafRef = useRef<number | null>(null);

  const [spineBox, setSpineBox] = useState<{ top: number; height: number }>({
    top: 0,
    height: 0,
  });

  const expandableIndices = useMemo(() => {
    const result: number[] = [];
    items.forEach((item, idx) => {
      const { responsibilities, activities } = getPanelHighlightLists(item);
      if (responsibilities.length > 0 || activities.length > 0) {
        result.push(idx);
      }
    });
    return result;
  }, [items]);

  const hasExpandableItems = expandableIndices.length > 0;
  const allExpanded =
    hasExpandableItems &&
    expandableIndices.every((idx) => expandedSet.has(idx));

  const registerMarker = useCallback((index: number, el: HTMLElement | null) => {
    if (el) {
      markerMapRef.current.set(index, el);
    } else {
      markerMapRef.current.delete(index);
    }
  }, []);

  const registerChapter = useCallback(
    (index: number, el: HTMLElement | null) => {
      if (el) {
        chapterMapRef.current.set(index, el);
      } else {
        chapterMapRef.current.delete(index);
      }
    },
    []
  );

  // Keep state bounded whenever experience count changes
  useEffect(() => {
    if (count === 0) {
      activeIndexRef.current = 0;
      setActiveIndex(0);
      setExpandedSet(new Set());
      return;
    }
    if (activeIndexRef.current >= count) {
      activeIndexRef.current = count - 1;
      setActiveIndex(count - 1);
    }
    setExpandedSet((prev) => {
      if (prev.size === 0 && count === 1) return new Set([0]);
      const next = new Set<number>();
      prev.forEach((idx) => {
        if (idx >= 0 && idx < count) next.add(idx);
      });
      return next;
    });
  }, [count]);

  // Measure diamond centers and sync the vertical silk-thread spine & active chapter
  const syncSpineAndProgress = useCallback(() => {
    const listEl = listRef.current;
    if (!listEl || count === 0 || typeof window === "undefined") return;

    const listRect = listEl.getBoundingClientRect();
    const centers: number[] = [];

    for (let i = 0; i < count; i += 1) {
      const markerEl = markerMapRef.current.get(i);
      if (markerEl) {
        const mRect = markerEl.getBoundingClientRect();
        centers.push(mRect.top + mRect.height / 2 - listRect.top);
      } else {
        const chapterEl = chapterMapRef.current.get(i);
        if (chapterEl) {
          const cRect = chapterEl.getBoundingClientRect();
          centers.push(cRect.top - listRect.top + 48);
        }
      }
    }

    if (centers.length === 0) return;

    const top = centers[0];
    const last = centers[centers.length - 1];
    const height = count > 1 ? Math.max(0, last - top) : 0;

    metricsRef.current = { top, height, centers };
    setSpineBox((prev) =>
      Math.abs(prev.top - top) > 0.5 || Math.abs(prev.height - height) > 0.5
        ? { top, height }
        : prev
    );

    const vh = window.innerHeight || 1;
    const scrollBottomReached =
      window.scrollY + vh >= document.documentElement.scrollHeight - 28;
    const focalViewportY = vh * 0.44;
    const localFocalY = focalViewportY - listRect.top;

    if (count > 1 && height > 0) {
      const drawnPx = scrollBottomReached
        ? height
        : Math.max(0, Math.min(height, localFocalY - top));
      const progress = drawnPx / height;

      if (fillBarRef.current) {
        fillBarRef.current.style.transform = `scaleY(${progress})`;
      }
      if (tipRef.current) {
        tipRef.current.style.transform = `translate3d(-50%, ${drawnPx}px, 0)`;
      }
    }

    const nextActive = scrollBottomReached
      ? count - 1
      : computeVerticalActiveIndex(centers, localFocalY, 32);

    if (nextActive >= 0 && nextActive !== activeIndexRef.current) {
      activeIndexRef.current = nextActive;
      setActiveIndex(nextActive);
    }
  }, [count]);

  const scheduleSync = useCallback(() => {
    if (rafRef.current !== null) return;
    rafRef.current = window.requestAnimationFrame(() => {
      rafRef.current = null;
      syncSpineAndProgress();
    });
  }, [syncSpineAndProgress]);

  useLayoutEffect(() => {
    const listEl = listRef.current;
    if (!listEl || count === 0 || typeof window === "undefined") {
      return undefined;
    }

    syncSpineAndProgress();

    const ctx = gsap.context(() => {
      ScrollTrigger.create({
        trigger: listEl,
        start: "top bottom",
        end: "bottom top",
        invalidateOnRefresh: true,
        onUpdate: scheduleSync,
        onRefresh: scheduleSync,
      });
    }, listRef);

    const ro = new ResizeObserver(scheduleSync);
    ro.observe(listEl);

    window.addEventListener("scroll", scheduleSync, { passive: true });
    window.addEventListener("resize", scheduleSync, { passive: true });

    const fontsReady = document.fonts?.ready;
    if (fontsReady) {
      fontsReady.then(() => {
        scheduleSync();
        ScrollTrigger.refresh();
      });
    }

    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      ro.disconnect();
      window.removeEventListener("scroll", scheduleSync);
      window.removeEventListener("resize", scheduleSync);
      ctx.revert();
    };
  }, [count, scheduleSync, syncSpineAndProgress]);

  // Re-sync after inline expand/collapse animations settle
  useEffect(() => {
    if (typeof window === "undefined" || count === 0) return undefined;
    const t1 = window.setTimeout(scheduleSync, 140);
    const t2 = window.setTimeout(scheduleSync, 540);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [count, expandedSet, scheduleSync]);

  const scrollToExperience = useCallback(
    (index: number) => {
      if (count <= 0 || typeof window === "undefined") return;
      const safeIdx = Math.max(0, Math.min(count - 1, index));
      activeIndexRef.current = safeIdx;
      setActiveIndex(safeIdx);

      const targetEl = chapterMapRef.current.get(safeIdx);
      if (!targetEl) return;

      const prefersReduced = window.matchMedia?.(
        "(prefers-reduced-motion: reduce)"
      ).matches;

      const rect = targetEl.getBoundingClientRect();
      const targetOffset = Math.min(180, window.innerHeight * 0.24);
      const targetY = Math.max(0, window.scrollY + rect.top - targetOffset);

      window.scrollTo({
        top: Math.round(targetY),
        behavior: prefersReduced ? "auto" : "smooth",
      });
    },
    [count]
  );

  const handleToggleExpand = useCallback((index: number) => {
    setExpandedSet((prev) => {
      const next = new Set(prev);
      if (next.has(index)) {
        next.delete(index);
      } else {
        next.add(index);
      }
      return next;
    });
  }, []);

  const handleToggleExpandAll = useCallback(() => {
    setExpandedSet(() => {
      if (allExpanded) return new Set();
      return new Set(expandableIndices);
    });
  }, [allExpanded, expandableIndices]);

  return (
    <section
      id="experiencia"
      aria-labelledby="experiencia-heading"
      className="relative"
    >
      <div className="mx-auto w-full max-w-[1360px] px-6 py-24 md:px-12 md:py-32">
        {/* Section header */}
        <AnimatedContent
          distance={32}
          duration={0.8}
          ease="power3.out"
          threshold={0.18}
          className="flex flex-col justify-between gap-6 md:flex-row md:items-end"
        >
          <div className="max-w-2xl">
            <h2
              id="experiencia-heading"
              className="font-display text-[clamp(2.5rem,5vw,4.1rem)] font-normal leading-[1.02] tracking-[-0.02em] text-[#FAFAFA]"
            >
              {experience.heading}
            </h2>
            {experience.subtitle && (
              <p className="mt-4 max-w-xl text-sm leading-[1.68] text-[#A3A3A3] md:text-base">
                {experience.subtitle}
              </p>
            )}
          </div>

        </AnimatedContent>

        {/* Empty state */}
        {count === 0 ? (
          <div className="mt-12 border-t border-b border-white/[0.12] py-16 md:mt-16 md:py-20">
            <div className="mx-auto flex max-w-lg flex-col items-center text-center">
              <div
                aria-hidden="true"
                className="mb-6 flex flex-col items-center gap-2"
              >
                <span className="h-2.5 w-2.5 rotate-45 border border-white/45 bg-[#050505]" />
                <span className="h-8 w-px bg-white/20" />
                <span className="h-2 w-2 rotate-45 border border-white/25 bg-[#050505]" />
              </div>
              <p className="font-display text-2xl font-normal text-[#FAFAFA] md:text-3xl">
                Trajetória em atualização
              </p>
              <p className="mt-3 text-sm leading-[1.68] text-[#9A9A9A]">
                As experiências profissionais serão exibidas nesta linha do
                tempo assim que forem adicionadas.
              </p>
            </div>
          </div>
        ) : (
          <div
            data-testid="experience-vertical-layout"
            className={`mt-14 grid grid-cols-1 md:mt-20 ${
              count > 1
                ? "lg:grid-cols-[230px_minmax(0,1fr)] lg:gap-12 xl:grid-cols-[260px_minmax(0,1fr)] xl:gap-16"
                : "max-w-4xl"
            }`}
          >
            {/* Left sticky rolling serif year plate & jump rail (desktop) */}
            {count > 1 && (
              <aside className="hidden lg:block">
                <ExperienceTimeline
                  items={items}
                  activeIndex={activeIndex}
                  allExpanded={allExpanded}
                  hasExpandableItems={hasExpandableItems}
                  onSelect={scrollToExperience}
                  onToggleExpandAll={handleToggleExpandAll}
                />
              </aside>
            )}

            {/* Right vertical chronicle with exact node-to-node scroll-drawn silk thread */}
            <div
              ref={listRef}
              data-testid="experience-vertical-timeline"
              className="relative"
            >
              {count > 1 && spineBox.height > 0 && (
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute left-[13.5px] z-0 w-px bg-white/[0.14] md:left-[15.5px]"
                  style={{
                    top: `${spineBox.top}px`,
                    height: `${spineBox.height}px`,
                  }}
                >
                  {/* Compositor-only scroll-drawn ivory thread */}
                  <div
                    ref={fillBarRef}
                    data-testid="experience-timeline-fill"
                    className="h-full w-full origin-top bg-[#FAFAFA] will-change-transform"
                    style={{ transform: "scaleY(0)" }}
                  />

                  {/* Subtle luminous needle point riding the active thread tip */}
                  <div
                    ref={tipRef}
                    className="absolute top-0 left-1/2 -mt-[3px] h-[6px] w-[6px] rotate-45 bg-[#FAFAFA] shadow-[0_0_12px_rgba(250,250,250,0.75)] will-change-transform"
                    style={{ transform: "translate3d(-50%, 0, 0)" }}
                  />
                </div>
              )}

              <div className="relative z-10 flex flex-col border-b border-white/[0.12]">
                {items.map((item, idx) => (
                  <ExperiencePanel
                    key={item.id}
                    item={item}
                    index={idx}
                    isActive={idx === activeIndex}
                    isPassed={idx < activeIndex}
                    isExpanded={expandedSet.has(idx)}
                    showSpineNode={count > 1}
                    onFocusNode={scrollToExperience}
                    onToggleExpand={handleToggleExpand}
                    registerMarker={registerMarker}
                    registerChapter={registerChapter}
                  />
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
