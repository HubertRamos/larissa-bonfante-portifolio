import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import gsap from "gsap";
import { portfolioData } from "../data/portfolioData";
import { getAdjacentProjectIndex } from "../utils/portfolio";
import { ProjectFrameVisual } from "./ProjectFrameVisual";
import { PhotoStackScatter } from "./PhotoStackScatter";
import { AnimatedContent } from "./AnimatedContent";
import { ScrollExpand, type ScrollExpandHandle } from "./ScrollExpand";
import {
  resolveProjectEditorialData,
  type NormalizedMediaItem,
} from "./project-modal/mediaHelpers";
import { ProjectEditorialContent } from "./project-modal/ProjectEditorialContent";
import {
  ProjectImageZoom,
  type ZoomGalleryState,
} from "./project-modal/ProjectImageZoom";

type ModalPhase = "closed" | "opening" | "open" | "closing";

interface CardGeometry {
  left: number;
  top: number;
  width: number;
  height: number;
  rotation: number;
}

function measureCardGeometry(el: HTMLElement | null | undefined): CardGeometry | null {
  if (!el) return null;
  const rect = el.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return null;

  const rotation = Number(gsap.getProperty(el, "rotation")) || 0;
  const width = el.offsetWidth > 0 ? el.offsetWidth : rect.width;
  const height = el.offsetHeight > 0 ? el.offsetHeight : rect.height;
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;

  return {
    left: cx - width / 2,
    top: cy - height / 2,
    width,
    height,
    rotation,
  };
}

function isRectInViewport(rect: DOMRect | CardGeometry): boolean {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const right = rect.left + rect.width;
  const bottom = rect.top + rect.height;
  return bottom > 0 && rect.top < vh && right > 0 && rect.left < vw;
}

