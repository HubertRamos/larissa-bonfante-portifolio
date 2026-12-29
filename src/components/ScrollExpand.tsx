import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useRef,
  type ReactNode,
  type RefObject,
} from "react";

export interface ScrollExpandHandle {
  getFrameElement: () => HTMLDivElement | null;
  getMediaElement: () => HTMLImageElement | null;
  getTitleElement: () => HTMLDivElement | null;
  getHintElement: () => HTMLDivElement | null;
  getContentElement: () => HTMLDivElement | null;
  getMediaZoom: () => number;
}

interface ScrollExpandProps {
  src: string;
  alt: string;
  title: string;
  scrollContainerRef: RefObject<HTMLDivElement | null>;
  grayscale?: boolean;
  startRadius?: number;
  endRadius?: number;
  mediaZoom?: number;
  scrollDistance?: number;
  holdDistance?: number;
  smoothing?: number;
  scrollHint?: string;
  overlayScrim?: number;
  defaultAspectRatio?: number;
  onMediaClick?: () => void;
  children?: ReactNode;
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function lerp(start: number, end: number, t: number) {
  return start + (end - start) * t;
}

function easeOutCubic(t: number) {
  return 1 - Math.pow(1 - t, 3);
}

export const ScrollExpand = forwardRef<ScrollExpandHandle, ScrollExpandProps>(
  function ScrollExpand(
    {
      src,
      alt,
      title,
      scrollContainerRef,
      grayscale = false,
      startRadius = 24,
      endRadius = 0,
      mediaZoom = 1.24,
      scrollDistance = 0.8,
      holdDistance = 0.16,
      smoothing = 0.1,
      scrollHint = "Role para expandir",
      overlayScrim = 0.42,
      defaultAspectRatio = 1.5,
      onMediaClick,
      children,
    },
    ref
  ) {
    const trackRef = useRef<HTMLDivElement>(null);
    const stageRef = useRef<HTMLDivElement>(null);
    const frameRef = useRef<HTMLDivElement>(null);
    const mediaRef = useRef<HTMLImageElement>(null);
    const scrimRef = useRef<HTMLDivElement>(null);
    const titleRef = useRef<HTMLDivElement>(null);
    const hintRef = useRef<HTMLDivElement>(null);
    const contentRef = useRef<HTMLDivElement>(null);

    useImperativeHandle(
      ref,
      () => ({
        getFrameElement: () => frameRef.current,
        getMediaElement: () => mediaRef.current,
        getTitleElement: () => titleRef.current,
        getHintElement: () => hintRef.current,
        getContentElement: () => contentRef.current,
        getMediaZoom: () => mediaZoom,
      }),
      [mediaZoom]
    );

  const aspectRef = useRef(defaultAspectRatio);

  useEffect(() => {
    const scrollEl = scrollContainerRef.current;
    const trackEl = trackRef.current;
    const stageEl = stageRef.current;
    const frameEl = frameRef.current;
    const mediaEl = mediaRef.current;
    const scrimEl = scrimRef.current;
    const titleEl = titleRef.current;
    const hintEl = hintRef.current;
    const contentEl = contentRef.current;

    if (!scrollEl || !trackEl || !stageEl || !frameEl || !mediaEl) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    let stageW = scrollEl.clientWidth;
    let stageH = scrollEl.clientHeight;
    let targetProgress = 0;
    let currentProgress = 0;
    let targetHoldDrift = 0;
    let currentHoldDrift = 0;
    let rafId: number | null = null;
    let lastTimestamp = performance.now();

    const computeLayout = () => {
      const mediaAspect = clamp(aspectRef.current || defaultAspectRatio, 0.55, 2.2);
      const isMobile = stageW < 640;
      const isTablet = stageW >= 640 && stageW < 1024;

      // Full-bleed horizontally: touch both left and right edges of the modal
      const endW = stageW;
      const naturalEndH = endW / mediaAspect;

      // Scale Y proportionally when X fills the width; on tall mobile/tablet
      // viewports keep a generous presence without excessive horizontal cropping
      const endH = isMobile
        ? Math.max(naturalEndH, Math.min(stageH * 0.72, endW * 1.15))
        : isTablet
          ? Math.max(naturalEndH, Math.min(stageH * 0.78, endW * 0.85))
          : Math.max(naturalEndH, stageH * 0.72);

      // Compact rounded resting card centered cleanly inside the visible viewport
      const startScale = isMobile ? 0.66 : isTablet ? 0.52 : 0.46;
      const startW = endW * startScale;
      const naturalStartH = startW / mediaAspect;
      const startH = isMobile
        ? Math.min(stageH * 0.54, Math.max(naturalStartH, startW * 1.05))
        : Math.min(stageH * 0.66, naturalStartH);

      return { endW, endH, startW, startH };
    };

    const updateTrackMetrics = () => {
      stageW = Math.max(240, scrollEl.clientWidth);
      stageH = Math.max(300, scrollEl.clientHeight);
      const { endH } = computeLayout();
      const expandSpan = Math.max(240, stageH * scrollDistance);
      const holdSpan = stageH * holdDistance;
      trackEl.style.height = `${expandSpan + Math.max(stageH, endH) + holdSpan}px`;
    };

    const readTargetProgress = () => {
      const expandSpan = Math.max(240, stageH * scrollDistance);
      targetProgress = clamp(scrollEl.scrollTop / expandSpan, 0, 1);
      const overflowSpan = Math.max(180, stageH * Math.max(0.28, holdDistance + 0.35));
      targetHoldDrift = clamp((scrollEl.scrollTop - expandSpan) / overflowSpan, 0, 1);
    };

    const applyFrame = (rawProgress: number, rawHoldDrift = 0) => {
      const p = clamp(rawProgress, 0, 1);
      const hold = clamp(rawHoldDrift, 0, 1);
      const eased = easeOutCubic(p);
      const { endW, endH, startW, startH } = computeLayout();

      const width = lerp(startW, endW, eased);
      const height = lerp(startH, endH, eased);
      const radius = lerp(startRadius, endRadius, eased);
      const zoom = lerp(mediaZoom, 1, eased) + hold * 0.035;
      const driftY = hold * -22;

      // Grow sticky stage height smoothly when proportional expanded Y exceeds viewport height
      stageEl.style.height = `${Math.max(stageH, height)}px`;

      frameEl.style.width = `${width}px`;
      frameEl.style.height = `${height}px`;
      frameEl.style.borderRadius = `${radius}px`;

      mediaEl.style.transform = `translate3d(0, ${driftY.toFixed(2)}px, 0) scale(${zoom.toFixed(4)})`;

      if (scrimEl) {
        // Keep headline legible at rest and soften scrim smoothly on expansion
        const restingScrim = lerp(overlayScrim, overlayScrim * 0.28, eased);
        scrimEl.style.opacity = `${restingScrim}`;
      }

      if (titleEl) {
        const titleFade = clamp(p / 0.58, 0, 1);
        const titleEased = easeOutCubic(titleFade);
        const liftY = lerp(0, -Math.max(44, height * 0.16), titleEased);
        const titleScale = lerp(1, 1.06, titleEased);
        titleEl.style.opacity = `${1 - titleEased}`;
        titleEl.style.transform = `translate3d(0, ${liftY}px, 0) scale(${titleScale})`;
      }

      if (hintEl) {
        const hintFade = clamp(p / 0.18, 0, 1);
        hintEl.style.opacity = `${1 - hintFade}`;
        hintEl.style.transform = `translate3d(0, ${lerp(0, 10, hintFade)}px, 0)`;
      }

      if (contentEl) {
        const reveal = clamp((p - 0.66) / 0.34, 0, 1);
        const revealEased = easeOutCubic(reveal);
        contentEl.style.opacity = `${revealEased}`;
        contentEl.style.transform = `translate3d(0, ${lerp(24, 0, revealEased)}px, 0)`;

        // Synchronize delicate sequential reveal guaranteeing every item settles at opacity 1 by p = 1
        const items = contentEl.querySelectorAll<HTMLElement>("[data-modal-stagger]");
        const total = items.length;
        items.forEach((item, idx) => {
          const itemStart =
            total <= 1 ? 0.66 : 0.64 + (idx / (total - 1)) * 0.2;
          const span = Math.max(0.14, 1 - itemStart);
          const itemProgress = clamp((p - itemStart) / span, 0, 1);
          const itemEased = easeOutCubic(itemProgress);
          item.style.opacity = `${itemEased}`;
          item.style.transform = `translate3d(0, ${lerp(18, 0, itemEased)}px, 0)`;
        });
      }
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTimestamp) / 1000));
      lastTimestamp = now;

      if (prefersReducedMotion || smoothing <= 0) {
        currentProgress = targetProgress;
        currentHoldDrift = targetHoldDrift;
      } else {
        const factor = 1 - Math.exp(-dt / smoothing);
        currentProgress = lerp(currentProgress, targetProgress, factor);
        currentHoldDrift = lerp(currentHoldDrift, targetHoldDrift, factor);
      }

      applyFrame(currentProgress, currentHoldDrift);

      if (
        Math.abs(targetProgress - currentProgress) > 0.0008 ||
        Math.abs(targetHoldDrift - currentHoldDrift) > 0.0008
      ) {
        rafId = requestAnimationFrame(tick);
      } else {
        currentProgress = targetProgress;
        currentHoldDrift = targetHoldDrift;
        applyFrame(currentProgress, currentHoldDrift);
        rafId = null;
      }
    };

    const scheduleTick = () => {
      if (rafId === null) {
        lastTimestamp = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    const onScroll = () => {
      readTargetProgress();
      if (prefersReducedMotion || smoothing <= 0) {
        currentProgress = targetProgress;
        currentHoldDrift = targetHoldDrift;
        applyFrame(currentProgress, currentHoldDrift);
      } else {
        scheduleTick();
      }
    };

    const onMediaLoad = () => {
      if (mediaEl.naturalWidth > 0 && mediaEl.naturalHeight > 0) {
        aspectRef.current = mediaEl.naturalWidth / mediaEl.naturalHeight;
        updateTrackMetrics();
        applyFrame(currentProgress, currentHoldDrift);
      }
    };

    if (mediaEl.complete && mediaEl.naturalWidth > 0 && mediaEl.naturalHeight > 0) {
      aspectRef.current = mediaEl.naturalWidth / mediaEl.naturalHeight;
    }

    // Reset cleanly on mount (e.g. opening modal or switching projects)
    scrollEl.scrollTop = 0;
    updateTrackMetrics();
    readTargetProgress();
    currentProgress = targetProgress;
    currentHoldDrift = targetHoldDrift;
    applyFrame(currentProgress, currentHoldDrift);

    const resizeObserver = new ResizeObserver(() => {
      updateTrackMetrics();
      readTargetProgress();
      applyFrame(currentProgress, currentHoldDrift);
    });
    resizeObserver.observe(scrollEl);

    scrollEl.addEventListener("scroll", onScroll, { passive: true });
    mediaEl.addEventListener("load", onMediaLoad);

    return () => {
      if (rafId !== null) cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      scrollEl.removeEventListener("scroll", onScroll);
      mediaEl.removeEventListener("load", onMediaLoad);
    };
  }, [
    src,
    scrollContainerRef,
    startRadius,
    endRadius,
    mediaZoom,
    scrollDistance,
    holdDistance,
    smoothing,
    overlayScrim,
    defaultAspectRatio,
  ]);

  return (
    <div className="w-full">
      {/* Scroll-driven pinned stage */}
      <div ref={trackRef} className="relative w-full">
        <div
          ref={stageRef}
          className="sticky top-0 flex w-full flex-col items-center justify-center overflow-hidden"
        >
          <div
            ref={frameRef}
            onClick={onMediaClick}
            role={onMediaClick ? "button" : undefined}
            tabIndex={onMediaClick ? 0 : undefined}
            onKeyDown={
              onMediaClick
                ? (event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      onMediaClick();
                    }
                  }
                : undefined
            }
            aria-label={onMediaClick ? `Ampliar ${alt}` : undefined}
            className={`relative overflow-hidden bg-[#0A0A0A] shadow-[0_32px_90px_rgba(0,0,0,0.65)] ring-1 ring-white/10 will-change-[width,height,border-radius] ${
              onMediaClick ? "cursor-zoom-in" : ""
            }`}
          >
            <img
              ref={mediaRef}
              src={src}
              alt={alt}
              referrerPolicy="no-referrer"
              className={`h-full w-full object-cover will-change-transform ${
                grayscale ? "grayscale contrast-[1.06]" : ""
              }`}
            />

            <div
              ref={scrimRef}
              data-scroll-expand-scrim
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-black/40 will-change-[opacity]"
            />

            {/* Centered headline that lifts away as media expands */}
            <div
              ref={titleRef}
              className="pointer-events-none absolute inset-0 flex items-center justify-center px-6 text-center will-change-[transform,opacity]"
            >
              <span className="font-display text-[clamp(2.25rem,7vw,5.25rem)] leading-[0.98] font-normal tracking-[-0.02em] text-[#FAFAFA] drop-shadow-[0_4px_24px_rgba(0,0,0,0.55)]">
                {title}
              </span>
            </div>
          </div>

          {scrollHint && (
            <div
              ref={hintRef}
              className="pointer-events-none absolute inset-x-0 bottom-6 text-center text-[11px] font-medium tracking-[0.22em] text-[#A3A3A3] uppercase will-change-[transform,opacity]"
            >
              {scrollHint}
            </div>
          )}
        </div>
      </div>

      {/* Description & actions revealed after expansion finishes */}
      <div ref={contentRef} className="will-change-[transform,opacity]">
        {children}
      </div>
    </div>
  );
});
