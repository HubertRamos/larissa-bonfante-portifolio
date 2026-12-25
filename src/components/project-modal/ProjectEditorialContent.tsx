import { useEffect, useRef, useState, type RefObject } from "react";
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, Copy } from "lucide-react";
import type { PortfolioProject } from "../../data/portfolioData";
import { hasConfiguredUrl } from "../../utils/portfolio";
import { EditorialGallery } from "./EditorialGallery";
import type { NormalizedMediaItem, ProjectEditorialData } from "./mediaHelpers";

interface ProjectEditorialContentProps {
  project: PortfolioProject;
  editorial: ProjectEditorialData;
  totalProjects: number;
  scrollContainerRef: RefObject<HTMLDivElement | null>;
  onSwitchProject: (direction: "prev" | "next") => void;
  onZoomImage: (
    items: NormalizedMediaItem[],
    index: number,
    sectionLabel: string
  ) => void;
}

function SectionEyebrow({ number, label }: { number: string; label: string }) {
  return (
    <div className="mb-8 flex items-center gap-3 md:mb-10">
      <span className="text-[11px] font-medium tabular-nums tracking-[0.18em] text-[#737373]">
        {number}
      </span>
      <span aria-hidden="true" className="h-px w-6 bg-white/18" />
      <h4 className="text-[11px] font-medium tracking-[0.2em] text-[#A3A3A3] uppercase">
        {label}
      </h4>
    </div>
  );
}

/**
 * Continuous editorial monograph inside the project lightbox modal.
 * Strictly follows the order:
 * 1. Resultado final (additional unique photographs below the opening cover hero)
 * 2. Descrição da coleção
 * 3. Direção visual (paleta de cores e cartela de materiais) — omitted when empty
 * 4. Processo criativo (esboços e estudos) — omitted when empty
 */