export function ProjectsSection() {
  const { projects } = portfolioData;
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);
  const [zoomState, setZoomState] = useState<ZoomGalleryState | null>(null);

  const cardMapRef = useRef<Map<number, HTMLButtonElement>>(new Map());
  const backdropRef = useRef<HTMLDivElement>(null);
  const shellRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLDivElement>(null);
  const modalScrollRef = useRef<HTMLDivElement>(null);
  const scrollExpandRef = useRef<ScrollExpandHandle>(null);
  const fallbackFrameRef = useRef<HTMLDivElement>(null);
  const fallbackContentRef = useRef<HTMLDivElement>(null);
  const ghostRef = useRef<HTMLDivElement>(null);
  const ghostImgRef = useRef<HTMLImageElement>(null);
  const ghostScrimRef = useRef<HTMLDivElement>(null);

  const phaseRef = useRef<ModalPhase>("closed");
  const transitionTlRef = useRef<gsap.core.Timeline | null>(null);
  const openRafRef = useRef<number | null>(null);
  const sourceGeomRef = useRef<CardGeometry | null>(null);
  const hiddenSourceElRef = useRef<HTMLButtonElement | null>(null);
  const bodyOverflowRef = useRef<string>("");
  const lastActiveIndexRef = useRef<number | null>(null);

  const projectItems = projects.items;

  const activeProject =
    lightboxIndex !== null && projectItems[lightboxIndex]
      ? projectItems[lightboxIndex]
      : null;

  const activeEditorial = useMemo(
    () => (activeProject ? resolveProjectEditorialData(activeProject) : null),
    [activeProject]
  );

  const handleZoomImage = useCallback(
    (items: NormalizedMediaItem[], index: number, sectionLabel: string) => {
      if (items.length === 0) return;
      setZoomState({ items, index, sectionLabel });
    },
    []
  );

  const registerCard = useCallback(
    (index: number, el: HTMLButtonElement | null) => {
      if (el) {
        cardMapRef.current.set(index, el);
      } else {
        cardMapRef.current.delete(index);
      }
    },
    []
  );

  const restoreHiddenSource = useCallback(() => {
    const el = hiddenSourceElRef.current;
    if (el) {
      gsap.set(el, { opacity: 1 });
      hiddenSourceElRef.current = null;
    }
  }, []);

  const hideSourceCard = useCallback(
    (el: HTMLButtonElement | null | undefined) => {
      if (hiddenSourceElRef.current && hiddenSourceElRef.current !== el) {
        gsap.set(hiddenSourceElRef.current, { opacity: 1 });
      }
      if (el) {
        gsap.set(el, { opacity: 0 });
        hiddenSourceElRef.current = el;
      } else {
        hiddenSourceElRef.current = null;
      }
    },
    []
  );

  const hideGhost = useCallback(() => {
    if (ghostRef.current) {
      gsap.set(ghostRef.current, { display: "none", opacity: 0 });
    }
  }, []);

  const finishClose = useCallback(
    (focusIndex: number | null) => {
      if (openRafRef.current !== null) {
        cancelAnimationFrame(openRafRef.current);
        openRafRef.current = null;
      }
      transitionTlRef.current?.kill();
      transitionTlRef.current = null;

      hideGhost();
      restoreHiddenSource();
      document.body.style.overflow = bodyOverflowRef.current;
      phaseRef.current = "closed";
      lastActiveIndexRef.current = null;
      setLightboxIndex(null);

      if (focusIndex !== null) {
        const card = cardMapRef.current.get(focusIndex);
        requestAnimationFrame(() => {
          card?.focus({ preventScroll: true });
        });
      }
    },
    [hideGhost, restoreHiddenSource]
  );

  const openProject = useCallback(
    (index: number, cardEl?: HTMLButtonElement | null) => {
      if (phaseRef.current === "closing") {
        transitionTlRef.current?.kill();
        transitionTlRef.current = null;
        hideGhost();
        restoreHiddenSource();
        phaseRef.current = "closed";
      }

      const sourceEl = cardEl ?? cardMapRef.current.get(index) ?? null;
      sourceGeomRef.current = measureCardGeometry(sourceEl);
      lastActiveIndexRef.current = index;
      setLightboxIndex(index);
    },
    [hideGhost, restoreHiddenSource]
  );

  const requestClose = useCallback(() => {
    if (lightboxIndex === null || phaseRef.current === "closing") return;
    setZoomState(null);

    const closingIndex = lightboxIndex;
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion) {
      finishClose(closingIndex);
      return;
    }

    const wasOpening = phaseRef.current === "opening";
    if (openRafRef.current !== null) {
      cancelAnimationFrame(openRafRef.current);
      openRafRef.current = null;
    }
    transitionTlRef.current?.kill();
    transitionTlRef.current = null;

    phaseRef.current = "closing";

    const backdropEl = backdropRef.current;
    const shellEl = shellRef.current;
    const headerEl = headerRef.current;
    const ghostEl = ghostRef.current;
    const ghostImgEl = ghostImgRef.current;
    const se = scrollExpandRef.current;
    const liveFrameEl = se?.getFrameElement() ?? fallbackFrameRef.current;
    const liveMediaEl = se?.getMediaElement() ?? null;
    const titleEl = se?.getTitleElement() ?? null;
    const hintEl = se?.getHintElement() ?? null;
    const contentEl = se?.getContentElement() ?? fallbackContentRef.current;

    const sourceCard = cardMapRef.current.get(closingIndex) ?? null;
    const destGeom = measureCardGeometry(sourceCard);

    // Pick live visible image rect (preferring active ghost if interrupted mid-opening)
    const ghostIsVisible =
      wasOpening &&
      ghostEl &&
      getComputedStyle(ghostEl).display !== "none" &&
      parseFloat(getComputedStyle(ghostEl).opacity) > 0.05;

    let startGeom: {
      left: number;
      top: number;
      width: number;
      height: number;
      radius: number;
      rotation: number;
      mediaScale: number;
    } | null = null;

    if (ghostIsVisible && ghostEl) {
      const gRect = ghostEl.getBoundingClientRect();
      startGeom = {
        left: gRect.left,
        top: gRect.top,
        width: ghostEl.offsetWidth || gRect.width,
        height: ghostEl.offsetHeight || gRect.height,
        radius: parseFloat(getComputedStyle(ghostEl).borderRadius) || 0,
        rotation: Number(gsap.getProperty(ghostEl, "rotation")) || 0,
        mediaScale: ghostImgEl
          ? Number(gsap.getProperty(ghostImgEl, "scale")) || 1
          : 1,
      };
    } else if (liveFrameEl) {
      const fRect = liveFrameEl.getBoundingClientRect();
      if (isRectInViewport(fRect)) {
        startGeom = {
          left: fRect.left,
          top: fRect.top,
          width: fRect.width,
          height: fRect.height,
          radius: parseFloat(getComputedStyle(liveFrameEl).borderRadius) || 0,
          rotation: 0,
          mediaScale: liveMediaEl
            ? Number(gsap.getProperty(liveMediaEl, "scale")) || 1
            : 1,
        };
      }
    }

    const canFlipBack = Boolean(
      activeEditorial?.coverSrc &&
        ghostEl &&
        ghostImgEl &&
        startGeom &&
        destGeom &&
        isRectInViewport(destGeom)
    );

    const tl = gsap.timeline({
      onComplete: () => finishClose(closingIndex),
    });

    const fadeTargets = [headerEl, titleEl, hintEl, contentEl].filter(
      (el): el is HTMLDivElement => Boolean(el)
    );
    if (fadeTargets.length > 0) {
      tl.to(
        fadeTargets,
        {
          opacity: 0,
          y: 8,
          duration: 0.2,
          ease: "power2.in",
          overwrite: "auto",
        },
        0
      );
    }

    if (canFlipBack && ghostEl && ghostImgEl && startGeom && destGeom) {
      hideSourceCard(sourceCard);

      gsap.set(ghostEl, {
        display: "block",
        opacity: 1,
        left: startGeom.left,
        top: startGeom.top,
        width: startGeom.width,
        height: startGeom.height,
        borderRadius: startGeom.radius,
        rotation: startGeom.rotation,
        transformOrigin: "center center",
      });
      gsap.set(ghostImgEl, { scale: startGeom.mediaScale });
      if (ghostScrimRef.current) {
        const liveScrim = liveFrameEl?.querySelector<HTMLElement>(
          "[data-scroll-expand-scrim]"
        );
        const startScrim = liveScrim
          ? parseFloat(getComputedStyle(liveScrim).opacity) || 0
          : 0.42;
        gsap.set(ghostScrimRef.current, { opacity: startScrim });
        tl.to(
          ghostScrimRef.current,
          {
            opacity: 0,
            duration: 0.45,
            ease: "power3.inOut",
          },
          0
        );
      }

      if (liveFrameEl) {
        gsap.set(liveFrameEl, { opacity: 0 });
      }

      if (shellEl) {
        tl.to(
          shellEl,
          {
            opacity: 0,
            scale: 0.965,
            y: 16,
            duration: 0.36,
            ease: "power3.inOut",
          },
          0
        );
      }

      if (backdropEl) {
        tl.to(
          backdropEl,
          {
            opacity: 0,
            duration: 0.46,
            ease: "power3.inOut",
          },
          0.04
        );
      }

      tl.to(
        ghostEl,
        {
          left: destGeom.left,
          top: destGeom.top,
          width: destGeom.width,
          height: destGeom.height,
          borderRadius: 0,
          rotation: destGeom.rotation,
          duration: 0.56,
          ease: "power3.inOut",
        },
        0
      );

      tl.to(
        ghostImgEl,
        {
          scale: 1,
          duration: 0.56,
          ease: "power3.inOut",
        },
        0
      );
    } else {
      restoreHiddenSource();
      hideGhost();

      if (shellEl) {
        tl.to(
          shellEl,
          {
            opacity: 0,
            scale: 0.96,
            y: 18,
            duration: 0.36,
            ease: "power3.inOut",
          },
          0
        );
      }
      if (backdropEl) {
        tl.to(
          backdropEl,
          {
            opacity: 0,
            duration: 0.38,
            ease: "power2.in",
          },
          0
        );
      }
    }

    transitionTlRef.current = tl;
  }, [activeEditorial, finishClose, hideGhost, hideSourceCard, lightboxIndex, restoreHiddenSource]);

  const switchProject = useCallback(
    (direction: "prev" | "next") => {
      if (lightboxIndex === null || projectItems.length <= 1) return;
      if (phaseRef.current === "closing") return;

      const nextIndex = getAdjacentProjectIndex(
        lightboxIndex,
        projectItems.length,
        direction
      );
      setZoomState(null);
      restoreHiddenSource();
      lastActiveIndexRef.current = nextIndex;
      setLightboxIndex(nextIndex);

      if (modalScrollRef.current) {
        modalScrollRef.current.scrollTop = 0;
        gsap.fromTo(
          modalScrollRef.current,
          { opacity: 0.3, y: 12 },
          {
            opacity: 1,
            y: 0,
            duration: 0.38,
            ease: "power3.out",
            clearProps: "transform",
          }
        );
      }
    },
    [lightboxIndex, projectItems.length, restoreHiddenSource]
  );

  // Unified opening FLIP + synchronized content choreography
  useLayoutEffect(() => {
    if (!activeProject || lightboxIndex === null) return;

    // Switching projects while modal is already open keeps shell mounted cleanly
    if (phaseRef.current === "open") {
      return;
    }

    const backdropEl = backdropRef.current;
    const shellEl = shellRef.current;
    const headerEl = headerRef.current;
    const ghostEl = ghostRef.current;
    const ghostImgEl = ghostImgRef.current;

    if (!backdropEl || !shellEl) return;

    if (phaseRef.current === "closed") {
      bodyOverflowRef.current = document.body.style.overflow;
      document.body.style.overflow = "hidden";
    }

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion) {
      gsap.set(backdropEl, { opacity: 1 });
      gsap.set(shellEl, { opacity: 1, scale: 1, y: 0 });
      if (headerEl) gsap.set(headerEl, { opacity: 1, y: 0 });
      hideGhost();
      restoreHiddenSource();
      phaseRef.current = "open";
      return;
    }

    phaseRef.current = "opening";
    transitionTlRef.current?.kill();
    transitionTlRef.current = null;
    if (openRafRef.current !== null) {
      cancelAnimationFrame(openRafRef.current);
      openRafRef.current = null;
    }

    // Keep shell invisible and unscaled on first frame so ScrollExpand measures true target geometry
    gsap.set(backdropEl, { opacity: 0 });
    gsap.set(shellEl, { opacity: 0, scale: 1, y: 0 });
    if (headerEl) gsap.set(headerEl, { opacity: 0, y: -10 });

    const sourceGeom = sourceGeomRef.current;
    const sourceCard = cardMapRef.current.get(lightboxIndex) ?? null;

    openRafRef.current = requestAnimationFrame(() => {
      openRafRef.current = null;
      if (phaseRef.current !== "opening") return;

      const se = scrollExpandRef.current;
      const targetFrame = se?.getFrameElement() ?? fallbackFrameRef.current;
      const titleEl = se?.getTitleElement() ?? null;
      const hintEl = se?.getHintElement() ?? null;
      const targetZoom = se?.getMediaZoom() ?? 1.24;
      const fallbackContent = fallbackContentRef.current;

      const targetRect = targetFrame?.getBoundingClientRect() ?? null;
      const targetRadius = targetFrame
        ? parseFloat(getComputedStyle(targetFrame).borderRadius) || 0
        : 0;

      const canFlip = Boolean(
        activeEditorial?.coverSrc &&
          sourceGeom &&
          targetRect &&
          targetRect.width > 0 &&
          targetRect.height > 0 &&
          ghostEl &&
          ghostImgEl
      );

      // Now apply subtle starting transform on the modal shell
      gsap.set(shellEl, { opacity: 0, scale: 0.965, y: 20 });

      const tl = gsap.timeline({
        onComplete: () => {
          if (targetFrame) {
            gsap.set(targetFrame, { opacity: 1 });
          }
          if (titleEl) {
            gsap.set(titleEl, { clearProps: "transform,opacity" });
          }
          if (hintEl) {
            gsap.set(hintEl, { clearProps: "transform,opacity" });
          }
          if (headerEl) {
            gsap.set(headerEl, { clearProps: "transform,opacity" });
          }
          gsap.set(shellEl, { clearProps: "transform" });
          hideGhost();
          restoreHiddenSource();
          phaseRef.current = "open";
        },
      });

      // 1. Backdrop fades in gently
      tl.to(
        backdropEl,
        {
          opacity: 1,
          duration: 0.48,
          ease: "power2.out",
        },
        0
      );

      // 2. Modal shell unfolds smoothly
      tl.to(
        shellEl,
        {
          opacity: 1,
          scale: 1,
          y: 0,
          duration: 0.62,
          ease: "expo.out",
        },
        0.04
      );

      // 3. Header enters subtly
      if (headerEl) {
        tl.to(
          headerEl,
          {
            opacity: 1,
            y: 0,
            duration: 0.44,
            ease: "power3.out",
          },
          0.18
        );
      }

      // 4. Image FLIP expansion connecting card directly to modal stage
      if (canFlip && ghostEl && ghostImgEl && sourceGeom && targetRect) {
        hideSourceCard(sourceCard);
        if (targetFrame) gsap.set(targetFrame, { opacity: 0 });
        if (titleEl) gsap.set(titleEl, { opacity: 0, y: 18 });
        if (hintEl) gsap.set(hintEl, { opacity: 0, y: 10 });

        gsap.set(ghostEl, {
          display: "block",
          opacity: 1,
          left: sourceGeom.left,
          top: sourceGeom.top,
          width: sourceGeom.width,
          height: sourceGeom.height,
          borderRadius: 0,
          rotation: sourceGeom.rotation,
          transformOrigin: "center center",
        });
        gsap.set(ghostImgEl, { scale: 1 });
        if (ghostScrimRef.current) {
          gsap.set(ghostScrimRef.current, { opacity: 0 });
          tl.to(
            ghostScrimRef.current,
            {
              opacity: 0.42,
              duration: 0.56,
              ease: "power2.out",
            },
            0.16
          );
        }

        tl.to(
          ghostEl,
          {
            left: targetRect.left,
            top: targetRect.top,
            width: targetRect.width,
            height: targetRect.height,
            borderRadius: targetRadius,
            rotation: 0,
            duration: 0.72,
            ease: "power3.inOut",
          },
          0
        );

        tl.to(
          ghostImgEl,
          {
            scale: targetZoom,
            duration: 0.72,
            ease: "power3.inOut",
          },
          0
        );

        if (titleEl) {
          tl.to(
            titleEl,
            {
              opacity: 1,
              y: 0,
              duration: 0.48,
              ease: "expo.out",
            },
            0.44
          );
        }

        if (hintEl) {
          tl.to(
            hintEl,
            {
              opacity: 1,
              y: 0,
              duration: 0.4,
              ease: "power2.out",
            },
            0.56
          );
        }
      } else {
        // Fallback smooth entrance when project has no image or source rect unavailable
        if (targetFrame) {
          gsap.fromTo(
            targetFrame,
            { opacity: 0, scale: 0.96 },
            { opacity: 1, scale: 1, duration: 0.56, ease: "expo.out" }
          );
        }
        if (fallbackContent) {
          const items =
            fallbackContent.querySelectorAll<HTMLElement>("[data-modal-stagger]");
          tl.fromTo(
            items,
            { opacity: 0, y: 18 },
            {
              opacity: 1,
              y: 0,
              duration: 0.48,
              stagger: 0.08,
              ease: "expo.out",
              clearProps: "transform,opacity",
            },
            0.22
          );
        }
      }

      transitionTlRef.current = tl;
    });

    return () => {
      if (openRafRef.current !== null) {
        cancelAnimationFrame(openRafRef.current);
        openRafRef.current = null;
      }
    };
  }, [activeProject, activeEditorial, lightboxIndex, hideGhost, hideSourceCard, restoreHiddenSource]);

  // If user scrolls inside modal before opening intro finishes, snap handoff cleanly
  useEffect(() => {
    const scrollEl = modalScrollRef.current;
    if (!scrollEl || !activeProject) return;

    const onEarlyScroll = () => {
      if (phaseRef.current === "opening" && scrollEl.scrollTop > 2) {
        transitionTlRef.current?.progress(1);
      }
    };

    scrollEl.addEventListener("scroll", onEarlyScroll, { passive: true });
    return () => scrollEl.removeEventListener("scroll", onEarlyScroll);
  }, [activeProject]);

  // Keyboard navigation (Escape, ArrowLeft, ArrowRight) — yields cleanly when image zoom is open
  useEffect(() => {
    if (lightboxIndex === null || zoomState !== null) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        requestClose();
      } else if (event.key === "ArrowRight") {
        switchProject("next");
      } else if (event.key === "ArrowLeft") {
        switchProject("prev");
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxIndex, zoomState, requestClose, switchProject]);

  // Safety cleanup on unmount
  useEffect(() => {
    return () => {
      if (openRafRef.current !== null) cancelAnimationFrame(openRafRef.current);
      transitionTlRef.current?.kill();
      restoreHiddenSource();
      document.body.style.overflow = bodyOverflowRef.current;
    };
  }, [restoreHiddenSource]);

  const editorialContent =
    activeProject && activeEditorial ? (
      <ProjectEditorialContent
        project={activeProject}
        editorial={activeEditorial}
        totalProjects={projectItems.length}
        scrollContainerRef={modalScrollRef}
        onSwitchProject={switchProject}
        onZoomImage={handleZoomImage}
      />
    ) : null;

  return (
    <section id="projetos" className="px-6 py-24 md:px-12 md:py-36">
      <div className="mx-auto w-full max-w-[1360px]">
        {/* Section header */}
        <AnimatedContent distance={42} duration={0.8} threshold={0.18}>
          <h2 className="font-display text-[clamp(2.5rem,5vw,4rem)] leading-[1] font-normal tracking-[-0.02em] text-[#FAFAFA]">
            {projects.heading}
          </h2>
          <p className="mt-4 max-w-xl text-sm leading-[1.65] text-[#A3A3A3] md:text-base">
            {projects.subtitle}
          </p>
        </AnimatedContent>

        {/* Physical photographic stack -> simultaneous scatter gallery */}
        {projectItems.length === 0 ? (
          <div className="py-20 text-center text-sm text-[#737373]">
            Nenhum projeto cadastrado ainda.
          </div>
        ) : (
          <PhotoStackScatter
            projects={projectItems}
            onSelectProject={openProject}
            onRegisterCard={registerCard}
          />
        )}
      </div>

      {/* Cinematic FLIP-animated lightbox modal rendered in body portal above all stacking contexts */}
      {activeProject &&
        activeEditorial &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center"
            role="presentation"
          >
            {/* Backdrop */}
            <div
              ref={backdropRef}
              onClick={requestClose}
              aria-hidden="true"
              className="absolute inset-0 bg-[#050505]/92 backdrop-blur-md"
            />

            {/* Modal shell */}
            <div
              ref={shellRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="lightbox-project-title"
              className="relative z-10 mx-[20px] flex h-[90vh] w-[calc(100%-40px)] flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#050505] text-[#FAFAFA] shadow-[0_40px_120px_rgba(0,0,0,0.85)] will-change-[transform,opacity]"
            >
              <div
                ref={headerRef}
                className="z-20 flex shrink-0 items-center justify-between gap-4 border-b border-white/12 bg-[#050505]/95 px-5 py-3.5 backdrop-blur-md will-change-[transform,opacity] md:px-8 md:py-4"
              >
                <div className="flex items-center gap-2 text-xs text-[#A3A3A3]">
                  <span className="tabular-nums">{activeProject.index}</span>
                  <span aria-hidden="true">·</span>
                  <span>{activeProject.category}</span>
                  {activeProject.year && activeProject.year !== "—" && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{activeProject.year}</span>
                    </>
                  )}
                </div>

                <button
                  type="button"
                  onClick={requestClose}
                  aria-label="Fechar visualização"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/18 text-[#FAFAFA] transition-colors duration-200 hover:bg-[#FAFAFA] hover:text-[#050505]"
                >
                  <X className="h-4 w-4" strokeWidth={1.5} />
                </button>
              </div>

              <div
                ref={modalScrollRef}
                className="relative flex-1 overflow-y-auto overflow-x-hidden overscroll-contain"
              >
                {activeEditorial.coverSrc ? (
                  <ScrollExpand
                    ref={scrollExpandRef}
                    key={activeProject.id}
                    src={activeEditorial.coverSrc}
                    alt={activeEditorial.coverAlt}
                    title={activeEditorial.collectionName}
                    scrollContainerRef={modalScrollRef}
                    grayscale={activeProject.grayscale ?? true}
                    startRadius={24}
                    endRadius={0}
                    mediaZoom={1.24}
                    scrollDistance={0.8}
                    holdDistance={0.16}
                    smoothing={0.1}
                    scrollHint="Role para expandir"
                    onMediaClick={() => {
                      const zoomItems: NormalizedMediaItem[] = [
                        {
                          id: `${activeProject.id}-cover`,
                          src: activeEditorial.coverSrc,
                          alt: activeEditorial.coverAlt,
                        },
                        ...activeEditorial.additionalFinalImages,
                      ];
                      handleZoomImage(zoomItems, 0, "Resultado final");
                    }}
                  >
                    {editorialContent}
                  </ScrollExpand>
                ) : (
                  <div className="flex flex-col">
                    <div className="mx-auto w-full max-w-4xl px-6 pt-8 md:px-12">
                      <div
                        ref={fallbackFrameRef}
                        className="relative aspect-[16/10] w-full overflow-hidden rounded-xl bg-[#0A0A0A]"
                      >
                        <ProjectFrameVisual project={activeProject} isLightbox />
                      </div>
                    </div>
                    <div ref={fallbackContentRef}>{editorialContent}</div>
                  </div>
                )}
              </div>
            </div>

            {/* Dedicated FLIP flying image layer connecting card <-> modal */}
            {activeEditorial.coverSrc && (
              <div
                ref={ghostRef}
                aria-hidden="true"
                style={{ display: "none" }}
                className="pointer-events-none fixed z-[120] overflow-hidden bg-[#0A0A0A] shadow-[0_32px_90px_rgba(0,0,0,0.7)] ring-1 ring-white/10 will-change-[left,top,width,height,transform,border-radius,opacity]"
              >
                <img
                  ref={ghostImgRef}
                  src={activeEditorial.coverSrc}
                  alt=""
                  referrerPolicy="no-referrer"
                  className={`h-full w-full object-cover will-change-transform ${
                    (activeProject.grayscale ?? true)
                      ? "grayscale contrast-[1.06]"
                      : ""
                  }`}
                />
                <div
                  ref={ghostScrimRef}
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-black/40 will-change-[opacity]"
                />
              </div>
            )}
          </div>,
          document.body
        )}

      {/* Minimalist fullscreen image zoom viewer for any modal gallery photo */}
      <ProjectImageZoom
        state={zoomState}
        grayscale={
          zoomState?.sectionLabel === "Paleta de cores"
            ? false
            : zoomState?.sectionLabel === "Resultado final" &&
                zoomState.index === 0 &&
                activeProject?.grayscale
              ? true
              : (activeProject?.editorialGrayscale ?? false)
        }
        onChangeIndex={(nextIndex) =>
          setZoomState((prev) => (prev ? { ...prev, index: nextIndex } : null))
        }
        onClose={() => setZoomState(null)}
      />
    </section>
  );
}
