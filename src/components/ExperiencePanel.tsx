import { useMemo, type Ref } from "react";
import { ArrowLeft, Plus } from "lucide-react";
import type { ExperienceItem } from "../data/experience";
import {
  extractPeriodHeadline,
  formatExperiencePeriod,
  getPanelHighlightLists,
  hasSafeExperienceImage,
} from "../utils/experience";

export interface ExperiencePanelProps {
  item: ExperienceItem;
  index: number;
  isExpanded: boolean;
  onToggle: () => void;
  /** Estado de foco in-flow no mobile (sem modal): destaca o card e exibe controles claros de retorno. */
  isFocused?: boolean;
  /** Callback para fechar e retornar suavemente à seção. */
  onClose?: () => void;
  /** Ref opcional para o botão principal de abertura/fechamento. */
  toggleRef?: Ref<HTMLButtonElement>;
}

/**
 * Card editorial único exibido ao lado do `LineSidebar`.
 * Preserva o fundo #0A0A0A (#0D0D0D no hover/aberto) dos cards de Formação
 * com degradê horizontal para transparente nas laterais, destaque sutil
 * para o ano/período em Cormorant Garamond e abertura suave com detalhes.
 * No mobile, quando em foco, permanece in-flow (sem modal) com destaque editorial.
 */
