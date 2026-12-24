import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import { portfolioData } from "../data/portfolioData";
import { getAdjacentProjectIndex } from "../utils/portfolio";
import { ProjectFrameVisual } from "./ProjectFrameVisual";
import { PhotoStackScatter } from "./PhotoStackScatter";

export function ProjectsSection() {
  const { projects } = portfolioData;
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  const lightboxRef = useRef<HTMLDialogElement>(null);

  const projectItems = projects.items;

  const activeProject =
    lightboxIndex !== null && projectItems[lightboxIndex]
      ? projectItems[lightboxIndex]
      : null;

  useEffect(() => {
    const dialog = lightboxRef.current;
    if (!dialog) return;

    if (activeProject && !dialog.open) {
      dialog.showModal();
    } else if (!activeProject && dialog.open) {
      dialog.close();
    }
  }, [activeProject]);

  useEffect(() => {
    if (lightboxIndex === null) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "ArrowRight") {
        setLightboxIndex((prev) =>
          prev === null
            ? null
            : getAdjacentProjectIndex(prev, projectItems.length, "next")
        );
      } else if (event.key === "ArrowLeft") {
        setLightboxIndex((prev) =>
          prev === null
            ? null
            : getAdjacentProjectIndex(prev, projectItems.length, "prev")
        );
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxIndex, projectItems.length]);

  return (
    <section
      id="projetos"
      className="px-6 py-24 md:px-12 md:py-36"
    >
      <div className="mx-auto w-full max-w-[1360px]">
        {/* Section header */}
        <div>
          <h2 className="font-display text-[clamp(2.5rem,5vw,4rem)] leading-[1] font-normal tracking-[-0.02em] text-[#FAFAFA]">
            {projects.heading}
          </h2>
          <p className="mt-4 max-w-xl text-sm leading-[1.65] text-[#A3A3A3] md:text-base">
            {projects.subtitle}
          </p>
        </div>

        {/* Physical photographic stack -> simultaneous scatter gallery */}
        {projectItems.length === 0 ? (
          <div className="py-20 text-center text-sm text-[#737373]">
            Nenhum projeto cadastrado ainda.
          </div>
        ) : (
          <PhotoStackScatter
            projects={projectItems}
            onSelectProject={(index) => setLightboxIndex(index)}
          />
        )}
      </div>

      {/* Fullscreen accessible lightbox viewer */}
      <dialog
        ref={lightboxRef}
        onClose={() => setLightboxIndex(null)}
        aria-labelledby="lightbox-project-title"
        className="m-auto w-[min(94vw,1120px)] border border-white/18 bg-[#050505] p-0 text-[#FAFAFA] shadow-2xl"
      >
        {activeProject && (
          <div className="flex flex-col">
            <div className="flex items-center justify-between gap-4 border-b border-white/12 px-6 py-4 md:px-8">
              <div className="flex items-center gap-2 text-xs text-[#A3A3A3]">
                <span className="tabular-nums">{activeProject.index}</span>
                <span aria-hidden="true">·</span>
                <span>{activeProject.category}</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{activeProject.year}</span>
              </div>

              <button
                type="button"
                onClick={() => setLightboxIndex(null)}
                aria-label="Fechar visualização"
                className="inline-flex h-10 w-10 items-center justify-center border border-white/18 text-[#FAFAFA] transition-colors duration-200 hover:bg-[#FAFAFA] hover:text-[#050505]"
              >
                <X className="h-4 w-4" strokeWidth={1.5} />
              </button>
            </div>

            <div className="relative aspect-[16/10] w-full overflow-hidden bg-[#0A0A0A]">
              <ProjectFrameVisual project={activeProject} isLightbox />
            </div>

            <div className="flex flex-col justify-between gap-6 border-t border-white/12 px-6 py-6 md:flex-row md:items-end md:px-8">
              <div className="max-w-xl">
                <h3
                  id="lightbox-project-title"
                  className="font-display text-3xl font-normal tracking-[-0.01em] text-[#FAFAFA]"
                >
                  {activeProject.title}
                </h3>
                <p className="mt-2 text-sm leading-[1.65] text-[#A3A3A3]">
                  {activeProject.description}
                </p>
              </div>

              {projectItems.length > 1 && (
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxIndex((prev) =>
                        prev === null
                          ? null
                          : getAdjacentProjectIndex(
                              prev,
                              projectItems.length,
                              "prev"
                            )
                      )
                    }
                    aria-label="Projeto anterior"
                    className="inline-flex h-11 w-11 items-center justify-center border border-white/18 text-[#FAFAFA] transition-colors duration-200 hover:bg-[#FAFAFA] hover:text-[#050505]"
                  >
                    <ArrowLeft className="h-4 w-4" strokeWidth={1.5} />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setLightboxIndex((prev) =>
                        prev === null
                          ? null
                          : getAdjacentProjectIndex(
                              prev,
                              projectItems.length,
                              "next"
                            )
                      )
                    }
                    aria-label="Próximo projeto"
                    className="inline-flex h-11 w-11 items-center justify-center border border-white/18 text-[#FAFAFA] transition-colors duration-200 hover:bg-[#FAFAFA] hover:text-[#050505]"
                  >
                    <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </dialog>
    </section>
  );
}
