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
      className="group relative block w-full overflow-hidden rounded-2xl border border-white/14 bg-[#0A0A0A] text-left shadow-[0_24px_70px_rgba(0,0,0,0.72)] transition-[border-color,background-color] duration-300 hover:border-white/28 hover:bg-[#0D0D0D] focus-visible:outline focus-visible:outline-1 focus-visible:outline-white focus-visible:outline-offset-4"
    >
      <div
        className={`flex flex-col-reverse ${
          hasImage ? "md:grid md:grid-cols-12 md:items-stretch" : "p-6 sm:p-8 md:p-10"
        }`}
      >
        {/* Informações — Desktop: lado esquerdo / Mobile: abaixo da imagem */}
        <div
          className={`flex flex-col justify-between ${
            hasImage
              ? "p-5 sm:p-6 md:col-span-5 md:p-8 lg:col-span-5 lg:p-10"
              : "w-full"
          }`}
        >
          <div>
            <div className="flex items-center justify-between gap-3 text-[11px] tracking-[0.14em] text-[#A3A3A3] uppercase">
              <div className="flex min-w-0 items-center gap-2">
                <span className="tabular-nums text-[#FAFAFA]/80">{item.index}</span>
                {metaParts.length > 0 && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="truncate tabular-nums">{metaParts.join(" · ")}</span>
                  </>
                )}
              </div>
              <ArrowUpRight
                className="h-4 w-4 shrink-0 text-[#A3A3A3] transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#FAFAFA]"
                strokeWidth={1.5}
                aria-hidden="true"
              />
            </div>

            <h3 className="font-display mt-4 text-[clamp(1.45rem,2.4vw,2.15rem)] leading-[1.12] font-normal tracking-[-0.02em] text-[#FAFAFA] md:mt-5">
              {item.title}
            </h3>

            <p className="mt-2.5 text-sm font-medium tracking-[0.01em] text-[#D4D4D4]">
              {item.institution}
            </p>
          </div>

          <div className="mt-6 flex flex-col gap-3 border-t border-white/10 pt-4 md:mt-8">
            {hasAdditionalInfo && (
              <p className="text-xs leading-[1.55] text-[#8F8F8F]">
                {item.additionalInfo}
              </p>
            )}
            <span className="inline-flex items-center gap-1.5 text-[11px] tracking-[0.12em] text-[#D4D4D4] uppercase transition-colors duration-200 group-hover:text-[#FAFAFA]">
              {hasImage ? "Ver certificado" : "Ver detalhes"}
            </span>
          </div>
        </div>

        {/* Certificado — Desktop: lado direito / Mobile: topo em destaque */}
        {hasImage && (
          <div className="relative flex items-center justify-center border-b border-white/10 bg-[#050505] p-3.5 sm:p-5 md:col-span-7 md:border-b-0 md:border-l md:p-6 lg:col-span-7 lg:p-8">
            <div
              ref={registerMedia}
              data-edu-media
              className="relative flex w-full items-center justify-center overflow-hidden rounded-lg bg-[#080808]"
            >
              <img
                src={item.image}
                alt={
                  hasText(item.imageAlt)
                    ? item.imageAlt
                    : `Certificado de ${item.title} emitido por ${item.institution}`
                }
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                className="block h-auto max-h-[360px] w-full object-contain transition-transform duration-500 ease-out group-hover:scale-[1.015] md:max-h-[420px]"
              />

              {/* Sobreposição da instituição — mesmo padrão visual dos cards do portfólio */}
              <div className="pointer-events-none absolute right-2.5 bottom-2.5 left-2.5 border border-white/26 bg-[#050505]/88 px-2.5 py-1.5 shadow-[0_16px_34px_rgba(0,0,0,0.88)] backdrop-blur-sm sm:right-auto sm:bottom-3.5 sm:left-3.5 sm:max-w-[82%] sm:px-3.5 sm:py-2">
                <span className="block text-[9px] tracking-[0.12em] text-[#A3A3A3] uppercase sm:text-[10px]">
                  Instituição
                </span>
                <span className="font-display mt-0.5 block truncate text-[13px] leading-tight font-normal tracking-[-0.01em] text-[#FAFAFA] sm:text-[16px]">
                  {item.institution}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </button>
  );
}
