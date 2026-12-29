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
      {/* Metadados no mesmo tom discreto do card de Contato (+ botão Fechar quadrado no foco mobile) */}
      <div className="flex items-center justify-between gap-x-3 gap-y-1.5">
        <div className="flex min-w-0 flex-wrap items-center gap-2 text-xs text-[#737373] tabular-nums">
          <span>{item.index}</span>
          {compactPeriod && (
            <>
              <span aria-hidden="true">·</span>
              <span className="whitespace-nowrap text-[#A3A3A3]">
                {compactPeriod}
              </span>
            </>
          )}
          {item.location && (
            <>
              <span aria-hidden="true">·</span>
              <span>{item.location}</span>
            </>
          )}
        </div>

        {hasExpandableDetails && (
          <span
            aria-hidden={!isFocused || undefined}
            className={`ml-auto inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/14 bg-[#070707] text-[#FAFAFA] transition-[opacity,transform,border-color,background-color] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none lg:hidden ${
              isFocused
                ? "translate-x-0 opacity-100 duration-500 delay-150"
                : "pointer-events-none translate-x-2 opacity-0 duration-200 delay-0"
            }`}
          >
            <Plus
              aria-hidden="true"
              strokeWidth={1.6}
              className={`h-4 w-4 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                isFocused ? "rotate-45" : "rotate-0"
              }`}
            />
          </span>
        )}
      </div>

      {/* Cargo em Cormorant Garamond + Empresa (referência direta do card de Contato) */}
      <h3 className="font-display mt-4 text-[clamp(2rem,4.5vw,3.35rem)] font-normal leading-[1.0] tracking-[-0.02em] text-[#FAFAFA]">
        {item.role}
      </h3>

      <p className="mt-3 text-sm font-medium text-[#D4D4D4] md:text-[15px]">
        {item.company}
      </p>

      {/* Resumo curto sempre visível */}
      {item.description && (
        <p className="mt-4 max-w-md text-sm leading-[1.68] text-[#A3A3A3] md:text-[15px]">
          {item.description}
        </p>
      )}

      {/* Ação no mesmo estilo de botões do card de Contato */}
      {hasExpandableDetails && (
        <div
          aria-hidden={isFocused || undefined}
          className={`mt-7 flex flex-wrap items-center gap-3 transition-[opacity,transform] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
            isFocused
              ? "pointer-events-none hidden lg:flex"
              : "opacity-100"
          }`}
        >
          <span
            className={
              isExpanded
                ? "inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg border border-white/16 bg-[#000000] px-5 text-sm font-medium text-[#FAFAFA] transition-colors duration-200 group-hover:border-white/38 group-hover:bg-white/[0.04]"
                : "btn-ink-solid inline-flex min-h-[46px] items-center justify-center gap-2.5 rounded-lg px-5 text-sm font-medium transition-colors duration-200"
            }
          >
            <span>{isExpanded ? "Fechar detalhes" : "Ver detalhes"}</span>
            <Plus
              aria-hidden="true"
              color={isExpanded ? "#FAFAFA" : "#050505"}
              strokeWidth={1.7}
              className={`h-4 w-4 shrink-0 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                isExpanded ? "rotate-45" : "rotate-0"
              }`}
            />
          </span>
        </div>
      )}
    </div>
  );

  return (
    <article
      id={`experiencia-${item.id}`}
      data-testid={`experience-panel-${index}`}
      data-expanded={isExpanded ? "true" : "false"}
      data-focused={isFocused ? "true" : "false"}
      className={`group relative min-w-0 rounded-[20px] border bg-[#000000] will-change-[transform,opacity] transition-[padding,max-height,border-color,transform] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
        isFocused
          ? "max-h-[calc(100svh-104px)] translate-y-0 scale-100 overflow-y-auto overscroll-contain border-white/25 p-7 duration-700 sm:p-10"
          : isExpanded
            ? "translate-y-0 scale-100 border-white/22 p-7 duration-500 sm:p-10 md:p-12"
            : "translate-y-0 scale-100 border-white/[0.11] p-7 duration-500 hover:border-white/25 sm:p-10 md:p-12"
      }`}
    >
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
            className="flex w-full text-left focus-visible:outline focus-visible:outline-1 focus-visible:outline-white focus-visible:outline-offset-4"
          >
            {headerContent}
          </button>
        ) : (
          <div className="flex w-full">{headerContent}</div>
        )}

        {/* Gaveta expansível dentro de painel interno #050505 idêntico ao painel direito de Contato */}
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
                className={`mt-7 rounded-xl border border-white/[0.11] bg-[#050505] p-5 transition-[transform,opacity] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none sm:p-6 ${
                  isExpanded
                    ? "translate-y-0 opacity-100 duration-600 delay-100"
                    : "translate-y-2 opacity-0 duration-250 delay-0"
                }`}
              >
                {((fullPeriod && fullPeriod !== compactPeriod) || hasLogo) && (
                  <div
                    className={`mb-4 flex flex-wrap items-center justify-between gap-4 border-b border-white/[0.08] pb-4 transition-[transform,opacity] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
                      isExpanded
                        ? "translate-y-0 opacity-100 duration-550 delay-150"
                        : "translate-y-1.5 opacity-0 duration-200 delay-0"
                    }`}
                  >
                    {fullPeriod && fullPeriod !== compactPeriod && (
                      <p className="text-xs tabular-nums text-[#A3A3A3]">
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
                  <ul className="space-y-2.5 text-sm leading-[1.65] text-[#D4D4D4]">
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
                          className="shrink-0 text-[#737373]"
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
                    className={`mt-6 pt-1 transition-[transform,opacity] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none lg:hidden ${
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
                      className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg border border-white/16 bg-[#000000] px-5 text-sm font-medium text-[#FAFAFA] transition-colors duration-200 hover:border-white/38 hover:bg-white/[0.04] focus-visible:outline focus-visible:outline-1 focus-visible:outline-white focus-visible:outline-offset-2"
                    >
                      <ArrowLeft
                        aria-hidden="true"
                        strokeWidth={1.6}
                        className="h-4 w-4 shrink-0"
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

