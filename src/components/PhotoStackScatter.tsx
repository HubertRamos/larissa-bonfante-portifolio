import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight } from "lucide-react";
import gsap from "gsap";
import type { PortfolioProject } from "../data/portfolioData";
import {
  computePhotoStackLayout,
  hasConfiguredUrl,
} from "../utils/portfolio";
import { ProjectFrameVisual } from "./ProjectFrameVisual";
import { TiltedCard } from "./TiltedCard";

type AnimationPhase = "waiting" | "dropping" | "scattering" | "settled";

interface PhotoStackScatterProps {
  projects: PortfolioProject[];
  onSelectProject: (index: number, cardEl?: HTMLButtonElement | null) => void;
  onRegisterCard?: (index: number, el: HTMLButtonElement | null) => void;
}

/**
 * Fully dynamic GSAP component supporting ANY number of projects (1, 2, 3, 4, 5, 6, 10, 15+):
 * - 1 project: falls cleanly into the exact center and stays featured (no artificial pile or scatter).
 * - 2+ projects: rapid sequential vertical drops -> centered organic stack -> simultaneous scatter (zero stagger).
 * - Timing, card dimensions, rows, columns, and stage height adapt automatically to project count and viewport width.
 * - Plays once when entering the viewport and repositions smoothly on window resize without replaying.
 */
