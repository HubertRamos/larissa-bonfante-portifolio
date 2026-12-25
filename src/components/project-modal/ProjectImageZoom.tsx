import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import gsap from "gsap";
import type { NormalizedMediaItem } from "./mediaHelpers";

export interface ZoomGalleryState {
  items: NormalizedMediaItem[];
  index: number;
  sectionLabel: string;
}

interface ProjectImageZoomProps {
  state: ZoomGalleryState | null;
  grayscale?: boolean;
  onChangeIndex: (nextIndex: number) => void;
  onClose: () => void;
}

export function ProjectImageZoom({
  state,
  grayscale = false,
  onChangeIndex,
  onClose,
}: ProjectImageZoomProps) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const closingRef = useRef(false);

  const activeItem = state ? state.items[state.index] : null;
  const total = state?.items.length ?? 0;

  const handleClose = () => {
    if (closingRef.current) return;
    const overlay = overlayRef.current;
    const frame = frameRef.current;
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion || !overlay) {
      onClose();
      return;
    }

    closingRef.current = true;
    const tl = gsap.timeline({
      onComplete: () => {
        closingRef.current = false;
        onClose();
      },
    });
    if (frame) {
      tl.to(frame, { opacity: 0, scale: 0.96, duration: 0.22, ease: "power2.in" }, 0);
    }
    tl.to(overlay, { opacity: 0, duration: 0.24, ease: "power2.in" }, 0);
  };

  // Entrance animation
  useEffect(() => {
    if (!state) return;
    closingRef.current = false;
    const overlay = overlayRef.current;
    const frame = frameRef.current;
    if (!overlay) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion) {
      gsap.set(overlay, { opacity: 1 });
      if (frame) gsap.set(frame, { opacity: 1, scale: 1 });
      return;
    }

    gsap.fromTo(
      overlay,
      { opacity: 0 },
      { opacity: 1, duration: 0.28, ease: "power2.out" }
    );
    if (frame) {
      gsap.fromTo(
        frame,
        { opacity: 0, scale: 0.95, y: 10 },
        { opacity: 1, scale: 1, y: 0, duration: 0.36, ease: "expo.out" }
      );
    }
  }, [Boolean(state)]);

  // Gentle fade when switching zoomed image
  useEffect(() => {
    if (!state || !frameRef.current) return;
    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    if (prefersReducedMotion) return;

    gsap.fromTo(
      frameRef.current,
      { opacity: 0.45, scale: 0.985 },
      { opacity: 1, scale: 1, duration: 0.28, ease: "power2.out" }
    );
  }, [state?.index]);

  // Keyboard navigation scoped cleanly above the parent project modal
  useEffect(() => {
    if (!state) return;

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        handleClose();
      } else if (event.key === "ArrowRight" && total > 1) {
        event.preventDefault();
        event.stopPropagation();
        onChangeIndex((state.index + 1) % total);
      } else if (event.key === "ArrowLeft" && total > 1) {
        event.preventDefault();
        event.stopPropagation();
        onChangeIndex((state.index - 1 + total) % total);
      }
    };

    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [state, total, onChangeIndex]);

  if (!state || !activeItem) return null;

  return createPortal(
    <div
      ref={overlayRef}
      role="dialog"
      aria-modal="true"
      aria-label={`Visualização ampliada: ${activeItem.alt}`}
      onClick={(event) => {
        if (event.target === overlayRef.current) {
          handleClose();
        }
      }}
      className="fixed inset-0 z-[200] flex flex-col bg-[#050505]/96 p-5 backdrop-blur-md md:p-8"
    >
      {/* Top bar */}
      <div className="flex shrink-0 items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 text-xs tracking-[0.14em] text-[#A3A3A3] uppercase">
          <span>{state.sectionLabel}</span>
          {total > 1 && (
            <>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums text-[#FAFAFA]">
                {String(state.index + 1).padStart(2, "0")} /{" "}
                {String(total).padStart(2, "0")}
              </span>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={handleClose}
          aria-label="Fechar imagem ampliada"
          className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-white/18 text-[#FAFAFA] transition-colors duration-200 hover:bg-[#FAFAFA] hover:text-[#050505]"
        >
          <X className="h-4 w-4" strokeWidth={1.5} />
        </button>
      </div>

      {/* Centered un-cropped image */}
      <div
        className="relative flex min-h-0 flex-1 items-center justify-center py-4 md:py-6"
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            handleClose();
          }
        }}
      >
        <div
          ref={frameRef}
          className="flex max-h-full max-w-full flex-col items-center justify-center gap-4 will-change-[transform,opacity]"
        >
          <img
            src={activeItem.src}
            alt={activeItem.alt}
            referrerPolicy="no-referrer"
            className={`max-h-[78vh] max-w-[92vw] rounded-lg object-contain shadow-[0_32px_90px_rgba(0,0,0,0.8)] ${
              grayscale ? "grayscale contrast-[1.05]" : ""
            }`}
          />
          {activeItem.caption && (
            <p className="max-w-2xl text-center text-xs leading-[1.6] text-[#A3A3A3] md:text-sm">
              {activeItem.caption}
            </p>
          )}
        </div>

        {total > 1 && (
          <>
            <button
              type="button"
              onClick={() => onChangeIndex((state.index - 1 + total) % total)}
              aria-label="Imagem anterior"
              className="absolute left-0 inline-flex h-11 w-11 items-center justify-center rounded-lg border border-white/18 bg-[#050505]/70 text-[#FAFAFA] backdrop-blur-sm transition-colors duration-200 hover:bg-[#FAFAFA] hover:text-[#050505] md:left-2"
            >
              <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
            </button>
            <button
              type="button"
              onClick={() => onChangeIndex((state.index + 1) % total)}
              aria-label="Próxima imagem"
              className="absolute right-0 inline-flex h-11 w-11 items-center justify-center rounded-lg border border-white/18 bg-[#050505]/70 text-[#FAFAFA] backdrop-blur-sm transition-colors duration-200 hover:bg-[#FAFAFA] hover:text-[#050505] md:right-2"
            >
              <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
            </button>
          </>
        )}
      </div>
    </div>,
    document.body
  );
}
