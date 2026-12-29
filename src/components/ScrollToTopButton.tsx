import { useCallback, useEffect, useRef, useState } from "react";
import { ArrowUp } from "lucide-react";
import {
  computePageScrollProgress,
  computeRingDashOffset,
} from "../utils/scrollProgress";

const RING_SIZE = 46;
const RING_STROKE = 1.35;
const RING_RADIUS = (RING_SIZE - RING_STROKE * 2) / 2;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
const SHOW_THRESHOLD_PX = 160;

/**
 * Botão minimalista de retorno ao topo com anel de progresso contínuo.
 * Atualiza o `strokeDashoffset` diretamente no DOM via `requestAnimationFrame`
 * para zero re-renders por pixel durante a rolagem.
 */
export function ScrollToTopButton() {
  const [visible, setVisible] = useState(false);
  const progressCircleRef = useRef<SVGCircleElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const visibleRef = useRef(false);

  useEffect(() => {
    if (typeof window === "undefined") return undefined;

    let rafId: number | null = null;

    const update = () => {
      rafId = null;
      const scrollY = window.scrollY || 0;
      const scrollHeight = document.documentElement.scrollHeight;
      const innerHeight = window.innerHeight;
      const progress = computePageScrollProgress(
        scrollY,
        scrollHeight,
        innerHeight
      );

      if (progressCircleRef.current) {
        const offset = computeRingDashOffset(progress, RING_CIRCUMFERENCE);
        progressCircleRef.current.style.strokeDashoffset = `${offset.toFixed(2)}`;
      }

      if (buttonRef.current) {
        buttonRef.current.setAttribute(
          "data-progress",
          String(Math.round(progress * 100))
        );
      }

      const shouldShow = scrollY > SHOW_THRESHOLD_PX;
      if (shouldShow !== visibleRef.current) {
        visibleRef.current = shouldShow;
        setVisible(shouldShow);
      }
    };

    const scheduleUpdate = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate, { passive: true });

    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(scheduleUpdate)
        : null;
    resizeObserver?.observe(document.documentElement);

    return () => {
      if (rafId !== null) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      resizeObserver?.disconnect();
    };
  }, []);

  const handleClick = useCallback(() => {
    if (typeof window === "undefined") return;
    const prefersReduced = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    window.scrollTo({
      top: 0,
      behavior: prefersReduced ? "auto" : "smooth",
    });
  }, []);

  return (
    <button
      ref={buttonRef}
      type="button"
      data-testid="scroll-to-top-button"
      data-progress="0"
      aria-label="Voltar ao topo"
      title="Voltar ao topo"
      aria-hidden={!visible || undefined}
      tabIndex={visible ? 0 : -1}
      onClick={handleClick}
      className={`group fixed right-5 bottom-[max(1.25rem,env(safe-area-inset-bottom))] z-40 flex h-[46px] w-[46px] items-center justify-center rounded-full bg-[#0A0A0A]/82 text-[#FAFAFA] backdrop-blur-md transition-[opacity,transform,background-color] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] hover:bg-[#141414]/92 focus-visible:outline-1 focus-visible:outline-offset-3 focus-visible:outline-[#FAFAFA] motion-reduce:transition-none sm:right-8 sm:mb-3 ${
        visible
          ? "translate-y-0 scale-100 opacity-100"
          : "pointer-events-none translate-y-3 scale-90 opacity-0"
      }`}
    >
      {/* Anel de progresso SVG (começa no topo em 12h) */}
      <svg
        aria-hidden="true"
        width={RING_SIZE}
        height={RING_SIZE}
        viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`}
        className="pointer-events-none absolute inset-0 -rotate-90"
      >
        <circle
          cx={RING_SIZE / 2}
          cy={RING_SIZE / 2}
          r={RING_RADIUS}
          fill="none"
          stroke="rgba(255, 255, 255, 0.14)"
          strokeWidth={RING_STROKE}
        />
        <circle
          ref={progressCircleRef}
          cx={RING_SIZE / 2}
          cy={RING_SIZE / 2}
          r={RING_RADIUS}
          fill="none"
          stroke="#FAFAFA"
          strokeWidth={RING_STROKE}
          strokeLinecap="round"
          strokeDasharray={RING_CIRCUMFERENCE}
          strokeDashoffset={RING_CIRCUMFERENCE}
          className="will-change-[stroke-dashoffset]"
        />
      </svg>

      <ArrowUp
        aria-hidden="true"
        strokeWidth={1.35}
        className="relative z-10 h-4 w-4 transition-transform duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:-translate-y-0.5 motion-reduce:transition-none"
      />
    </button>
  );
}