export function PhotoStackScatter({
  projects,
  onSelectProject,
  onRegisterCard,
}: PhotoStackScatterProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const timelineRef = useRef<gsap.core.Timeline | null>(null);
  const hasPlayedRef = useRef(false);
  const phaseRef = useRef<AnimationPhase>("waiting");

  const [containerWidth, setContainerWidth] = useState(1120);
  const [phase, setPhase] = useState<AnimationPhase>("waiting");
  const [reducedMotion, setReducedMotion] = useState(false);

  const setPhaseSynced = useCallback((next: AnimationPhase) => {
    phaseRef.current = next;
    setPhase(next);
  }, []);

  const layout = useMemo(
    () => computePhotoStackLayout(containerWidth, projects.length),
    [containerWidth, projects.length]
  );

  const layoutRef = useRef(layout);
  layoutRef.current = layout;

  const projectsKey = useMemo(
    () => projects.map((p) => p.id).join("|"),
    [projects]
  );

  const isSingle = projects.length === 1;

  // Respect prefers-reduced-motion
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReducedMotion(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  // Measure container width responsively
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const measure = () => {
      const width = el.getBoundingClientRect().width;
      if (width > 0) {
        setContainerWidth((prev) =>
          Math.abs(prev - width) < 2 ? prev : Math.round(width)
        );
      }
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [projects.length]);

  const placeCardsAtFinalPositions = useCallback((animate = false) => {
    const currentLayout = layoutRef.current;
    cardRefs.current.forEach((el, i) => {
      const pose = currentLayout.poses[i];
      if (!el || !pose) return;

      if (animate) {
        gsap.to(el, {
          xPercent: -50,
          yPercent: -50,
          x: pose.scatterX,
          y: pose.scatterY,
          rotation: pose.scatterRotation,
          scale: 1,
          opacity: 1,
          duration: 0.36,
          ease: "power2.out",
          overwrite: "auto",
        });
      } else {
        gsap.set(el, {
          xPercent: -50,
          yPercent: -50,
          x: pose.scatterX,
          y: pose.scatterY,
          rotation: pose.scatterRotation,
          scale: 1,
          opacity: 1,
        });
      }
    });
  }, []);

  const placeCardsAboveStage = useCallback(() => {
    const currentLayout = layoutRef.current;
    cardRefs.current.forEach((el, i) => {
      const pose = currentLayout.poses[i];
      if (!el || !pose) return;
      gsap.set(el, {
        xPercent: -50,
        yPercent: -50,
        x: pose.dropStartX,
        y: pose.dropStartY,
        rotation: pose.dropStartRotation,
        scale: 1.03,
        opacity: 0,
      });
    });
  }, []);

  const playSequence = useCallback(() => {
    const cards = cardRefs.current
      .slice(0, projects.length)
      .filter((el): el is HTMLButtonElement => Boolean(el));
    if (cards.length === 0) return;

    timelineRef.current?.kill();
    timelineRef.current = null;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      placeCardsAtFinalPositions(false);
      setPhaseSynced("settled");
      return;
    }

    const currentLayout = layoutRef.current;
    const { timing, shouldScatter } = currentLayout;

    placeCardsAboveStage();
    setPhaseSynced("dropping");

    const tl = gsap.timeline({
      defaults: { overwrite: "auto" },
      onComplete: () => {
        setPhaseSynced("settled");
      },
    });

    // Phase 1: Sequential rapid vertical drop (power3.out)
    cards.forEach((el, i) => {
      const pose = currentLayout.poses[i];
      if (!pose) return;
      const startTime = i * timing.dropInterval;

      tl.to(
        el,
        {
          opacity: 1,
          duration: 0.06,
          ease: "none",
        },
        startTime
      );

      tl.to(
        el,
        {
          x: shouldScatter ? pose.stackX : pose.scatterX,
          y: shouldScatter ? pose.stackY : pose.scatterY,
          rotation: shouldScatter ? pose.stackRotation : pose.scatterRotation,
          scale: 1,
          duration: timing.dropDuration,
          ease: "power3.out",
        },
        startTime
      );
    });

    // Phase 2: Simultaneous outward scatter (only when there are 2+ projects)
    if (shouldScatter) {
      tl.addLabel("scatter", timing.scatterStartTime);
      tl.call(() => setPhaseSynced("scattering"), undefined, "scatter");

      cards.forEach((el, i) => {
        const pose = currentLayout.poses[i];
        if (!pose) return;
        tl.to(
          el,
          {
            x: pose.scatterX,
            y: pose.scatterY,
            rotation: pose.scatterRotation,
            scale: 1,
            duration: timing.scatterDuration,
            ease: "power3.out",
          },
          "scatter"
        );
      });
    }

    timelineRef.current = tl;
  }, [
    placeCardsAboveStage,
    placeCardsAtFinalPositions,
    projects.length,
    setPhaseSynced,
  ]);

  // Reset & arm one-shot IntersectionObserver whenever the project set actually changes
  useEffect(() => {
    hasPlayedRef.current = false;
    timelineRef.current?.kill();
    timelineRef.current = null;

    if (projects.length === 0) {
      setPhaseSynced("settled");
      return;
    }

    if (reducedMotion) {
      placeCardsAtFinalPositions(false);
      setPhaseSynced("settled");
      hasPlayedRef.current = true;
      return;
    }

    placeCardsAboveStage();
    setPhaseSynced("waiting");

    const el = stageRef.current;
    if (!el) return;

    const triggerOnce = () => {
      if (hasPlayedRef.current) return;
      hasPlayedRef.current = true;
      playSequence();
    };

    // Scale intersection threshold down for tall multi-row stages so they always trigger cleanly
    const adaptiveThreshold = Math.max(
      0.04,
      Math.min(0.14, 140 / Math.max(layoutRef.current.stageH, 1))
    );

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry && entry.isIntersecting) {
          observer.disconnect();
          triggerOnce();
        }
      },
      { threshold: adaptiveThreshold }
    );

    observer.observe(el);

    return () => {
      observer.disconnect();
      timelineRef.current?.kill();
      timelineRef.current = null;
    };
  }, [
    placeCardsAboveStage,
    placeCardsAtFinalPositions,
    playSequence,
    projects.length,
    projectsKey,
    reducedMotion,
    setPhaseSynced,
  ]);

  // Smoothly reorganize responsive coordinates on window resize without replaying the drop sequence
  useEffect(() => {
    if (projects.length === 0) return;

    if (phaseRef.current === "settled") {
      placeCardsAtFinalPositions(true);
    } else if (phaseRef.current === "waiting") {
      placeCardsAboveStage();
    } else if (phaseRef.current === "scattering" || phaseRef.current === "dropping") {
      timelineRef.current?.kill();
      timelineRef.current = null;
      placeCardsAtFinalPositions(true);
      setPhaseSynced("settled");
    }
  }, [
    containerWidth,
    placeCardsAboveStage,
    placeCardsAtFinalPositions,
    projects.length,
    setPhaseSynced,
  ]);

  if (projects.length === 0) {
    return null;
  }

  const compactOverlay = layout.tier === "mobile" || projects.length >= 7;

  return (
    <div ref={containerRef} className="mt-10 flex flex-col gap-6">
      {/* Dynamic matte stage handling 1 featured drop OR N-project stack -> simultaneous scatter */}
      <div
        ref={stageRef}
        data-testid="photo-stack-stage"
        data-phase={phase}
        data-project-count={projects.length}
        data-scatter-time={layout.timing.scatterStartTime.toFixed(2)}
        aria-label="Galeria interativa de projetos"
        className={`relative w-full transition-[height] duration-300 ease-out ${
          phase === "settled" ? "overflow-visible" : "overflow-hidden"
        }`}
        style={{ height: `${layout.stageH}px` }}
      >
        {/* Subtle center crosshair anchoring the drop pile (only for 2+ project stack) */}
        {layout.shouldScatter && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-1/2 h-8 w-8 -translate-x-1/2 -translate-y-1/2 opacity-20"
          >
            <span className="absolute top-1/2 left-0 h-[1px] w-full -translate-y-1/2 bg-white/60" />
            <span className="absolute top-0 left-1/2 h-full w-[1px] -translate-x-1/2 bg-white/60" />
          </div>
        )}

        {/* Dynamic photographic TiltedCard prints */}
        {projects.map((project, index) => {
          const hasExternalLink = Boolean(
            project.url && hasConfiguredUrl({ href: project.url })
          );

          return (
            <button
              key={project.id}
              ref={(el) => {
                cardRefs.current[index] = el;
                onRegisterCard?.(index, el);
              }}
              type="button"
              data-testid="photo-stack-card"
              data-card-index={index}
              onClick={() => onSelectProject(index, cardRefs.current[index])}
              aria-label={`Abrir visualização de ${project.title}`}
              style={{
                width: `${layout.cardW}px`,
                height: `${layout.cardH}px`,
                opacity: reducedMotion ? 1 : 0,
                zIndex: index + 1,
              }}
              className="group absolute top-1/2 left-1/2 block text-left will-change-transform hover:!z-30 focus-visible:!z-30 focus-visible:outline focus-visible:outline-1 focus-visible:outline-white focus-visible:outline-offset-4"
            >
              <TiltedCard
                imageSrc={project.image.trim() || undefined}
                altText={project.imageAlt}
                captionText={project.title}
                rotateAmplitude={isSingle ? 10 : 13}
                scaleOnHover={isSingle ? 1.04 : 1.07}
                showTooltip
                displayOverlayContent
                overlayContent={
                  <div
                    className={`absolute right-2 bottom-2 left-2 border border-white/26 bg-[#050505]/88 shadow-[0_16px_34px_rgba(0,0,0,0.88)] backdrop-blur-sm ${
                      isSingle
                        ? "max-w-md px-4 py-3 sm:right-auto sm:bottom-5 sm:left-5"
                        : compactOverlay
                          ? "px-2 py-1.5 sm:px-2.5 sm:py-1.5"
                          : "px-2.5 py-1.5 sm:right-auto sm:bottom-3.5 sm:left-3.5 sm:max-w-[86%] sm:px-3.5 sm:py-2"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <div className="flex min-w-0 items-center gap-1.5 text-[8px] tracking-[0.12em] text-[#A3A3A3] uppercase sm:text-[10px]">
                        <span className="tabular-nums">{project.index}</span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{project.category}</span>
                        {isSingle && project.year && project.year !== "—" && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums">{project.year}</span>
                          </>
                        )}
                      </div>
                      {hasExternalLink && (
                        <ArrowUpRight
                          className="h-3 w-3 shrink-0 text-[#A3A3A3]"
                          strokeWidth={1.6}
                          aria-hidden="true"
                        />
                      )}
                    </div>
                    <span
                      className={`font-display mt-0.5 block truncate font-normal tracking-[-0.01em] text-[#FAFAFA] ${
                        isSingle
                          ? "text-2xl leading-tight sm:text-[28px]"
                          : compactOverlay
                            ? "text-[12px] leading-tight sm:text-[14px]"
                            : "text-[12px] leading-tight sm:text-[16px]"
                      }`}
                    >
                      {project.title}
                    </span>
                  </div>
                }
              >
                <ProjectFrameVisual project={project} bare />
              </TiltedCard>
            </button>
          );
        })}
      </div>
    </div>
  );
}
