import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { gsap } from "gsap";
import { portfolioData } from "../data/portfolioData";
import type { ExperienceItem } from "../data/experience";
import {
  computeActiveExperienceFromProgress,
  computeContinuousScrollMotion,
  computeExperienceRunwayVh,
  computeExperienceScrollProgressForIndex,
  computeMobileFocusScrollTarget,
  extractPeriodHeadline,
  stepScrollMomentum,
} from "../utils/experience";
import { AnimatedContent } from "./AnimatedContent";
import { LineSidebar, type LineSidebarItem } from "./LineSidebar";
import { ExperiencePanel } from "./ExperiencePanel";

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
  const [isCompactViewport, setIsCompactViewport] = useState(false);

  const [stageState, setStageState] = useState<StageState>({
    currentIndex: 0,
    direction: 1,
    token: 0,
    exiting: null,
  });

  const runwayRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const enteringRef = useRef<HTMLDivElement>(null);
  const exitingRef = useRef<HTMLDivElement>(null);
  const activeToggleRef = useRef<HTMLButtonElement>(null);
  const activeIndexRef = useRef(0);
  const expandedRef = useRef(false);
  const isCompactViewportRef = useRef(false);
  const isMobileFocusedRef = useRef(false);
  const lastProgressRef = useRef(0);
  const momentumStateRef = useRef({ current: 0, velocity: 0 });
  const returnScrollYRef = useRef<number | null>(null);
  const scrollLockUntilRef = useRef(0);
  const scrollTweenRef = useRef<gsap.core.Tween | null>(null);
  const programmaticTargetRef = useRef<number | null>(null);

  expandedRef.current = expanded;
  isCompactViewportRef.current = isCompactViewport;
  const isMobileFocused = isCompactViewport && expanded && count > 0;
  isMobileFocusedRef.current = isMobileFocused;

  // Detecta viewport compacto (< lg / 1024px), onde LineSidebar fica empilhado acima do card
  useEffect(() => {
    if (typeof window === "undefined") return;
    const mql = window.matchMedia("(max-width: 1023px)");
    const sync = () => {
      setIsCompactViewport(mql.matches);
      isCompactViewportRef.current = mql.matches;
    };
    sync();
    mql.addEventListener("change", sync);
    return () => mql.removeEventListener("change", sync);
  }, []);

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
      setStageState((prev) => ({
        currentIndex: clamped,
        direction: 1,
        token: prev.token + 1,
        exiting: null,
      }));
    }
  }, [count]);

  // Transição suave sobreposta (crossfade + deslize direcional) quando o card ativo muda
  useEffect(() => {
    if (count === 0) return;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    const wasExpanded = expandedRef.current;

    setStageState((prev) => {
      if (prev.currentIndex === activeIndex) return prev;

      const direction: 1 | -1 = activeIndex > prev.currentIndex ? 1 : -1;
      const nextToken = prev.token + 1;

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
              wasExpanded,
              direction,
              token: nextToken,
            }
          : null,
      };
    });

    setExpanded(false);
  }, [activeIndex, count, items]);

  // Executa a animação direcional sincronizada sem flash inicial ou salto de altura
  useLayoutEffect(() => {
    if (count === 0 || stageState.token === 0 || typeof window === "undefined") {
      return undefined;
    }

    const prefersReduced = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReduced) return undefined;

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
          y: -direction * 18,
          scale: 0.985,
          duration: 0.2,
          ease: "power2.in",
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
        { opacity: 0, y: direction * 20, scale: 0.988 },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.38,
          delay: exitEl ? 0.19 : 0,
          ease: "power3.out",
          clearProps: "transform,opacity",
        }
      );
    }

    return () => {
      if (exitEl) gsap.killTweensOf(exitEl);
      if (enterEl) gsap.killTweensOf(enterEl);
    };
  }, [count, stageState.token]); // eslint-disable-line react-hooks/exhaustive-deps

  // Motor de física com inércia customizada (mola criticamente amortecida via rAF)
  // para sensação contínua, fluida e natural sem bloquear a rolagem nativa.
  useLayoutEffect(() => {
    const runwayEl = runwayRef.current;
    if (!runwayEl || !hasScrollDrive || typeof window === "undefined") {
      return undefined;
    }

    const readTargetProgress = () => {
      const rect = runwayEl.getBoundingClientRect();
      const span = Math.max(1, runwayEl.offsetHeight - window.innerHeight);
      return Math.max(0, Math.min(1, -rect.top / span));
    };

    const applyContinuousVars = (
      railProgress: number,
      springProgress: number,
      idx: number,
      velocity: number
    ) => {
      const stageEl = stageRef.current;
      if (!stageEl) return;
      const prefersReduced = window.matchMedia?.(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      const motion = computeContinuousScrollMotion(
        springProgress,
        count,
        idx,
        prefersReduced ? 0 : velocity
      );
      // A barra de progresso acompanha o scroll real 1:1 para manter movimento proporcional ao restante da página
      stageEl.style.setProperty("--exp-progress", railProgress.toFixed(4));
      stageEl.style.setProperty("--exp-sheen-x", `${motion.sheenPercent}%`);
      stageEl.style.setProperty(
        "--exp-velocity-glow",
        motion.velocityGlow.toFixed(3)
      );
      if (prefersReduced || isMobileFocusedRef.current) {
        stageEl.style.setProperty("--exp-sidebar-drift", "0px");
        stageEl.style.setProperty("--exp-card-drift", "0px");
      } else {
        stageEl.style.setProperty(
          "--exp-sidebar-drift",
          `${motion.sidebarDriftPx}px`
        );
        stageEl.style.setProperty("--exp-card-drift", `${motion.cardDriftPx}px`);
      }
    };

    const syncSelectionFromProgress = (progress: number) => {
      if (programmaticTargetRef.current !== null) {
        return programmaticTargetRef.current;
      }
      const nextIdx = computeActiveExperienceFromProgress(progress, count);
      if (nextIdx >= 0 && nextIdx !== activeIndexRef.current) {
        activeIndexRef.current = nextIdx;
        setActiveIndex(nextIdx);
      }
      return Math.max(0, nextIdx);
    };

    let targetProgress = readTargetProgress();
    // Inicializa exatamente no ponto atual da rolagem sem salto inicial
    momentumStateRef.current = { current: targetProgress, velocity: 0 };
    lastProgressRef.current = targetProgress;
    applyContinuousVars(
      targetProgress,
      targetProgress,
      syncSelectionFromProgress(targetProgress),
      0
    );

    let rafId: number | null = null;
    let lastTimestamp = performance.now();

    const tick = (now: number) => {
      if (
        isMobileFocusedRef.current ||
        performance.now() < scrollLockUntilRef.current
      ) {
        rafId = null;
        return;
      }

      const dtSeconds = Math.min(0.05, Math.max(0.001, (now - lastTimestamp) / 1000));
      lastTimestamp = now;

      const prefersReduced = window.matchMedia?.(
        "(prefers-reduced-motion: reduce)"
      ).matches;

      if (prefersReduced) {
        momentumStateRef.current = { current: targetProgress, velocity: 0 };
        lastProgressRef.current = targetProgress;
        const idx = syncSelectionFromProgress(targetProgress);
        applyContinuousVars(targetProgress, targetProgress, idx, 0);
        rafId = null;
        return;
      }

      const step = stepScrollMomentum(
        momentumStateRef.current,
        targetProgress,
        dtSeconds,
        {
          stiffness: 195,
          damping: Math.sqrt(195) * 2.02,
          epsilon: 0.00015,
        }
      );

      momentumStateRef.current = {
        current: step.current,
        velocity: step.velocity,
      };
      lastProgressRef.current = targetProgress;

      const idx = syncSelectionFromProgress(targetProgress);
      applyContinuousVars(targetProgress, step.current, idx, step.velocity);

      if (!step.settled) {
        rafId = window.requestAnimationFrame(tick);
      } else {
        rafId = null;
      }
    };

    const startMomentumLoop = () => {
      if (
        isMobileFocusedRef.current ||
        performance.now() < scrollLockUntilRef.current
      ) {
        return;
      }
      targetProgress = readTargetProgress();
      if (rafId === null) {
        lastTimestamp = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    window.addEventListener("scroll", startMomentumLoop, { passive: true });
    window.addEventListener("resize", startMomentumLoop, { passive: true });

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", startMomentumLoop);
      window.removeEventListener("resize", startMomentumLoop);
    };
  }, [count, hasScrollDrive]);

  // Centraliza o card serenamente quando entra em foco no mobile (zera o drift e a velocidade)
  useEffect(() => {
    const stageEl = stageRef.current;
    if (!stageEl || typeof window === "undefined") return;
    if (isMobileFocused) {
      momentumStateRef.current.velocity = 0;
      stageEl.style.setProperty("--exp-sidebar-drift", "0px");
      stageEl.style.setProperty("--exp-card-drift", "0px");
      stageEl.style.setProperty("--exp-velocity-glow", "0.48");
    } else {
      const motion = computeContinuousScrollMotion(
        lastProgressRef.current,
        count,
        activeIndexRef.current,
        0
      );
      stageEl.style.setProperty(
        "--exp-sidebar-drift",
        `${motion.sidebarDriftPx}px`
      );
      stageEl.style.setProperty("--exp-card-drift", `${motion.cardDriftPx}px`);
      stageEl.style.setProperty(
        "--exp-velocity-glow",
        motion.velocityGlow.toFixed(3)
      );
    }
  }, [count, isMobileFocused]);

  const cancelScrollGlide = useCallback(() => {
    programmaticTargetRef.current = null;
    if (scrollTweenRef.current) {
      scrollTweenRef.current.kill();
      scrollTweenRef.current = null;
    }
  }, []);

  const glideScrollTo = useCallback(
    (targetY: number, duration = 0.68, onComplete?: () => void) => {
      if (typeof window === "undefined") return;
      if (scrollTweenRef.current) {
        scrollTweenRef.current.kill();
        scrollTweenRef.current = null;
      }
      const clampedTarget = Math.max(0, Math.round(targetY));
      const startY = window.scrollY;
      if (Math.abs(clampedTarget - startY) <= 4) {
        onComplete?.();
        return;
      }

      const prefersReduced = window.matchMedia?.(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      if (prefersReduced) {
        window.scrollTo({ top: clampedTarget, behavior: "auto" });
        onComplete?.();
        return;
      }

      const proxy = { y: startY };
      scrollTweenRef.current = gsap.to(proxy, {
        y: clampedTarget,
        duration,
        ease: "power3.inOut",
        overwrite: "auto",
        onUpdate: () => {
          window.scrollTo({ top: proxy.y, behavior: "instant" });
        },
        onComplete: () => {
          scrollTweenRef.current = null;
          onComplete?.();
        },
      });
    },
    []
  );

  const handleSelect = useCallback(
    (index: number) => {
      if (count <= 0) return;
      const safeIdx = Math.max(0, Math.min(count - 1, index));
      activeIndexRef.current = safeIdx;
      setActiveIndex(safeIdx);
      setExpanded(false);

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
        safeIdx,
        count
      );
      const targetY = runwayTop + targetProgress * scrollableSpan;

      programmaticTargetRef.current = safeIdx;
      glideScrollTo(targetY, 0.56, () => {
        programmaticTargetRef.current = null;
      });
    },
    [count, glideScrollTo, hasScrollDrive]
  );

  // Interrompe o glide automático se o usuário interagir manualmente com a rolagem
  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    window.addEventListener("wheel", cancelScrollGlide, { passive: true });
    window.addEventListener("touchstart", cancelScrollGlide, { passive: true });
    return () => {
      window.removeEventListener("wheel", cancelScrollGlide);
      window.removeEventListener("touchstart", cancelScrollGlide);
      cancelScrollGlide();
    };
  }, [cancelScrollGlide]);

  const restoreSectionScroll = useCallback(() => {
    if (typeof window === "undefined") return;
    const savedY = returnScrollYRef.current;
    returnScrollYRef.current = null;
    if (savedY === null) return;

    if (Math.abs(savedY - window.scrollY) > 4) {
      const prefersReduced = window.matchMedia?.(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      scrollLockUntilRef.current =
        performance.now() + (prefersReduced ? 80 : 820);
      glideScrollTo(savedY, 0.62);
    }
  }, [glideScrollTo]);

  const handleCloseFocus = useCallback(
    (restoreKeyboardFocus = false) => {
      isMobileFocusedRef.current = false;
      setExpanded(false);
      if (isCompactViewportRef.current) {
        restoreSectionScroll();
      }
      if (restoreKeyboardFocus) {
        window.requestAnimationFrame(() => {
          activeToggleRef.current?.focus({ preventScroll: true });
        });
      }
    },
    [restoreSectionScroll]
  );

  const handleToggleExpand = useCallback(() => {
    const currentlyExpanded = expandedRef.current;

    if (currentlyExpanded) {
      handleCloseFocus(false);
      return;
    }

    if (isCompactViewportRef.current && typeof window !== "undefined") {
      returnScrollYRef.current = window.scrollY;
      isMobileFocusedRef.current = true;
      setExpanded(true);

      const runwayEl = runwayRef.current;

      if (runwayEl && hasScrollDrive) {
        const rect = runwayEl.getBoundingClientRect();
        const runwayTop = rect.top + window.scrollY;
        const scrollableSpan = Math.max(
          0,
          runwayEl.offsetHeight - window.innerHeight
        );
        const targetY = computeMobileFocusScrollTarget(
          window.scrollY,
          runwayTop,
          scrollableSpan
        );
        glideScrollTo(targetY, 0.68);
      } else {
        window.requestAnimationFrame(() => {
          const el = enteringRef.current;
          if (!el) return;
          const rect = el.getBoundingClientRect();
          const centeredTarget =
            window.scrollY +
            rect.top -
            Math.max(72, (window.innerHeight - rect.height) / 2);
          glideScrollTo(centeredTarget, 0.68);
        });
      }
      return;
    }

    setExpanded(true);
  }, [glideScrollTo, handleCloseFocus, hasScrollDrive]);

  // Permite sair do foco do card com Escape no mobile (ou fechar no desktop)
  useEffect(() => {
    if (!expanded || typeof window === "undefined") return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        handleCloseFocus(true);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [expanded, handleCloseFocus]);

  const safeCurrentIndex = Math.min(stageState.currentIndex, Math.max(count - 1, 0));
  const currentItem = count > 0 ? items[safeCurrentIndex] : null;
  const exitingSnapshot = stageState.exiting;

  return (
    <section
      id="experiencia"
      aria-labelledby="experiencia-heading"
      data-mobile-focus={isMobileFocused ? "true" : "false"}
      className="relative"
    >
      {/* Cabeçalho rola naturalmente acima do palco sticky; suaviza para fora no foco mobile */}
      <div
        aria-hidden={isMobileFocused || undefined}
        className={`mx-auto w-full max-w-[1360px] px-4 pt-24 pb-8 transition-[opacity,transform] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none sm:px-6 md:px-12 md:pt-32 md:pb-10 ${
          isMobileFocused
            ? "pointer-events-none -translate-y-4 opacity-0 duration-400"
            : "translate-y-0 opacity-100 duration-550 delay-100"
        }`}
      >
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
            ref={stageRef}
            data-testid="experience-sticky-stage"
            className={`${
              hasScrollDrive
                ? "sticky top-0 flex min-h-screen flex-col justify-center"
                : "flex flex-col justify-center pb-24 md:pb-32"
            } mx-auto w-full max-w-[1360px] px-3.5 pt-[72px] pb-10 transition-[padding] duration-650 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none sm:px-6 md:px-12 md:py-16 ${
              isMobileFocused ? "pb-8 pt-[72px]" : ""
            }`}
          >
            <div
              className={`grid grid-cols-1 items-start transition-[gap] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none lg:grid-cols-12 lg:items-center lg:gap-10 xl:gap-14 ${
                isMobileFocused
                  ? "gap-0 duration-650 delay-40"
                  : "gap-8 duration-550 delay-50"
              }`}
            >
              {/* Esquerda: Line Sidebar + fio contínuo sincronizado pixel-a-pixel com o scroll */}
              {count > 1 && (
                <div
                  aria-hidden={isMobileFocused || undefined}
                  className={`grid transition-[grid-template-rows,opacity,transform,visibility] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none lg:col-span-4 lg:visible lg:grid-rows-[1fr] lg:translate-y-0 lg:scale-100 lg:opacity-100 lg:delay-0 ${
                    isMobileFocused
                      ? "pointer-events-none invisible grid-rows-[0fr] -translate-y-3 scale-[0.985] opacity-0 duration-600"
                      : "visible grid-rows-[1fr] translate-y-0 scale-100 opacity-100 duration-550 delay-75"
                  }`}
                >
                  <div className="overflow-hidden lg:overflow-visible">
                    <div
                      className="relative pl-4 sm:pl-5 will-change-transform motion-reduce:transform-none"
                      style={{
                        transform:
                          "translate3d(0, var(--exp-sidebar-drift, 0px), 0)",
                      }}
                    >
                      {/* Fio vertical editorial contínuo: responde com inércia real entre os marcos */}
                      <div
                        aria-hidden="true"
                        className="pointer-events-none absolute top-4 bottom-4 left-0 w-px bg-white/[0.08] sm:top-5 sm:bottom-5"
                      >
                        <div
                          className="h-full w-full origin-top bg-[linear-gradient(to_bottom,rgba(255,255,255,0.22),rgba(250,250,250,0.88))] will-change-[transform,opacity]"
                          style={{
                            transform: "scaleY(var(--exp-progress, 0))",
                            opacity: "var(--exp-velocity-glow, 0.55)",
                          }}
                        />
                      </div>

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
                  </div>
                </div>
              )}

              {/* Direita: apenas um card visível por vez com leve paralaxe contínua e crossfade suave */}
              <div
                className={
                  count > 1
                    ? "lg:col-span-7 lg:col-start-6"
                    : "max-w-3xl lg:col-span-8"
                }
              >
                <div
                  className="relative will-change-transform motion-reduce:transform-none"
                  style={{
                    transform:
                      "translate3d(0, var(--exp-card-drift, 0px), 0)",
                  }}
                >
                  {/* Reflexo sutil contínuo viajando horizontalmente conforme a inércia da rolagem */}
                  {hasScrollDrive && !isMobileFocused && (
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-6 top-0 z-20 h-px overflow-hidden"
                      style={{ opacity: "var(--exp-velocity-glow, 0.55)" }}
                    >
                      <div
                        className="flex h-full w-full justify-center will-change-transform"
                        style={{
                          transform:
                            "translate3d(calc((var(--exp-progress, 0) - 0.5) * 68%), 0, 0)",
                        }}
                      >
                        <div className="h-full w-28 bg-[linear-gradient(to_right,transparent,rgba(250,250,250,0.58),transparent)]" />
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 [&>*]:[grid-area:1/1]">
                    {exitingSnapshot && (
                      <div
                        key={`exit-${exitingSnapshot.token}`}
                        ref={exitingRef}
                        aria-hidden="true"
                        className="pointer-events-none relative z-0 will-change-[transform,opacity]"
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
                        style={
                          stageState.token > 0 && exitingSnapshot
                            ? { opacity: 0 }
                            : undefined
                        }
                        className="relative z-10 will-change-[transform,opacity]"
                      >
                        <ExperiencePanel
                          item={currentItem}
                          index={safeCurrentIndex}
                          isExpanded={expanded}
                          isFocused={isMobileFocused}
                          onToggle={handleToggleExpand}
                          onClose={() => handleCloseFocus(true)}
                          toggleRef={activeToggleRef}
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
