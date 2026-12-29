import {
  useCallback,
  useEffect,
  useRef,
  type CSSProperties,
} from "react";

export type LineSidebarFalloff = "linear" | "smooth" | "sharp";

export interface LineSidebarItem {
  id: string;
  label: string;
  meta?: string;
}

export interface LineSidebarProps {
  items: LineSidebarItem[];
  activeIndex: number;
  onSelect: (index: number) => void;
  /** Cor de destaque quando próximo do cursor ou ativo (padrão editorial: marfim #FAFAFA). */
  accentColor?: string;
  /** Cor base do texto em repouso. */
  textColor?: string;
  /** Cor base das linhas marcadoras em repouso. */
  markerColor?: string;
  /** Exibe numeração zero-padded (`01`, `02`, ...). */
  showIndex?: boolean;
  /** Exibe as linhas marcadoras laterais com resposta à proximidade. */
  showMarker?: boolean;
  /** Raio vertical de influência do cursor em pixels. */
  proximityRadius?: number;
  /** Deslocamento horizontal máximo em pixels na proximidade máxima. */
  maxShift?: number;
  /** Curva matemática de atenuação da proximidade. */
  falloff?: LineSidebarFalloff;
  className?: string;
  ariaLabel?: string;
}

function mapFalloff(raw: number, falloff: LineSidebarFalloff): number {
  const t = Math.max(0, Math.min(1, raw));
  if (falloff === "linear") return t;
  if (falloff === "sharp") return t * t * t;
  // smoothstep
  return t * t * (3 - 2 * t);
}

/**
 * Componente inspirado no **Line Sidebar** do React Bits:
 * lista de navegação vertical com linhas marcadoras, numeração `01..N`
 * e deslocamento suave por proximidade do cursor, integrado à seleção ativa
 * sincronizada pela rolagem da página.
 */
