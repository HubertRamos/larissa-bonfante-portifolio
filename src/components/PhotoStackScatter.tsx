import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import type { PortfolioProject } from "../data/portfolioData";
import {
  PHOTO_STACK_TIMING,
  computePhotoStackLayout,
  getScatterStartTime,
} from "../utils/portfolio";
import { ProjectFrameVisual } from "./ProjectFrameVisual";
import { TiltedCard } from "./TiltedCard";

type AnimationPhase = "waiting" | "dropping" | "scattering" | "settled";

interface PhotoStackScatterProps {
  projects: PortfolioProject[];
  onSelectProject: (index: number) => void;
}

/**
 * Independent GSAP component implementing:
 * 1) Sequential rapid vertical drops forming a natural center stack (power3.out)
 * 2) Simultaneous outward scatter of every card at the exact same timestamp (zero stagger)
 * 3) Interactive scattered photographic prints opening the project lightbox on click
 */
export function PhotoStackScatter({
  projects,
  onSelectProject,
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
          Math.abs(prev - width) < 1 ? prev : Math.round(width)
        );
      }
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [projects.length]);

  const placeCardsAtFinalPositions = useCallback(() => {
    const currentLayout = layoutRef.current;
    cardRefs.current.forEach((el, i) => {
      const pose = currentLayout.poses[i];
      if (!el || !pose) return;
      gsap.set(el, {
        xPercent: -50,
        yPercent: -50,
        x: pose.scatterX,
        y: pose.scatterY,
        rotation: pose.scatterRotation,
        scale: 1,
        opacity: 1,
      });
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
      placeCardsAtFinalPositions();
      setPhaseSynced("settled");
      return;
    }

    const currentLayout = layoutRef.current;
    placeCardsAboveStage();
    setPhaseSynced("dropping");

    const tl = gsap.timeline({
      defaults: { overwrite: "auto" },
      onComplete: () => {
        setPhaseSynced("settled");
      },
    });

    // Phase 1: Sequential vertical drop into a natural central pile (power3.out)
    cards.forEach((el, i) => {
      const pose = currentLayout.poses[i];
      if (!pose) return;
      const startTime = i * PHOTO_STACK_TIMING.dropInterval;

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
          x: pose.stackX,
          y: pose.stackY,
          rotation: pose.stackRotation,
          scale: 1,
          duration: PHOTO_STACK_TIMING.dropDuration,
          ease: "power3.out",
        },
        startTime
      );
    });

    // Phase 2: Simultaneous scatter — ALL cards begin at the exact same timeline label (no stagger/delay)
    const scatterStartTime = getScatterStartTime(cards.length);
    tl.addLabel("scatter", scatterStartTime);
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
          duration: PHOTO_STACK_TIMING.scatterDuration,
          ease: "power3.out",
        },
        "scatter"
      );
    });

    timelineRef.current = tl;
  }, [
    placeCardsAboveStage,
    placeCardsAtFinalPositions,
    projects.length,
    setPhaseSynced,
  ]);

  // Reset & arm one-shot IntersectionObserver whenever the filtered project set changes
  useEffect(() => {
    hasPlayedRef.current = false;
    timelineRef.current?.kill();
    timelineRef.current = null;

    if (projects.length <= 1) {
      setPhaseSynced("settled");
      return;
    }

    if (reducedMotion) {
      placeCardsAtFinalPositions();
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

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry && entry.isIntersecting) {
          observer.disconnect();
          triggerOnce();
        }
      },
      { threshold: 0.14 }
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

  // Keep already-settled prints cleanly positioned on viewport resize (without replaying animation)
  useEffect(() => {
    if (projects.length <= 1) return;
    if (phaseRef.current === "settled") {
      placeCardsAtFinalPositions();
    } else if (phaseRef.current === "waiting") {
      placeCardsAboveStage();
    }
  }, [
    containerWidth,
    placeCardsAboveStage,
    placeCardsAtFinalPositions,
    projects.length,
  ]);

  // Curated single-project view when category filter isolates 1 project
  if (projects.length === 1) {
    const project = projects[0];
    return (
      <div className="mt-14 flex justify-center">
        <article className="w-full max-w-2xl">
          <button
            type="button"
            onClick={() => onSelectProject(0)}
            aria-label={`Abrir visualização de ${project.title}`}
            className="group block w-full text-left focus-visible:outline focus-visible:outline-1 focus-visible:outline-white focus-visible:outline-offset-4"
          >
            <div className="aspect-[16/10] w-full">
              <TiltedCard
                imageSrc={project.image.trim() || undefined}
                altText={project.imageAlt}
                captionText={project.title}
                rotateAmplitude={10}
                scaleOnHover={1.04}
                showTooltip
                displayOverlayContent
                overlayContent={
                  <div className="absolute right-4 bottom-4 left-4 max-w-md border border-white/24 bg-[#050505]/86 px-4 py-3 shadow-[0_18px_38px_rgba(0,0,0,0.82)] backdrop-blur-sm sm:right-auto sm:bottom-5 sm:left-5">
                    <div className="flex items-center gap-2 text-[10px] tracking-[0.14em] text-[#A3A3A3] uppercase">
                      <span className="tabular-nums">{project.index}</span>
                      <span aria-hidden="true">·</span>
                      <span>{project.category}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{project.year}</span>
                    </div>
                    <h3 className="font-display mt-1 text-2xl font-normal tracking-[-0.01em] text-[#FAFAFA] md:text-[28px]">
                      {project.title}
                    </h3>
                  </div>
                }
              >
                <ProjectFrameVisual project={project} bare />
              </TiltedCard>
            </div>
          </button>
        </article>
      </div>
    );
  }

  const scatterStartTime = getScatterStartTime(projects.length);

  return (
    <div ref={containerRef} className="mt-10 flex flex-col gap-6">
      {/* Matte table stage where TiltedCards drop, stack, and scatter simultaneously */}
      <div
        ref={stageRef}
        data-testid="photo-stack-stage"
        data-phase={phase}
        data-scatter-time={scatterStartTime.toFixed(2)}
        aria-label="Galeria interativa de projetos"
        className={`relative w-full ${
          phase === "settled" ? "overflow-visible" : "overflow-hidden"
        }`}
        style={{ height: `${layout.stageH}px` }}
      >
        {/* Whisper-thin center crosshair mark anchoring the physical drop pile */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/2 left-1/2 h-8 w-8 -translate-x-1/2 -translate-y-1/2 opacity-20"
        >
          <span className="absolute top-1/2 left-0 h-[1px] w-full -translate-y-1/2 bg-white/60" />
          <span className="absolute top-0 left-1/2 h-full w-[1px] -translate-x-1/2 bg-white/60" />
        </div>

        {/* Photographic TiltedCard project prints */}
        {projects.map((project, index) => (
          <button
            key={project.id}
            ref={(el) => {
              cardRefs.current[index] = el;
            }}
            type="button"
            data-testid="photo-stack-card"
            data-card-index={index}
            onClick={() => onSelectProject(index)}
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
              rotateAmplitude={14}
              scaleOnHover={1.08}
              showTooltip
              displayOverlayContent
              overlayContent={
                <div className="absolute right-2 bottom-2 left-2 border border-white/26 bg-[#050505]/88 px-2.5 py-1.5 shadow-[0_16px_34px_rgba(0,0,0,0.88)] backdrop-blur-sm sm:right-auto sm:bottom-3.5 sm:left-3.5 sm:max-w-[84%] sm:px-3.5 sm:py-2">
                  <div className="flex items-center gap-1.5 text-[8px] tracking-[0.12em] text-[#A3A3A3] uppercase sm:text-[9px]">
                    <span className="tabular-nums">{project.index}</span>
                    <span aria-hidden="true">·</span>
                    <span className="truncate">{project.category}</span>
                  </div>
                  <span className="font-display mt-0.5 block truncate text-[12px] leading-tight font-normal tracking-[-0.01em] text-[#FAFAFA] sm:text-[16px]">
                    {project.title}
                  </span>
                </div>
              }
            >
              <ProjectFrameVisual project={project} bare />
            </TiltedCard>
          </button>
        ))}
      </div>
    </div>
  );
}
