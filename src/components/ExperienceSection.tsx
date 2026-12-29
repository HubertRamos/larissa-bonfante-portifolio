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
  computeActiveExperienceFromProgress,
  computeExperienceRunwayVh,
  computeExperienceScrollProgressForIndex,
  extractPeriodHeadline,
} from "../utils/experience";
import { AnimatedContent } from "./AnimatedContent";
import { LineSidebar, type LineSidebarItem } from "./LineSidebar";
import { ExperiencePanel } from "./ExperiencePanel";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

export interface ExperienceSectionProps {
  /** Lista opcional (para testes/composições); por padrão usa `portfolioData.experience.items`. */
  items?: ExperienceItem[];
}

interface ExitingSnapshot {
  item: ExperienceItem;
  index: number;
  wasExpanded: boolean;
  direction: 1 | -1;
  token: number;
}

interface StageState {
  currentIndex: number;
  direction: 1 | -1;
  token: number;
  exiting: ExitingSnapshot | null;
}

export function ExperienceSection({
  items: itemsProp,
}: ExperienceSectionProps) {
  const { experience } = portfolioData;
  const items = itemsProp ?? experience.items;
  const count = items.length;

  const [activeIndex, setActiveIndex] = useState(0);
  const [expanded, setExpanded] = useState(false);

  const [stageState, setStageState] = useState<StageState>({
    currentIndex: 0,
    direction: 1,
    token: 0,
    exiting: null,
  });

  const runwayRef = useRef<HTMLDivElement>(null);
  const enteringRef = useRef<HTMLDivElement>(null);
  const exitingRef = useRef<HTMLDivElement>(null);
  const activeIndexRef = useRef(0);
  const expandedRef = useRef(false);
  const tokenRef = useRef(0);

  expandedRef.current = expanded;

  const runwayVh = computeExperienceRunwayVh(count);
  const hasScrollDrive = count > 1 && runwayVh > 0;

  const sidebarItems: LineSidebarItem[] = useMemo(
    () =>
      items.map((item) => ({
        id: item.id,
        label: item.company,
        meta: extractPeriodHeadline(
          item.startDate,
          item.endDate,
          item.current
        ).replace("–", "—"),
      })),
    [items]
  );

  useEffect(() => {
    if (count === 0) {
      activeIndexRef.current = 0;
      setActiveIndex(0);
      setExpanded(false);
      setStageState({ currentIndex: 0, direction: 1, token: 0, exiting: null });
      return;
    }
    if (activeIndexRef.current >= count) {
      const clamped = count - 1;
      activeIndexRef.current = clamped;
      setActiveIndex(clamped);
      setStageState({
        currentIndex: clamped,
        direction: 1,
        token: ++tokenRef.current,
        exiting: null,
      });
    }
  }, [count]);

  // Transição suave sobreposta (crossfade + deslize leve) quando o card ativo muda
  useEffect(() => {
    if (count === 0) return;

    setStageState((prev) => {
      if (prev.currentIndex === activeIndex) return prev;

      const direction: 1 | -1 = activeIndex > prev.currentIndex ? 1 : -1;
      const nextToken = ++tokenRef.current;

      const prefersReduced =
        typeof window !== "undefined" &&
        window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

      if (prefersReduced) {
        return {
          currentIndex: activeIndex,
          direction,
          token: nextToken,
          exiting: null,
        };
      }

      const exitingItem = items[Math.min(prev.currentIndex, count - 1)];
      return {
        currentIndex: activeIndex,
        direction,
        token: nextToken,
        exiting: exitingItem
          ? {
              item: exitingItem,
              index: prev.currentIndex,
              wasExpanded: expandedRef.current,
              direction,
              token: nextToken,
            }
          : null,
      };
    });

    setExpanded(false);
  }, [activeIndex, count, items]);

  // Executa a animação de entrada e saída em paralelo sem cortes bruscos
  useLayoutEffect(() => {
    if (count === 0 || stageState.token === 0 || typeof window === "undefined") {
      return;
    }

    const prefersReduced = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced) return;

    const enterEl = enteringRef.current;
    const exitEl = exitingRef.current;
    const { direction, token } = stageState;

    if (exitEl) {
      gsap.killTweensOf(exitEl);
      gsap.fromTo(
        exitEl,
        { opacity: 1, y: 0, scale: 1 },
        {
          opacity: 0,
          y: -direction * 14,
          scale: 0.99,
          duration: 0.52,
          ease: "power2.inOut",
          onComplete: () => {
            setStageState((prev) =>
              prev.exiting && prev.exiting.token === token
                ? { ...prev, exiting: null }
                : prev
            );
          },
        }
      );
    }

    if (enterEl) {
      gsap.killTweensOf(enterEl);
      gsap.fromTo(
        enterEl,
        { opacity: 0, y: direction * 20, scale: 0.992 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.85,
          delay: exitEl ? 0.14 : 0,
          ease: "power2.out",
          clearProps: "transform,opacity",
        }
      );
    }
  }, [count, stageState.token]); // eslint-disable-line react-hooks/exhaustive-deps

  // Single ScrollTrigger driving LineSidebar selection smoothly as the user scrolls
  useLayoutEffect(() => {
    const runwayEl = runwayRef.current;
    if (!runwayEl || !hasScrollDrive || typeof window === "undefined") {
      return undefined;
    }

    const applyProgress = (progress: number) => {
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

    return () => {
      ctx.revert();
    };
  }, [count, hasScrollDrive]);

  const scrollRunwayToIndex = useCallback(
    (index: number, behavior: ScrollBehavior) => {
      const runwayEl = runwayRef.current;
      if (!runwayEl || !hasScrollDrive || typeof window === "undefined") return;

      const rect = runwayEl.getBoundingClientRect();
      const runwayTop = rect.top + window.scrollY;
      const scrollableSpan = Math.max(
        0,
        runwayEl.offsetHeight - window.innerHeight
      );
      if (scrollableSpan <= 0) return;

      const targetProgress = computeExperienceScrollProgressForIndex(
        index,
        count
      );
      const targetY = runwayTop + targetProgress * scrollableSpan;

      window.scrollTo({
        top: Math.round(targetY),
        behavior,
      });
    },
    [count, hasScrollDrive]
  );

  const handleSelect = useCallback(
    (index: number) => {
      if (count <= 0) return;
      const safeIdx = Math.max(0, Math.min(count - 1, index));
      activeIndexRef.current = safeIdx;
      setActiveIndex(safeIdx);
      setExpanded(false);

      const prefersReduced =
        typeof window !== "undefined" &&
        window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
      scrollRunwayToIndex(safeIdx, prefersReduced ? "auto" : "smooth");
    },
    [count, scrollRunwayToIndex]
  );

  const handleToggleExpand = useCallback(() => {
    setExpanded((prev) => !prev);
  }, []);

  const safeCurrentIndex = Math.min(stageState.currentIndex, Math.max(count - 1, 0));
  const currentItem = count > 0 ? items[safeCurrentIndex] : null;
  const exitingSnapshot = stageState.exiting;

  return (
    <section
      id="experiencia"
      aria-labelledby="experiencia-heading"
      className="relative"
    >
      {/* Cabeçalho rola naturalmente acima do palco sticky */}
      <div className="mx-auto w-full max-w-[1360px] px-4 pt-24 pb-8 sm:px-6 md:px-12 md:pt-32 md:pb-10">
        <AnimatedContent
          distance={36}
          duration={0.8}
          ease="power3.out"
          threshold={0.18}
          className="max-w-2xl"
        >
          <h2
            id="experiencia-heading"
            className="font-display text-[clamp(2.5rem,5vw,3.9rem)] font-normal leading-[1.02] tracking-[-0.02em] text-[#FAFAFA]"
          >
            {experience.heading}
          </h2>
          {experience.subtitle && (
            <p className="mt-4 max-w-[40ch] text-sm leading-[1.68] text-[#A3A3A3] md:text-[15px]">
              {experience.subtitle}
            </p>
          )}
        </AnimatedContent>
      </div>

      {count === 0 ? (
        <div className="mx-auto w-full max-w-[1360px] px-4 pb-24 sm:px-6 md:px-12 md:pb-32">
          <div className="border-t border-b border-white/[0.12] py-14">
            <p className="font-display text-2xl font-normal text-[#FAFAFA] md:text-3xl">
              Trajetória em atualização
            </p>
            <p className="mt-3 max-w-md text-sm leading-[1.68] text-[#9A9A9A]">
              As experiências profissionais serão exibidas aqui assim que forem
              adicionadas.
            </p>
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
            className={`${
              hasScrollDrive
                ? "sticky top-0 flex min-h-screen flex-col justify-center"
                : "flex flex-col justify-center pb-24 md:pb-32"
            } mx-auto w-full max-w-[1360px] px-3.5 pt-[72px] pb-10 sm:px-6 md:px-12 md:py-16`}
          >
            <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:items-center lg:gap-10 xl:gap-14">
              {/* Esquerda: Line Sidebar (React Bits) sincronizado com a rolagem */}
              {count > 1 && (
                <div className="lg:col-span-4">
                  <LineSidebar
                    items={sidebarItems}
                    activeIndex={activeIndex}
                    onSelect={handleSelect}
                    accentColor="#FAFAFA"
                    textColor="#8E8E8E"
                    markerColor="rgba(255, 255, 255, 0.22)"
                    showIndex
                    showMarker
                    proximityRadius={110}
                    maxShift={20}
                    falloff="smooth"
                  />
                </div>
              )}

              {/* Direita: apenas um card visível por vez com crossfade sobreposto suave */}
              <div
                className={
                  count > 1
                    ? "lg:col-span-7 lg:col-start-6"
                    : "max-w-3xl lg:col-span-8"
                }
              >
                <div className="relative">
                  {exitingSnapshot && (
                    <div
                      key={`exit-${exitingSnapshot.token}`}
                      ref={exitingRef}
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 top-0 z-0 will-change-[transform,opacity]"
                    >
                      <ExperiencePanel
                        item={exitingSnapshot.item}
                        index={exitingSnapshot.index}
                        isExpanded={exitingSnapshot.wasExpanded}
                        onToggle={() => {}}
                      />
                    </div>
                  )}

                  {currentItem && (
                    <div
                      key={`enter-${currentItem.id}-${stageState.token}`}
                      ref={enteringRef}
                      className="relative z-10 will-change-[transform,opacity]"
                    >
                      <ExperiencePanel
                        item={currentItem}
                        index={safeCurrentIndex}
                        isExpanded={expanded}
                        onToggle={handleToggleExpand}
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
