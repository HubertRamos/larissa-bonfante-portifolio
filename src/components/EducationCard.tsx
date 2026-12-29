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
      className="group relative block w-full text-left focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[#FAFAFA]"
    >
      {/* Fundo #0A0A0A (#0D0D0D no hover) sólido atrás do conteúdo (evita vazamento ao empilhar) com degradê apenas nas bordas externas */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,transparent_0%,#0A0A0A_3%,#0A0A0A_97%,transparent_100%)] sm:bg-[linear-gradient(to_right,transparent_0%,#0A0A0A_2.5%,#0A0A0A_97.5%,transparent_100%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,transparent_0%,#0D0D0D_3%,#0D0D0D_97%,transparent_100%)] opacity-0 transition-opacity duration-450 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:opacity-100 motion-reduce:transition-none sm:bg-[linear-gradient(to_right,transparent_0%,#0D0D0D_2.5%,#0D0D0D_97.5%,transparent_100%)]"
      />

      {/* Filetes superior e inferior sem bordas laterais definidas (crossfade suave no hover) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[linear-gradient(to_right,transparent_0%,rgba(255,255,255,0.18)_6%,rgba(255,255,255,0.18)_94%,transparent_100%)] sm:bg-[linear-gradient(to_right,transparent_0%,rgba(255,255,255,0.18)_8%,rgba(255,255,255,0.18)_92%,transparent_100%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[linear-gradient(to_right,transparent_0%,rgba(255,255,255,0.4)_6%,rgba(255,255,255,0.4)_94%,transparent_100%)] opacity-0 transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:opacity-100 motion-reduce:transition-none sm:bg-[linear-gradient(to_right,transparent_0%,rgba(255,255,255,0.4)_8%,rgba(255,255,255,0.4)_92%,transparent_100%)]"
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-[linear-gradient(to_right,transparent_0%,rgba(255,255,255,0.14)_6%,rgba(255,255,255,0.14)_94%,transparent_100%)] sm:bg-[linear-gradient(to_right,transparent_0%,rgba(255,255,255,0.14)_8%,rgba(255,255,255,0.14)_92%,transparent_100%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-[linear-gradient(to_right,transparent_0%,rgba(255,255,255,0.32)_6%,rgba(255,255,255,0.32)_94%,transparent_100%)] opacity-0 transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:opacity-100 motion-reduce:transition-none sm:bg-[linear-gradient(to_right,transparent_0%,rgba(255,255,255,0.32)_8%,rgba(255,255,255,0.32)_92%,transparent_100%)]"
      />

      <div
        className={`relative z-10 flex flex-col-reverse px-6 py-8 sm:px-10 sm:py-10 md:px-12 md:py-12 ${
          hasImage ? "gap-7 md:grid md:grid-cols-12 md:items-center md:gap-10 lg:gap-12" : ""
        }`}
      >
        {/* Informações — mesmo ritmo tipográfico e hierarquia dos cards de Experiência */}
        <div
          className={`flex min-w-0 flex-col justify-between ${
            hasImage ? "md:col-span-5" : "w-full max-w-2xl"
          }`}
        >
          <div>
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5">
                {hasText(item.date) ? (
                  <span className="font-display whitespace-nowrap border-b border-white/40 pb-0.5 text-[18px] leading-none font-normal tracking-[0.01em] lining-nums tabular-nums text-[#FAFAFA] sm:text-[20px]">
                    {item.date.trim()}
                  </span>
                ) : (
                  <span className="font-display whitespace-nowrap border-b border-white/40 pb-0.5 text-[18px] leading-none font-normal tracking-[0.01em] lining-nums tabular-nums text-[#FAFAFA] sm:text-[20px]">
                    {item.index}
                  </span>
                )}
                {hasText(item.workload) && (
                  <>
                    <span
                      aria-hidden="true"
                      className="h-px w-4 shrink-0 bg-white/25"
                    />
                    <span className="truncate text-[13px] leading-[1.4] tabular-nums text-[#9A9A9A]">
                      {item.workload.trim()}
                    </span>
                  </>
                )}
                {!hasText(item.date) && !hasText(item.workload) && metaParts.length > 0 && (
                  <span className="truncate text-[13px] leading-[1.4] tabular-nums text-[#9A9A9A]">
                    {metaParts.join(" · ")}
                  </span>
                )}
              </div>

              <ArrowUpRight
                className="h-4 w-4 shrink-0 text-[#A3A3A3] transition-[transform,color] duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#FAFAFA]"
                strokeWidth={1.25}
                aria-hidden="true"
              />
            </div>

            <h3 className="font-display mt-5 text-[clamp(1.85rem,5.4vw,2.35rem)] leading-[1.06] font-normal tracking-[-0.02em] text-[#FAFAFA] md:text-[clamp(2rem,2.7vw,2.55rem)]">
              {item.title}
            </h3>

            <p className="mt-2 text-[14.5px] font-medium text-[#D4D4D4] md:text-[15.5px]">
              {item.institution}
            </p>
          </div>

          <div className="mt-6 flex flex-col gap-3 border-t border-white/[0.1] pt-5 md:mt-8">
            {hasAdditionalInfo && (
              <p className="max-w-[44ch] text-[13.5px] leading-[1.62] text-[#A3A3A3]">
                {item.additionalInfo}
              </p>
            )}
            <span className="inline-flex items-center gap-1.5 text-[11px] tracking-[0.14em] text-[#BDBDBD] uppercase transition-colors duration-300 group-hover:text-[#FAFAFA]">
              {hasImage ? "Ver certificado" : "Ver detalhes"}
            </span>
          </div>
        </div>

        {/* Certificado — flutuando limpo sem bordas ou moldura rígida */}
        {hasImage && (
          <div className="relative flex items-center justify-center md:col-span-7 md:justify-end">
            <div
              ref={registerMedia}
              data-edu-media
              className="relative inline-block max-w-full overflow-hidden bg-transparent"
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
                className="block h-auto max-h-[360px] w-auto max-w-full object-contain transition-transform duration-600 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.015] md:max-h-[420px]"
              />

              {/* Sobreposição discreta da instituição alinhada exatamente à borda da imagem */}
              <div className="pointer-events-none absolute right-2.5 bottom-2.5 left-2.5 border-t border-white/22 bg-[#050505]/82 px-3 py-1.5 backdrop-blur-sm sm:right-auto sm:bottom-3 sm:left-3 sm:max-w-[82%] sm:px-3.5 sm:py-2">
                <span className="block text-[9px] tracking-[0.12em] text-[#A3A3A3] uppercase sm:text-[10px]">
                  Instituição
                </span>
                <span className="font-display mt-0.5 block truncate text-[13px] leading-tight font-normal tracking-[-0.01em] text-[#FAFAFA] sm:text-[15.5px]">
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