export function ExperiencePanel({
  item,
  index,
  isExpanded,
  onToggle,
  isFocused = false,
  onClose,
  toggleRef,
}: ExperiencePanelProps) {
  const fullPeriod = formatExperiencePeriod(
    item.startDate,
    item.endDate,
    item.current
  );
  const compactPeriod = extractPeriodHeadline(
    item.startDate,
    item.endDate,
    item.current
  ).replace("–", " — ");
  const hasLogo = hasSafeExperienceImage(item.logo);

  const highlights = useMemo(() => {
    const { responsibilities, activities } = getPanelHighlightLists(item);
    const seen = new Set<string>();
    return [...responsibilities, ...activities].filter((entry) => {
      const key = entry.toLowerCase();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }, [item]);

  const hasExpandableDetails = Boolean(
    highlights.length > 0 ||
      hasLogo ||
      (fullPeriod && fullPeriod !== compactPeriod)
  );
  const detailsId = `experience-details-${item.id}`;

  const headerContent = (
    <div className="min-w-0 flex-1">
      {/* Período em destaque tipográfico sutil + local (+ Fechar com fade/slide suave no foco mobile) */}
      <div className="flex items-center justify-between gap-x-3 gap-y-1.5">
        <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1.5">
          {compactPeriod && (
            <span className="font-display whitespace-nowrap border-b border-white/40 pb-0.5 text-[18px] font-normal leading-none tracking-[0.01em] lining-nums tabular-nums text-[#FAFAFA] sm:text-[20px]">
              {compactPeriod}
            </span>
          )}
          {compactPeriod && item.location && (
            <span
              aria-hidden="true"
              className="h-px w-4 shrink-0 bg-white/25"
            />
          )}
          {item.location && (
            <span className="text-[13px] leading-[1.4] text-[#9A9A9A]">
              {item.location}
            </span>
          )}
        </div>

        {hasExpandableDetails && (
          <span
            aria-hidden={!isFocused || undefined}
            className={`ml-auto flex shrink-0 items-center gap-1.5 text-[11px] uppercase tracking-[0.14em] text-[#C4C4C4] transition-[opacity,transform] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none lg:hidden ${
              isFocused
                ? "translate-x-0 opacity-100 duration-500 delay-150"
                : "pointer-events-none translate-x-2 opacity-0 duration-200 delay-0"
            }`}
          >
            <span>Fechar</span>
            <Plus
              aria-hidden="true"
              strokeWidth={1.25}
              className={`h-3.5 w-3.5 text-[#FAFAFA] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                isFocused ? "rotate-45" : "rotate-0"
              }`}
            />
          </span>
        )}
      </div>

      {/* Cargo em Cormorant Garamond + Empresa */}
      <div className="mt-4 flex items-start justify-between gap-4 sm:mt-5">
        <div className="min-w-0 flex-1">
          <h3 className="font-display text-[clamp(1.9rem,6.2vw,2.45rem)] font-normal leading-[1.06] tracking-[-0.02em] text-[#FAFAFA] transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] md:text-[clamp(2.2rem,3vw,2.85rem)]">
            {item.role}
          </h3>

          <p className="mt-2 text-[14.5px] font-medium text-[#D4D4D4] md:text-[15.5px]">
            {item.company}
          </p>
        </div>

        {hasExpandableDetails && (
          <span
            aria-hidden={isFocused || undefined}
            className={`mt-1.5 flex h-8 w-8 shrink-0 items-center justify-end transition-[opacity,transform] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
              isFocused
                ? "pointer-events-none scale-75 opacity-0 duration-200 lg:pointer-events-auto lg:scale-100 lg:opacity-100"
                : "scale-100 opacity-100 duration-350"
            }`}
          >
            <Plus
              aria-hidden="true"
              strokeWidth={1.25}
              className={`h-4 w-4 transition-[transform,color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                isExpanded
                  ? "rotate-45 text-[#FAFAFA]"
                  : "rotate-0 text-[#A3A3A3] group-hover:text-[#FAFAFA]"
              }`}
            />
          </span>
        )}
      </div>

      {/* Resumo curto sempre visível */}
      {item.description && (
        <p className="mt-5 max-w-[54ch] text-[14.5px] leading-[1.72] text-[#C2C2C2] md:text-[15.5px]">
          {item.description}
        </p>
      )}
    </div>
  );

  return (
    <article
      id={`experiencia-${item.id}`}
      data-testid={`experience-panel-${index}`}
      data-expanded={isExpanded ? "true" : "false"}
      data-focused={isFocused ? "true" : "false"}
      className={`group relative min-w-0 will-change-[transform,opacity] transition-[padding,max-height,transform] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
        isFocused
          ? "max-h-[calc(100svh-104px)] translate-y-0 scale-100 overflow-y-auto overscroll-contain px-4 py-9 duration-700 sm:px-9 sm:py-11"
          : "translate-y-0 scale-100 px-4 py-8 duration-500 sm:px-9 sm:py-10 md:px-11 md:py-12"
      }`}
    >
      {/* Fundo #0A0A0A (#0D0D0D no hover/aberto) igual aos cards de Formação com degradê lateral transparente */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,transparent_0%,#0A0A0A_5%,#0A0A0A_95%,transparent_100%)] sm:bg-[linear-gradient(to_right,transparent_0%,#0A0A0A_12%,#0A0A0A_88%,transparent_100%)]"
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 bg-[linear-gradient(to_right,transparent_0%,#0D0D0D_5%,#0D0D0D_95%,transparent_100%)] transition-opacity ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none sm:bg-[linear-gradient(to_right,transparent_0%,#0D0D0D_12%,#0D0D0D_88%,transparent_100%)] ${
          isExpanded
            ? "opacity-100 duration-600"
            : "opacity-0 duration-450 group-hover:opacity-100"
        }`}
      />

      {/* Filetes superior e inferior com camada sobreposta de crossfade suave (zero corte seco) */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-[linear-gradient(to_right,transparent_0%,rgba(255,255,255,0.18)_6%,rgba(255,255,255,0.18)_94%,transparent_100%)] sm:bg-[linear-gradient(to_right,transparent_0%,rgba(255,255,255,0.18)_12%,rgba(255,255,255,0.18)_88%,transparent_100%)]"
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-0 h-px bg-[linear-gradient(to_right,transparent_0%,rgba(255,255,255,0.4)_6%,rgba(255,255,255,0.4)_94%,transparent_100%)] transition-opacity ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none sm:bg-[linear-gradient(to_right,transparent_0%,rgba(255,255,255,0.4)_12%,rgba(255,255,255,0.4)_88%,transparent_100%)] ${
          isFocused
            ? "opacity-100 duration-700 delay-75"
            : "opacity-0 duration-400"
        }`}
      />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-px bg-[linear-gradient(to_right,transparent_0%,rgba(255,255,255,0.14)_6%,rgba(255,255,255,0.14)_94%,transparent_100%)] sm:bg-[linear-gradient(to_right,transparent_0%,rgba(255,255,255,0.14)_12%,rgba(255,255,255,0.14)_88%,transparent_100%)]"
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 bottom-0 h-px bg-[linear-gradient(to_right,transparent_0%,rgba(255,255,255,0.32)_6%,rgba(255,255,255,0.32)_94%,transparent_100%)] transition-opacity ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none sm:bg-[linear-gradient(to_right,transparent_0%,rgba(255,255,255,0.32)_12%,rgba(255,255,255,0.32)_88%,transparent_100%)] ${
          isFocused
            ? "opacity-100 duration-700 delay-75"
            : "opacity-0 duration-400"
        }`}
      />

      <div className="relative z-10">
        {hasExpandableDetails ? (
          <button
            ref={toggleRef}
            type="button"
            data-testid={`experience-toggle-${index}`}
            aria-expanded={isExpanded}
            aria-controls={detailsId}
            aria-label={
              isFocused
                ? `Fechar detalhes de ${item.role} — ${item.company} e voltar para experiências`
                : isExpanded
                  ? `Recolher detalhes de ${item.role} — ${item.company}`
                  : `Ver detalhes de ${item.role} — ${item.company}`
            }
            onClick={onToggle}
            className="flex w-full text-left focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[#FAFAFA]"
          >
            {headerContent}
          </button>
        ) : (
          <div className="flex w-full">{headerContent}</div>
        )}

        {/* Gaveta expansível com ritmo editorial em cascata (abertura suave, fechamento ágil) */}
        {hasExpandableDetails && (
          <div
            id={detailsId}
            role="region"
            aria-label={`Detalhes de ${item.role} — ${item.company}`}
            className={`grid transition-[grid-template-rows,opacity] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
              isExpanded
                ? "grid-rows-[1fr] opacity-100 duration-700 delay-75"
                : "grid-rows-[0fr] opacity-0 duration-400 delay-0"
            }`}
          >
            <div className="overflow-hidden">
              <div
                className={`mt-6 border-t border-white/[0.1] pt-5 transition-[transform,opacity] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                  isExpanded
                    ? "translate-y-0 opacity-100 duration-600 delay-100"
                    : "translate-y-2 opacity-0 duration-250 delay-0"
                }`}
              >
                {((fullPeriod && fullPeriod !== compactPeriod) || hasLogo) && (
                  <div
                    className={`mb-4 flex flex-wrap items-center justify-between gap-4 transition-[transform,opacity] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                      isExpanded
                        ? "translate-y-0 opacity-100 duration-550 delay-150"
                        : "translate-y-1.5 opacity-0 duration-200 delay-0"
                    }`}
                  >
                    {fullPeriod && fullPeriod !== compactPeriod && (
                      <p className="text-[13px] tabular-nums text-[#9E9E9E]">
                        {fullPeriod}
                      </p>
                    )}

                    {hasLogo && (
                      <img
                        src={item.logo}
                        alt={item.logoAlt || `Logo de ${item.company}`}
                        loading="lazy"
                        decoding="async"
                        referrerPolicy="no-referrer"
                        className={`block h-4 w-auto max-w-[100px] shrink-0 object-contain opacity-80 ${
                          item.logoInvert ? "invert brightness-110" : ""
                        }`}
                      />
                    )}
                  </div>
                )}

                {highlights.length > 0 && (
                  <ul className="max-w-[54ch] space-y-2 text-[14px] leading-[1.62] text-[#CCCCCC]">
                    {highlights.map((entry, hIdx) => (
                      <li
                        key={hIdx}
                        style={
                          isExpanded
                            ? { transitionDelay: `${170 + hIdx * 45}ms` }
                            : { transitionDelay: "0ms" }
                        }
                        className={`flex items-baseline gap-2.5 transition-[transform,opacity] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                          isExpanded
                            ? "translate-y-0 opacity-100 duration-550"
                            : "translate-y-2 opacity-0 duration-200"
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className="shrink-0 text-white/30"
                        >
                          —
                        </span>
                        <span className="min-w-0 flex-1">{entry}</span>
                      </li>
                    ))}
                  </ul>
                )}

                {onClose && (
                  <div
                    style={
                      isFocused
                        ? {
                            transitionDelay: `${210 + highlights.length * 45}ms`,
                          }
                        : { transitionDelay: "0ms" }
                    }
                    className={`mt-7 border-t border-white/[0.08] pt-4 transition-[transform,opacity] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none lg:hidden ${
                      isFocused
                        ? "translate-y-0 opacity-100 duration-550"
                        : "pointer-events-none translate-y-2 opacity-0 duration-200"
                    }`}
                  >
                    <button
                      type="button"
                      data-testid={`experience-return-${index}`}
                      tabIndex={isFocused ? 0 : -1}
                      onClick={onClose}
                      className="inline-flex min-h-[40px] items-center gap-2 text-[12px] uppercase tracking-[0.14em] text-[#BDBDBD] transition-colors duration-300 hover:text-[#FAFAFA] focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[#FAFAFA]"
                    >
                      <ArrowLeft
                        aria-hidden="true"
                        strokeWidth={1.35}
                        className="h-3.5 w-3.5"
                      />
                      <span>Voltar para experiências</span>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </article>
  );
}

