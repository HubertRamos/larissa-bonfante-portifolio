import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

export interface ScrollStackItemProps {
  children: ReactNode;
  itemClassName?: string;
}

/**
 * Estrutura em duas camadas para zero tremulação (jitter-free):
 * - A camada externa (`.scroll-stack-card`) usa `position: sticky` nativo,
 *   executado diretamente na thread de composição do navegador.
 * - A camada interna (`.scroll-stack-card-inner`) recebe apenas `scale` suave
 *   e amortecido via GPU, sem nunca brigar com a posição de rolagem.
 */
export function ScrollStackItem({
  children,
  itemClassName = "",
}: ScrollStackItemProps) {
  return (
    <div className={`scroll-stack-card w-full ${itemClassName}`.trim()}>
      <div className="scroll-stack-card-inner origin-top will-change-transform">
        {children}
      </div>
    </div>
  );
}

export interface ScrollStackProps {
  children: ReactNode;
  className?: string;
  /** Espaçamento vertical (px) entre os cartões antes de empilharem. */
  itemDistance?: number;
  /** Redução de escala progressiva por cartão empilhado sobre o cartão atual. */
  itemScale?: number;
  /** Deslocamento vertical (px) visível entre cartões já empilhados. */
  itemStackDistance?: number;
  /** Posição vertical (ex: "14%" ou "110px") onde os cartões se fixam no viewport. */
  stackPosition?: string | number;
  /** Mantido por compatibilidade com a API do Scroll Stack. */
  scaleEndPosition?: string | number;
  /** Escala mínima permitida para os cartões mais ao fundo da pilha. */
  baseScale?: number;
  /** Rotação leve (graus) aplicada opcionalmente aos cartões cobertos. */
  rotationAmount?: number;
  /** Desfoque opcional (px) — padrão 0 para manter nitidez e máxima fluidez. */
  blurAmount?: number;
  /** Distância extra (px) mantendo a pilha completa fixa antes de seguir a rolagem. */
  holdDistance?: number;
  /** Usa a rolagem principal da janela (recomendado para seções de página). */
  useWindowScroll?: boolean;
  /** Quantidade de itens (facilita re-medição ao alterar a lista dinamicamente). */
  itemCount?: number;
  /** Callback acionado quando o último cartão atinge a posição de empilhamento. */
  onStackComplete?: () => void;
}

export interface ScrollStackTransformResult {
  translateY: number;
  scale: number;
  rotation: number;
  blur: number;
  pinned: boolean;
}

