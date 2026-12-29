import type { MouseEvent } from "react";
import { ArrowUpRight } from "lucide-react";
import type { EducationItem } from "../data/education";

export interface EducationCardProps {
  item: EducationItem;
  onSelect: (cardEl: HTMLButtonElement | null, mediaEl: HTMLElement | null) => void;
  registerCard: (el: HTMLButtonElement | null) => void;
  registerMedia: (el: HTMLElement | null) => void;
}

function hasText(value?: string): value is string {
  return Boolean(value && value.trim().length > 0);
}

/**
 * Cartão editorial da seção "Formação e Certificações".
 * - Desktop (`md:`): composição horizontal dividida (informações à esquerda,
 *   certificado em destaque à direita preservando proporção original).
 * - Mobile: composição vertical priorizando a imagem do certificado no topo.
 * - Sobrepõe o nome da instituição à imagem com o mesmo tratamento visual
 *   dos cartões da seção de Projetos.
 */
export function EducationCard({
  item,
  onSelect,
  registerCard,
  registerMedia,
}: EducationCardProps) {
  const hasImage = hasText(item.image);
  const hasAdditionalInfo = hasText(item.additionalInfo);

  const metaParts: string[] = [];
  if (hasText(item.date)) metaParts.push(item.date.trim());
  if (hasText(item.workload)) metaParts.push(item.workload.trim());

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    const button = event.currentTarget;
    const media = button.querySelector<HTMLElement>("[data-edu-media]");
    onSelect(button, media);
  };

  return (
    <button
      ref={registerCard}
      type="button"
      onClick={handleClick}
      aria-label={`Ver detalhes de ${item.title} — ${item.institution}`}
      className="group relative block w-full rounded-[20px] border border-white/[0.11] bg-[#000000] p-7 text-left transition-colors duration-250 hover:border-white/25 focus-visible:outline focus-visible:outline-1 focus-visible:outline-white focus-visible:outline-offset-4 sm:p-10 md:p-12 lg:p-14"
    >
      <div
        className={`flex flex-col-reverse gap-8 ${
          hasImage ? "lg:grid lg:grid-cols-12 lg:items-stretch lg:gap-12" : ""
        }`}
      >
        {/* Left column: metadata, display title, institution, concise copy, and Contact-style primary button */}
        <div
          className={`flex min-w-0 flex-col justify-center ${
            hasImage ? "lg:col-span-6" : "w-full max-w-2xl"
          }`}
        >
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#737373] tabular-nums">
            <span>{item.index}</span>
            {metaParts.length > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span>{metaParts.join(" · ")}</span>
              </>
            )}
          </div>

          <h3 className="font-display mt-4 text-[clamp(2rem,4vw,3.25rem)] leading-[1.02] font-normal tracking-[-0.02em] text-[#FAFAFA]">
            {item.title}
          </h3>

          <p className="mt-3 text-sm font-medium text-[#D4D4D4] md:text-[15px]">
            {item.institution}
          </p>

          {hasAdditionalInfo && (
            <p className="mt-4 max-w-md text-sm leading-[1.68] text-[#A3A3A3] md:text-[15px]">
              {item.additionalInfo}
            </p>
          )}

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <span className="btn-ink-solid inline-flex min-h-[46px] items-center justify-center gap-2.5 rounded-lg px-5 text-sm font-medium transition-colors duration-200">
              <span>{hasImage ? "Ver certificado" : "Ver detalhes"}</span>
              <ArrowUpRight
                className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                color="#050505"
                strokeWidth={1.7}
                aria-hidden="true"
              />
            </span>
          </div>
        </div>

        {/* Right column: full-bleed focus completely on the certificate image */}
        {hasImage && (
          <div
            ref={registerMedia}
            data-edu-media
            className="relative aspect-[4/3] w-full overflow-hidden rounded-xl border border-white/[0.11] bg-[#050505] lg:col-span-6 lg:aspect-auto lg:min-h-[360px]"
          >
            <img
              src={item.image}
              alt={
                hasText(item.imageAlt)
                  ? item.imageAlt
                  : `Certificado de ${item.title} emitido por ${item.institution}`
              }
              loading="eager"
              decoding="async"
              referrerPolicy="no-referrer"
              className="block h-full w-full object-cover object-center transition-transform duration-600 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.03]"
            />
          </div>
        )}
      </div>
    </button>
  );
}