export function LineSidebar({
  items,
  activeIndex,
  onSelect,
  accentColor = "#FAFAFA",
  textColor = "#8E8E8E",
  markerColor = "rgba(255, 255, 255, 0.22)",
  showIndex = true,
  showMarker = true,
  proximityRadius = 110,
  maxShift = 22,
  falloff = "smooth",
  className = "",
  ariaLabel = "Navegação de experiências profissionais",
}: LineSidebarProps) {
  const containerRef = useRef<HTMLUListElement>(null);
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const pointerYRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);
  const reducedMotionRef = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    reducedMotionRef.current = mql.matches;
    const onChange = (event: MediaQueryListEvent) => {
      reducedMotionRef.current = event.matches;
    };
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  const applyProximity = useCallback(() => {
    rafRef.current = null;
    const pointerY = pointerYRef.current;

    itemRefs.current.forEach((el, idx) => {
      if (!el) return;
      const isActive = idx === activeIndex;

      if (reducedMotionRef.current) {
        el.style.setProperty("--ls-shift", "0px");
        el.style.setProperty("--ls-proximity", isActive ? "1" : "0");
        el.style.setProperty("--ls-marker-scale", isActive ? "1" : "0.42");
        return;
      }

      let prox = 0;
      if (pointerY !== null) {
        const rect = el.getBoundingClientRect();
        const centerY = rect.top + rect.height / 2;
        const dist = Math.abs(pointerY - centerY);
        if (dist < proximityRadius) {
          prox = mapFalloff(1 - dist / proximityRadius, falloff);
        }
      }

      const combined = Math.max(prox, isActive ? 0.65 : 0);
      const shiftPx = isActive
        ? Math.max(prox * maxShift, Math.round(maxShift * 0.42))
        : prox * maxShift;
      const markerScale = isActive
        ? Math.max(0.76, 0.36 + prox * 0.64)
        : 0.32 + prox * 0.68;

      el.style.setProperty("--ls-shift", `${shiftPx.toFixed(2)}px`);
      el.style.setProperty("--ls-proximity", combined.toFixed(3));
      el.style.setProperty("--ls-marker-scale", markerScale.toFixed(3));
    });
  }, [activeIndex, falloff, maxShift, proximityRadius]);

  const scheduleApply = useCallback(() => {
    if (rafRef.current !== null || typeof window === "undefined") return;
    rafRef.current = window.requestAnimationFrame(applyProximity);
  }, [applyProximity]);

  // Keep styles in sync whenever activeIndex changes from scroll or click
  useEffect(() => {
    scheduleApply();
  }, [activeIndex, items.length, scheduleApply]);

  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const handlePointerMove = useCallback(
    (event: React.PointerEvent<HTMLUListElement>) => {
      if (event.pointerType !== "mouse") return;
      pointerYRef.current = event.clientY;
      scheduleApply();
    },
    [scheduleApply]
  );

  const handlePointerLeave = useCallback(() => {
    pointerYRef.current = null;
    scheduleApply();
  }, [scheduleApply]);

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent<HTMLUListElement>) => {
      const count = items.length;
      if (count <= 1) return;
      if (event.key === "ArrowDown") {
        event.preventDefault();
        const next = Math.min(count - 1, activeIndex + 1);
        onSelect(next);
        itemRefs.current[next]?.focus({ preventScroll: true });
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        const prev = Math.max(0, activeIndex - 1);
        onSelect(prev);
        itemRefs.current[prev]?.focus({ preventScroll: true });
      }
    },
    [activeIndex, items.length, onSelect]
  );

  if (items.length === 0) return null;

  return (
    <nav aria-label={ariaLabel} className={className}>
      <ul
        ref={containerRef}
        role="list"
        onPointerMove={handlePointerMove}
        onPointerLeave={handlePointerLeave}
        onKeyDown={handleKeyDown}
        style={
          {
            "--ls-accent": accentColor,
            "--ls-text": textColor,
            "--ls-marker": markerColor,
          } as CSSProperties
        }
        className="flex flex-col gap-0.5 sm:gap-1"
      >
        {items.map((item, idx) => {
          const isActive = idx === activeIndex;
          const indexLabel = String(idx + 1).padStart(2, "0");

          return (
            <li key={item.id}>
              <button
                ref={(el) => {
                  itemRefs.current[idx] = el;
                }}
                type="button"
                data-testid={`line-sidebar-item-${idx}`}
                aria-current={isActive ? "step" : undefined}
                onClick={() => onSelect(idx)}
                style={
                  {
                    "--ls-shift": isActive ? "9px" : "0px",
                    "--ls-proximity": isActive ? "0.65" : "0",
                    "--ls-marker-scale": isActive ? "0.76" : "0.32",
                  } as CSSProperties
                }
                className="group relative flex min-h-[34px] w-full items-center gap-3 py-1.5 text-left transition-colors duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-1 focus-visible:outline-offset-4 focus-visible:outline-[#FAFAFA] sm:min-h-[42px] sm:gap-3.5 sm:py-2"
              >
                {/* Linha marcadora com resposta de proximidade */}
                {showMarker && (
                  <span
                    aria-hidden="true"
                    className="relative flex h-px w-8 shrink-0 items-center sm:w-10"
                  >
                    <span
                      className="block h-px w-full origin-left transition-[transform,background-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
                      style={{
                        transform: "scaleX(var(--ls-marker-scale, 0.32))",
                        backgroundColor: isActive
                          ? "var(--ls-accent)"
                          : "var(--ls-marker)",
                      }}
                    />
                    {/* Overlay de destaque suave por proximidade */}
                    <span
                      className="absolute inset-0 origin-left transition-[transform,opacity] duration-350 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none"
                      style={{
                        transform: "scaleX(var(--ls-marker-scale, 0.32))",
                        backgroundColor: "var(--ls-accent)",
                        opacity: "var(--ls-proximity, 0)",
                      }}
                    />
                  </span>
                )}

                {/* Conteúdo deslizante (índice + período/rótulo) */}
                <span
                  className="flex min-w-0 flex-1 items-baseline gap-2.5 transition-transform duration-450 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none will-change-transform sm:gap-3"
                  style={{
                    transform: "translate3d(var(--ls-shift, 0px), 0, 0)",
                  }}
                >
                  {showIndex && (
                    <span
                      className={`shrink-0 text-[11px] tabular-nums tracking-[0.14em] transition-colors duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                        isActive
                          ? "text-[#FAFAFA]"
                          : "text-[#7F7F7F] group-hover:text-[#D4D4D4]"
                      }`}
                    >
                      {indexLabel}
                    </span>
                  )}

                  <span
                    className={`truncate text-[13.5px] leading-[1.35] transition-colors duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:text-[14.5px] ${
                      isActive
                        ? "font-medium text-[#FAFAFA]"
                        : "text-[#9A9A9A] group-hover:text-[#E5E5E5]"
                    }`}
                  >
                    {item.label}
                  </span>

                  {item.meta && (
                    <span
                      className={`ml-auto hidden shrink-0 font-display text-[15px] leading-none lining-nums tabular-nums transition-colors duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] sm:inline ${
                        isActive
                          ? "text-[#E5E5E5]"
                          : "text-[#7A7A7A] group-hover:text-[#C8C8C8]"
                      }`}
                    >
                      {item.meta}
                    </span>
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