export function parseStackPosition(
  value: string | number,
  containerHeight: number
): number {
  if (typeof value === "number") {
    return Number.isFinite(value) ? value : 0;
  }
  const trimmed = value.trim();
  if (trimmed.endsWith("%")) {
    const percent = parseFloat(trimmed.slice(0, -1));
    return Number.isFinite(percent) ? (percent / 100) * containerHeight : 0;
  }
  const parsed = parseFloat(trimmed);
  return Number.isFinite(parsed) ? parsed : 0;
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export interface ComputeStackTransformParams {
  index: number;
  totalItems: number;
  scrollTop: number;
  cardTop: number;
  lastCardTop: number;
  containerHeight: number;
  itemStackDistance: number;
  itemScale: number;
  baseScale: number;
  stackPositionPx: number;
  scaleEndPositionPx: number;
  rotationAmount: number;
  blurAmount: number;
  holdDistancePx: number;
  cardTops?: number[];
}

/**
 * Função pura mantida para validação geométrica e testes unitários do Scroll Stack.
 */
export function computeScrollStackItemTransform(
  params: ComputeStackTransformParams
): ScrollStackTransformResult {
  const {
    index,
    totalItems,
    scrollTop,
    cardTop,
    lastCardTop,
    itemStackDistance,
    itemScale,
    baseScale,
    stackPositionPx,
    scaleEndPositionPx,
    rotationAmount,
    blurAmount,
    holdDistancePx,
    cardTops,
  } = params;

  if (totalItems <= 1) {
    return {
      translateY: 0,
      scale: 1,
      rotation: 0,
      blur: 0,
      pinned: false,
    };
  }

  const safeBaseScale = clamp(baseScale, 0.72, 1);
  const safeItemScale = Math.max(0, itemScale);
  const stackOffsetY = itemStackDistance * index;
  const pinStart = cardTop - stackPositionPx - stackOffsetY;

  const lastIndex = Math.max(0, totalItems - 1);
  const lastPinStart = lastCardTop - stackPositionPx - itemStackDistance * lastIndex;
  const pinEnd = lastPinStart + Math.max(0, holdDistancePx);

  let translateY = 0;
  let pinned = false;

  if (scrollTop >= pinStart && scrollTop <= pinEnd) {
    translateY = scrollTop - cardTop + stackPositionPx + stackOffsetY;
    pinned = true;
  } else if (scrollTop > pinEnd) {
    translateY = pinEnd - cardTop + stackPositionPx + stackOffsetY;
  }

  const cardsAbove = lastIndex - index;
  const targetScale = clamp(1 - cardsAbove * safeItemScale, safeBaseScale, 1);

  const scaleStart = pinStart;
  const scaleSpanBase =
    cardTops && cardTops.length > lastIndex
      ? Math.max(
          160,
          cardTops[lastIndex] - stackPositionPx - itemStackDistance * lastIndex - scaleStart
        )
      : Math.max(160, cardTop - scaleEndPositionPx - scaleStart);

  const scaleProgress =
    cardsAbove === 0 ? 0 : clamp((scrollTop - scaleStart) / Math.max(1, scaleSpanBase), 0, 1);

  const scale = 1 - scaleProgress * (1 - targetScale);

  const rotation =
    rotationAmount !== 0
      ? (index % 2 === 0 ? -1 : 1) * rotationAmount * scaleProgress * Math.min(1, cardsAbove)
      : 0;

  let coveredDepth = 0;
  if (blurAmount > 0 && cardTops && cardTops.length > index + 1) {
    for (let j = index + 1; j < cardTops.length; j++) {
      const nextPinStart = cardTops[j] - stackPositionPx - itemStackDistance * j;
      const enterWindow = Math.max(120, params.containerHeight * 0.35);
      coveredDepth += clamp((scrollTop - (nextPinStart - enterWindow)) / enterWindow, 0, 1);
    }
  } else if (blurAmount > 0 && cardsAbove > 0) {
    coveredDepth = scaleProgress * cardsAbove;
  }

  const blur = blurAmount > 0 ? Math.min(blurAmount * 3, coveredDepth * blurAmount) : 0;

  return {
    translateY: Number(translateY.toFixed(2)),
    scale: Number(scale.toFixed(4)),
    rotation: Number(rotation.toFixed(2)),
    blur: Number(blur.toFixed(2)),
    pinned,
  };
}

/**
 * Calcula a altura do espaçador final para permitir uma pausa breve com a pilha
 * completa antes de liberar o conjunto na rolagem natural.
 */
export function computeScrollStackSpacerHeight(
  totalItems: number,
  holdDistancePx: number
): number {
  if (totalItems <= 1) return 0;
  return Math.max(0, Math.round(holdDistancePx));
}

export function ScrollStack({
  children,
  className = "",
  itemDistance = 72,
  itemScale = 0.032,
  itemStackDistance = 22,
  stackPosition = "14%",
  baseScale = 0.88,
  rotationAmount = 0,
  blurAmount = 0,
  holdDistance,
  useWindowScroll = true,
  itemCount,
  onStackComplete,
}: ScrollStackProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const stackInnerRef = useRef<HTMLDivElement>(null);
  const wrappersRef = useRef<HTMLElement[]>([]);
  const innersRef = useRef<HTMLElement[]>([]);
  const currentScalesRef = useRef<number[]>([]);
  const targetScalesRef = useRef<number[]>([]);
  const currentRotationsRef = useRef<number[]>([]);
  const targetRotationsRef = useRef<number[]>([]);
  const currentBlursRef = useRef<number[]>([]);
  const targetBlursRef = useRef<number[]>([]);
  const rafRef = useRef<number | null>(null);
  const stackCompletedRef = useRef(false);
  const [spacerHeight, setSpacerHeight] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(() =>
    typeof window !== "undefined"
      ? window.matchMedia("(prefers-reduced-motion: reduce)").matches
      : false
  );

  useEffect(() => {
    const mql = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = (event: MediaQueryListEvent) => setReducedMotion(event.matches);
    setReducedMotion(mql.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  const getViewportMetrics = useCallback(() => {
    if (useWindowScroll) {
      return {
        containerTop: 0,
        containerHeight: window.innerHeight || 0,
      };
    }
    const scroller = containerRef.current;
    return {
      containerTop: scroller?.getBoundingClientRect().top ?? 0,
      containerHeight: scroller?.clientHeight ?? 0,
    };
  }, [useWindowScroll]);

  /**
   * Configura o empilhamento nativo por `position: sticky` diretamente nas camadas externas.
   * Zero `translateY` em JavaScript lutando contra a rolagem da janela.
   */
  const configureStickyCards = useCallback(() => {
    const inner = stackInnerRef.current;
    if (!inner) return;

    const wrappers = Array.from(
      inner.querySelectorAll<HTMLElement>(":scope > .scroll-stack-card")
    );
    const inners = wrappers.map(
      (wrapper) => wrapper.querySelector<HTMLElement>(":scope > .scroll-stack-card-inner") ?? wrapper
    );

    wrappersRef.current = wrappers;
    innersRef.current = inners;

    const total = wrappers.length;
    const { containerHeight } = getViewportMetrics();
    const stackTopBase = Math.round(parseStackPosition(stackPosition, containerHeight));
    const resolvedHold =
      total <= 1
        ? 0
        : holdDistance ?? Math.round(Math.min(140, Math.max(72, containerHeight * 0.14)));

    setSpacerHeight(computeScrollStackSpacerHeight(total, resolvedHold));

    for (let i = 0; i < total; i++) {
      const wrapper = wrappers[i];
      wrapper.style.zIndex = String(i + 1);
      wrapper.style.marginBottom = i < total - 1 ? `${itemDistance}px` : "0px";

      if (reducedMotion || total <= 1) {
        wrapper.style.position = "relative";
        wrapper.style.top = "";
      } else {
        wrapper.style.position = "sticky";
        wrapper.style.top = `${stackTopBase + i * itemStackDistance}px`;
      }

      if (currentScalesRef.current[i] === undefined) {
        currentScalesRef.current[i] = 1;
        targetScalesRef.current[i] = 1;
        currentRotationsRef.current[i] = 0;
        targetRotationsRef.current[i] = 0;
        currentBlursRef.current[i] = 0;
        targetBlursRef.current[i] = 0;
      }
    }
  }, [getViewportMetrics, holdDistance, itemDistance, itemStackDistance, reducedMotion, stackPosition]);

  /**
   * Calcula os alvos de escala/profundidade diretamente a partir da distância real
   * dos cartões subsequentes chegando às suas posições sticky.
   */
  const computeTargets = useCallback(() => {
    const wrappers = wrappersRef.current;
    const total = wrappers.length;
    if (total <= 1 || reducedMotion) return;

    const { containerTop, containerHeight } = getViewportMetrics();
    const stackTopBase = Math.round(parseStackPosition(stackPosition, containerHeight));
    const safeBaseScale = clamp(baseScale, 0.72, 1);
    const safeItemScale = Math.max(0, itemScale);

    // Lê as posições atuais em uma única passagem (evita layout thrashing)
    const rects = wrappers.map((el) => el.getBoundingClientRect());

    for (let i = 0; i < total; i++) {
      let coveredDepth = 0;

      for (let j = i + 1; j < total; j++) {
        const nextStickyTop = stackTopBase + j * itemStackDistance;
        const nextTopRelative = rects[j].top - containerTop;
        const approachRange = Math.max(220, rects[j].height * 0.85);
        const progress = clamp(
          (nextStickyTop + approachRange - nextTopRelative) / approachRange,
          0,
          1
        );
        coveredDepth += progress;
      }

      targetScalesRef.current[i] = clamp(
        1 - coveredDepth * safeItemScale,
        safeBaseScale,
        1
      );
      targetRotationsRef.current[i] =
        rotationAmount !== 0
          ? (i % 2 === 0 ? -1 : 1) * rotationAmount * Math.min(1, coveredDepth)
          : 0;
      targetBlursRef.current[i] =
        blurAmount > 0 ? Math.min(blurAmount * 3, coveredDepth * blurAmount) : 0;
    }

    if (onStackComplete && total > 1) {
      const lastStickyTop = stackTopBase + (total - 1) * itemStackDistance;
      const lastTopRelative = rects[total - 1].top - containerTop;
      const completed = lastTopRelative <= lastStickyTop + 2;
      if (completed && !stackCompletedRef.current) {
        stackCompletedRef.current = true;
        onStackComplete();
      } else if (!completed && stackCompletedRef.current) {
        stackCompletedRef.current = false;
      }
    }
  }, [
    baseScale,
    blurAmount,
    getViewportMetrics,
    itemScale,
    itemStackDistance,
    onStackComplete,
    reducedMotion,
    rotationAmount,
    stackPosition,
  ]);

  /**
   * Interpolação exponencial suave: garante movimento contínuo e sedoso
   * mesmo em rodas de mouse em degraus, encerrando o loop quando estabilizado.
   */
  const tickAnimation = useCallback(() => {
    const inners = innersRef.current;
    const total = inners.length;

    if (total <= 1 || reducedMotion) {
      for (let i = 0; i < total; i++) {
        inners[i].style.transform = "";
        inners[i].style.filter = "";
      }
      rafRef.current = null;
      return;
    }

    computeTargets();

    let allSettled = true;
    const damping = 0.22;

    for (let i = 0; i < total; i++) {
      const curScale = currentScalesRef.current[i] ?? 1;
      const tgtScale = targetScalesRef.current[i] ?? 1;
      const nextScale = curScale + (tgtScale - curScale) * damping;

      const curRot = currentRotationsRef.current[i] ?? 0;
      const tgtRot = targetRotationsRef.current[i] ?? 0;
      const nextRot = curRot + (tgtRot - curRot) * damping;

      const curBlur = currentBlursRef.current[i] ?? 0;
      const tgtBlur = targetBlursRef.current[i] ?? 0;
      const nextBlur = curBlur + (tgtBlur - curBlur) * damping;

      const settledScale = Math.abs(tgtScale - nextScale) < 0.0004;
      const settledRot = Math.abs(tgtRot - nextRot) < 0.01;
      const settledBlur = Math.abs(tgtBlur - nextBlur) < 0.02;

      const finalScale = settledScale ? tgtScale : nextScale;
      const finalRot = settledRot ? tgtRot : nextRot;
      const finalBlur = settledBlur ? tgtBlur : nextBlur;

      if (!settledScale || !settledRot || !settledBlur) {
        allSettled = false;
      }

      currentScalesRef.current[i] = finalScale;
      currentRotationsRef.current[i] = finalRot;
      currentBlursRef.current[i] = finalBlur;

      const inner = inners[i];
      if (!inner) continue;

      if (Math.abs(1 - finalScale) < 0.0004 && Math.abs(finalRot) < 0.01) {
        inner.style.transform = "";
      } else {
        const rotPart = Math.abs(finalRot) >= 0.01 ? ` rotate(${finalRot.toFixed(2)}deg)` : "";
        inner.style.transform = `scale3d(${finalScale.toFixed(4)}, ${finalScale.toFixed(4)}, 1)${rotPart}`;
      }

      if (finalBlur > 0.05) {
        inner.style.filter = `blur(${finalBlur.toFixed(2)}px)`;
      } else if (inner.style.filter) {
        inner.style.filter = "";
      }
    }

    if (!allSettled) {
      rafRef.current = requestAnimationFrame(tickAnimation);
    } else {
      rafRef.current = null;
    }
  }, [computeTargets, reducedMotion]);

  const scheduleTick = useCallback(() => {
    if (rafRef.current !== null) return;
    rafRef.current = requestAnimationFrame(tickAnimation);
  }, [tickAnimation]);

  useLayoutEffect(() => {
    configureStickyCards();
    computeTargets();
    // Aplica o estado inicial imediatamente sem animação atrasada
    const inners = innersRef.current;
    for (let i = 0; i < inners.length; i++) {
      if (reducedMotion || inners.length <= 1) {
        inners[i].style.transform = "";
        inners[i].style.filter = "";
        continue;
      }
      const s = targetScalesRef.current[i] ?? 1;
      const r = targetRotationsRef.current[i] ?? 0;
      const b = targetBlursRef.current[i] ?? 0;
      currentScalesRef.current[i] = s;
      currentRotationsRef.current[i] = r;
      currentBlursRef.current[i] = b;
      if (Math.abs(1 - s) < 0.0004 && Math.abs(r) < 0.01) {
        inners[i].style.transform = "";
      } else {
        const rotPart = Math.abs(r) >= 0.01 ? ` rotate(${r.toFixed(2)}deg)` : "";
        inners[i].style.transform = `scale3d(${s.toFixed(4)}, ${s.toFixed(4)}, 1)${rotPart}`;
      }
      inners[i].style.filter = b > 0.05 ? `blur(${b.toFixed(2)}px)` : "";
    }
  }, [computeTargets, configureStickyCards, itemCount, reducedMotion]);

  useEffect(() => {
    const handleResize = () => {
      configureStickyCards();
      scheduleTick();
    };

    const target: Window | HTMLElement | null = useWindowScroll
      ? window
      : containerRef.current;

    if (target) {
      target.addEventListener("scroll", scheduleTick, { passive: true });
    }
    window.addEventListener("resize", handleResize, { passive: true });

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      if (target) {
        target.removeEventListener("scroll", scheduleTick);
      }
      window.removeEventListener("resize", handleResize);
    };
  }, [configureStickyCards, itemCount, scheduleTick, useWindowScroll]);

  return (
    <div
      ref={containerRef}
      className={`relative w-full ${
        useWindowScroll ? "" : "h-full overflow-y-auto overscroll-contain"
      } ${className}`.trim()}
    >
      <div
        ref={stackInnerRef}
        className="scroll-stack-inner relative w-full"
      >
        {children}
        {spacerHeight > 0 && (
          <div
            aria-hidden="true"
            className="scroll-stack-end pointer-events-none w-full shrink-0"
            style={{ height: `${spacerHeight}px` }}
          />
        )}
      </div>
    </div>
  );
}