export function ProjectEditorialContent({
  project,
  editorial,
  totalProjects,
  scrollContainerRef,
  onSwitchProject,
  onZoomImage,
}: ProjectEditorialContentProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const [copiedHex, setCopiedHex] = useState<string | null>(null);
  const copyTimerRef = useRef<number | null>(null);
  const editorialGrayscale = project.editorialGrayscale ?? false;

  const handleCopyHex = (hex: string) => {
    navigator.clipboard?.writeText(hex).catch(() => {});
    setCopiedHex(hex);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopiedHex(null);
      copyTimerRef.current = null;
    }, 1500);
  };

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  // Dynamic sequential numbering reflecting only sections actually rendered
  const hasAdditionalFinal = editorial.additionalFinalImages.length > 0;
  const hasFinalDescription = Boolean(editorial.finalDescription);
  const showFinalSection = hasAdditionalFinal || hasFinalDescription;
  let sectionCounter = 1; // 01 is always the opening Resultado final stage
  const descriptionNum = String(++sectionCounter).padStart(2, "0");
  const visualDirectionNum = editorial.hasVisualDirection
    ? String(++sectionCounter).padStart(2, "0")
    : null;
  const creativeProcessNum = editorial.hasCreativeProcess
    ? String(++sectionCounter).padStart(2, "0")
    : null;

  const hasPaletteImages = editorial.colorPaletteImages.length > 0;
  const hasColorSwatches = editorial.colorPalette.length > 0;
  const hasPaletteSection = hasPaletteImages || hasColorSwatches;
  const hasMaterialsSection = editorial.materialsImages.length > 0;

  // Subtle fade-rise reveal for lower editorial sections as user scrolls inside the modal
  useEffect(() => {
    const root = rootRef.current;
    const scroller = scrollContainerRef.current;
    if (!root || !scroller) return;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const sections = root.querySelectorAll<HTMLElement>("[data-editorial-reveal]");
    if (sections.length === 0) return;

    if (prefersReducedMotion) {
      sections.forEach((el) => {
        el.style.opacity = "1";
        el.style.transform = "none";
      });
      return;
    }

    sections.forEach((el) => {
      el.style.opacity = "0";
      el.style.transform = "translate3d(0, 26px, 0)";
      el.style.transition =
        "opacity 650ms cubic-bezier(0.16, 1, 0.3, 1), transform 650ms cubic-bezier(0.16, 1, 0.3, 1)";
    });

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const target = entry.target as HTMLElement;
            target.style.opacity = "1";
            target.style.transform = "translate3d(0, 0, 0)";
            observer.unobserve(target);
          }
        });
      },
      {
        root: scroller,
        threshold: 0.08,
        rootMargin: "0px 0px -40px 0px",
      }
    );

    sections.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [project.id, scrollContainerRef]);

  return (
    <div
      ref={rootRef}
      className="mx-auto flex w-full max-w-6xl flex-col px-6 pt-10 pb-20 md:px-12 md:pt-14 md:pb-28"
    >
      {/* 1. Resultado final — additional unique photographs and optional piece note */}
      {showFinalSection && (
        <section
          aria-label="Resultado final"
          className="pb-16 md:pb-24"
          data-modal-stagger
        >
          <SectionEyebrow number="01" label="Resultado final" />
          {hasAdditionalFinal && (
            <EditorialGallery
              items={editorial.additionalFinalImages}
              variant="final"
              sectionLabel="Resultado final"
              grayscale={editorialGrayscale}
              onSelectImage={onZoomImage}
            />
          )}
          {hasFinalDescription && (
            <p
              className={`${
                hasAdditionalFinal ? "mt-10 md:mt-12" : ""
              } mx-auto max-w-[68ch] whitespace-pre-line text-[15px] leading-[1.9] font-normal text-[#C8C8C8] md:text-base`}
            >
              {editorial.finalDescription}
            </p>
          )}
        </section>
      )}

      {/* 2. Descrição da coleção — open editorial typography, never a card */}
      <section
        aria-labelledby="lightbox-project-title"
        className={`border-t border-white/12 pt-12 pb-16 md:pt-16 md:pb-24 ${
          !editorial.hasVisualDirection && !editorial.hasCreativeProcess
            ? "pb-4 md:pb-6"
            : ""
        }`}
      >
        <div className="mx-auto max-w-3xl">
          <div data-modal-stagger>
            <SectionEyebrow
              number={showFinalSection ? descriptionNum : "02"}
              label="Descrição da coleção"
            />
          </div>

          <h3
            id="lightbox-project-title"
            data-modal-stagger
            className="font-display text-[clamp(2.5rem,5vw,4.25rem)] leading-[1.02] font-normal tracking-[-0.02em] text-[#FAFAFA]"
          >
            {editorial.collectionName}
          </h3>

          {editorial.collectionDescription && (
            <p
              data-modal-stagger
              className="mt-7 max-w-[66ch] whitespace-pre-line text-[15px] leading-[1.9] font-normal text-[#C8C8C8] md:text-base"
            >
              {editorial.collectionDescription}
            </p>
          )}

          {project.url && hasConfiguredUrl({ href: project.url }) && (
            <div data-modal-stagger className="mt-9">
              <a
                href={project.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-[#FAFAFA] bg-[#FAFAFA] px-5 text-xs font-semibold tracking-[0.08em] text-[#050505] uppercase transition-colors duration-200 hover:bg-transparent hover:text-[#FAFAFA]"
              >
                <span>{project.urlLabel || "Ver projeto"}</span>
                <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.7} />
              </a>
            </div>
          )}
        </div>
      </section>

      {/* 3. Direção visual — paleta de cores e cartela de materiais */}
      {editorial.hasVisualDirection && visualDirectionNum && (
        <section
          aria-label="Direção visual"
          data-editorial-reveal
          className="border-t border-white/12 pt-14 pb-16 md:pt-20 md:pb-24"
        >
          <SectionEyebrow number={visualDirectionNum} label="Direção visual" />

          <div className="flex flex-col gap-16 md:gap-20">
            {/* Paleta de cores */}
            {hasPaletteSection && (
              <div className="flex flex-col gap-8">
                <h5 className="font-display text-2xl font-normal tracking-[-0.01em] text-[#FAFAFA] md:text-3xl">
                  Paleta de cores
                </h5>

                {hasPaletteImages && (
                  <EditorialGallery
                    items={editorial.colorPaletteImages}
                    variant="palette"
                    sectionLabel="Paleta de cores"
                    grayscale={false}
                    onSelectImage={onZoomImage}
                  />
                )}

                {hasColorSwatches && (
                  <div className="flex flex-col gap-8">
                    {/* Subtle chromatic harmony strip connecting the full palette */}
                    <div
                      aria-hidden="true"
                      className="flex h-2 w-full overflow-hidden rounded-full border border-white/10"
                    >
                      {editorial.colorPalette.map((swatch, index) => (
                        <div
                          key={`bar-${swatch.name}-${swatch.hex}-${index}`}
                          className="h-full flex-1"
                          style={{ backgroundColor: swatch.hex }}
                        />
                      ))}
                    </div>

                    {/* Refined Pantone-inspired editorial specimen grid */}
                    <div
                      className={`grid gap-x-5 gap-y-8 md:gap-x-6 ${
                        editorial.colorPalette.length === 1
                          ? "max-w-xs grid-cols-1"
                          : editorial.colorPalette.length === 2
                            ? "grid-cols-1 sm:grid-cols-2"
                            : editorial.colorPalette.length === 3
                              ? "grid-cols-1 sm:grid-cols-3"
                              : editorial.colorPalette.length === 4
                                ? "grid-cols-2 lg:grid-cols-4"
                                : "grid-cols-2 sm:grid-cols-3 lg:grid-cols-5"
                      }`}
                    >
                      {editorial.colorPalette.map((swatch, index) => {
                        const pantoneRaw = swatch.pantone?.trim() || "";
                        const hasPantonePrefix = /^pantone/i.test(pantoneRaw);
                        const pantoneCode = pantoneRaw
                          .replace(/^pantone®?\s*/i, "")
                          .trim();
                        const isCopied = copiedHex === swatch.hex;

                        return (
                          <div
                            key={`${swatch.name}-${swatch.hex}-${index}`}
                            className="group flex flex-col"
                          >
                            <div
                              className="relative aspect-[4/5] w-full overflow-hidden rounded-t-lg border border-white/12 transition-transform duration-500 ease-out group-hover:-translate-y-0.5"
                              style={{ backgroundColor: swatch.hex }}
                              role="img"
                              aria-label={`Cor ${swatch.name}${pantoneRaw ? `, ${pantoneRaw}` : ""}, código ${swatch.hex}`}
                            >
                              <span
                                aria-hidden="true"
                                className="pointer-events-none absolute inset-0 bg-gradient-to-br from-white/[0.06] via-transparent to-black/[0.12]"
                              />
                            </div>

                            <div className="flex flex-1 flex-col justify-between gap-3 rounded-b-lg border-x border-b border-white/12 bg-[#0A0A0A] px-3.5 pt-3.5 pb-4">
                              <div className="flex flex-col gap-1">
                                {pantoneRaw && (
                                  <div className="flex flex-col">
                                    {hasPantonePrefix && (
                                      <span className="text-[10px] font-semibold tracking-[0.14em] text-[#FAFAFA]/85 uppercase">
                                        PANTONE®
                                      </span>
                                    )}
                                    <span className="text-[11px] tabular-nums tracking-[0.06em] text-[#A3A3A3]">
                                      {pantoneCode}
                                    </span>
                                  </div>
                                )}

                                <span className="font-display mt-1 text-xl leading-[1.15] font-normal tracking-[-0.01em] text-[#FAFAFA] md:text-[22px]">
                                  {swatch.name}
                                </span>
                              </div>

                              <button
                                type="button"
                                onClick={() => handleCopyHex(swatch.hex)}
                                aria-label={`Copiar código ${swatch.hex} de ${swatch.name}`}
                                className="inline-flex w-fit items-center gap-1.5 text-[11px] tabular-nums tracking-[0.1em] text-[#737373] uppercase transition-colors duration-200 hover:text-[#FAFAFA]"
                              >
                                <span>{isCopied ? "Copiado" : swatch.hex}</span>
                                {isCopied ? (
                                  <Check className="h-3 w-3" strokeWidth={1.8} />
                                ) : (
                                  <Copy
                                    className="h-3 w-3 opacity-60"
                                    strokeWidth={1.5}
                                  />
                                )}
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Cartela de materiais */}
            {hasMaterialsSection && (
              <div
                className={`flex flex-col gap-8 ${
                  hasPaletteSection ? "border-t border-white/8 pt-14 md:pt-16" : ""
                }`}
              >
                <h5 className="font-display text-2xl font-normal tracking-[-0.01em] text-[#FAFAFA] md:text-3xl">
                  Cartela de materiais
                </h5>

                <EditorialGallery
                  items={editorial.materialsImages}
                  variant="materials"
                  sectionLabel="Cartela de materiais"
                  grayscale={editorialGrayscale}
                  onSelectImage={onZoomImage}
                />
              </div>
            )}
          </div>
        </section>
      )}

      {/* 4. Processo criativo — esboços e estudos */}
      {editorial.hasCreativeProcess && creativeProcessNum && (
        <section
          aria-label="Processo criativo"
          data-editorial-reveal
          className="border-t border-white/12 pt-14 pb-10 md:pt-20 md:pb-16"
        >
          <SectionEyebrow number={creativeProcessNum} label="Processo criativo" />

          <h5 className="font-display mb-10 text-2xl font-normal tracking-[-0.01em] text-[#FAFAFA] md:mb-12 md:text-3xl">
            Esboços e estudos
          </h5>

          <EditorialGallery
            items={editorial.sketches}
            variant="sketches"
            sectionLabel="Processo criativo"
            grayscale={editorialGrayscale}
            onSelectImage={onZoomImage}
          />
        </section>
      )}

      {/* Bottom project navigation when multiple projects exist */}
      {totalProjects > 1 && (
        <div
          data-editorial-reveal
          className="mt-12 flex items-center justify-between border-t border-white/12 pt-8 md:mt-16"
        >
          <button
            type="button"
            onClick={() => onSwitchProject("prev")}
            aria-label="Projeto anterior"
            className="inline-flex h-11 items-center gap-2.5 rounded-lg border border-white/18 px-4 text-xs tracking-[0.12em] text-[#FAFAFA] uppercase transition-colors duration-200 hover:bg-[#FAFAFA] hover:text-[#050505]"
          >
            <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
            <span>Anterior</span>
          </button>

          <button
            type="button"
            onClick={() => onSwitchProject("next")}
            aria-label="Próximo projeto"
            className="inline-flex h-11 items-center gap-2.5 rounded-lg border border-white/18 px-4 text-xs tracking-[0.12em] text-[#FAFAFA] uppercase transition-colors duration-200 hover:bg-[#FAFAFA] hover:text-[#050505]"
          >
            <span>Próximo</span>
            <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
          </button>
        </div>
      )}
    </div>
  );
}
