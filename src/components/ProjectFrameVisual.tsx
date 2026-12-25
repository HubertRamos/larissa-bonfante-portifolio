import { useState } from "react";
import type { PortfolioProject } from "../data/portfolioData";

interface ProjectFrameVisualProps {
  project: PortfolioProject;
  isLightbox?: boolean;
  compact?: boolean;
  minimal?: boolean;
  bare?: boolean;
}

export function ProjectFrameVisual({
  project,
  isLightbox = false,
  compact = false,
  minimal = false,
  bare = false,
}: ProjectFrameVisualProps) {
  const [imageError, setImageError] = useState(false);
  const showImage = Boolean(project.image.trim()) && !imageError;

  if (showImage) {
    const useGrayscale = project.grayscale ?? true;
    return (
      <img
        src={project.image}
        alt={project.imageAlt}
        referrerPolicy="no-referrer"
        onError={() => setImageError(true)}
        className={`h-full w-full object-cover ${
          useGrayscale ? "grayscale contrast-[1.06]" : ""
        } ${
          isLightbox
            ? ""
            : "transition-transform duration-700 ease-out group-hover:scale-[1.025]"
        }`}
      />
    );
  }

  return (
    <div className="relative flex h-full w-full flex-col justify-between overflow-hidden bg-[#0D0D0D]">
      <div className="prepared-frame-grid pointer-events-none absolute inset-0" />

      {bare ? null : minimal ? (
        <span className="pointer-events-none absolute top-1.5 left-2 z-10 text-[9px] tabular-nums leading-none tracking-[0.12em] text-[#8A8A8A] sm:top-2 sm:left-2.5 sm:text-[10px]">
          {project.index}
        </span>
      ) : (
        <div className={`relative z-10 flex items-center justify-between text-[11px] tracking-[0.16em] text-[#737373] uppercase ${compact ? "px-5 pt-4" : "px-6 pt-5"}`}>
          <span className="tabular-nums">{compact ? project.index : `Prancha ${project.index}`}</span>
          <span>{compact ? project.category : "Espaço reservado"}</span>
        </div>
      )}

      {/* Minimalist monochrome architectural composition unique per motif */}
      <div className={`relative z-10 flex flex-1 items-center justify-center ${bare || minimal ? "p-3 sm:p-4" : compact ? "p-5" : "p-8"}`}>
        {project.motif === "monolith" && (
          <svg
            viewBox="0 0 360 200"
            className={`w-full max-w-[340px] text-white/30 ${
              isLightbox
                ? ""
                : "transition-transform duration-700 ease-out group-hover:scale-[1.03]"
            }`}
            fill="none"
            aria-hidden="true"
          >
            <rect x="44" y="24" width="112" height="152" stroke="currentColor" strokeWidth="1" />
            <rect x="172" y="54" width="144" height="122" fill="white" fillOpacity="0.06" stroke="currentColor" strokeWidth="1" />
            <line x1="16" y1="176" x2="344" y2="176" stroke="currentColor" strokeWidth="0.75" />
            <circle cx="100" cy="100" r="24" stroke="currentColor" strokeWidth="0.8" />
          </svg>
        )}

        {project.motif === "column" && (
          <svg
            viewBox="0 0 220 260"
            className={`w-full max-w-[200px] text-white/30 ${
              isLightbox
                ? ""
                : "transition-transform duration-700 ease-out group-hover:scale-[1.03]"
            }`}
            fill="none"
            aria-hidden="true"
          >
            <rect x="34" y="20" width="152" height="220" stroke="currentColor" strokeWidth="1" />
            <line x1="34" y1="72" x2="186" y2="72" stroke="currentColor" strokeWidth="0.75" />
            <line x1="34" y1="188" x2="186" y2="188" stroke="currentColor" strokeWidth="0.75" />
            <rect x="64" y="96" width="92" height="68" fill="white" fillOpacity="0.06" stroke="currentColor" strokeWidth="0.9" />
          </svg>
        )}

        {project.motif === "horizon" && (
          <svg
            viewBox="0 0 220 260"
            className={`w-full max-w-[200px] text-white/30 ${
              isLightbox
                ? ""
                : "transition-transform duration-700 ease-out group-hover:scale-[1.03]"
            }`}
            fill="none"
            aria-hidden="true"
          >
            <rect x="26" y="40" width="168" height="180" stroke="currentColor" strokeWidth="0.9" />
            <line x1="26" y1="130" x2="194" y2="130" stroke="currentColor" strokeWidth="1" />
            <circle cx="110" cy="130" r="46" fill="white" fillOpacity="0.05" stroke="currentColor" strokeWidth="0.9" />
            <line x1="110" y1="40" x2="110" y2="220" stroke="currentColor" strokeWidth="0.6" strokeDasharray="3 4" />
          </svg>
        )}

        {project.motif === "aperture" && (
          <svg
            viewBox="0 0 360 200"
            className={`w-full max-w-[340px] text-white/30 ${
              isLightbox
                ? ""
                : "transition-transform duration-700 ease-out group-hover:scale-[1.03]"
            }`}
            fill="none"
            aria-hidden="true"
          >
            <circle cx="180" cy="100" r="74" stroke="currentColor" strokeWidth="0.9" />
            <circle cx="180" cy="100" r="44" fill="white" fillOpacity="0.05" stroke="currentColor" strokeWidth="1" />
            <line x1="40" y1="100" x2="320" y2="100" stroke="currentColor" strokeWidth="0.7" />
            <line x1="180" y1="14" x2="180" y2="186" stroke="currentColor" strokeWidth="0.7" />
          </svg>
        )}
      </div>

      {!compact && !minimal && !bare && (
        <div className="relative z-10 flex items-center justify-between border-t border-white/8 px-6 py-4 text-xs text-[#737373]">
          <span>{project.category}</span>
          <span>Substituir por imagem em portfolioData.ts</span>
        </div>
      )}
    </div>
  );
}
