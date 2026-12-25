import { useLayoutEffect, useRef, type ReactNode } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger);
}

export interface AnimatedContentProps {
  children: ReactNode;
  /** Optional custom scroll container selector or element */
  container?: Element | string | null;
  /** Offset distance in pixels before settling into place */
  distance?: number;
  /** Axis of travel */
  direction?: "vertical" | "horizontal";
  /** Invert starting direction (e.g. from above or left) */
  reverse?: boolean;
  /** Animation duration in seconds */
  duration?: number;
  /** GSAP easing string */
  ease?: string;
  /** Starting opacity (0–1) */
  initialOpacity?: number;
  /** Toggle opacity animation */
  animateOpacity?: boolean;
  /** Starting scale */
  scale?: number;
  /** Starting rotation in degrees */
  rotate?: number;
  /** Starting blur in pixels */
  blur?: number;
  /** Portion of viewport (from bottom) triggering the scroll reveal (0–1) */
  threshold?: number;
  /** Delay before animation starts (seconds) */
  delay?: number;
  /** Trigger on mount (for above-the-fold hero content) or on scroll */
  trigger?: "scroll" | "mount";
  /** Play only once when entering viewport */
  once?: boolean;
  /** Optional callback fired when the entrance finishes */
  onComplete?: () => void;
  className?: string;
}

/**
 * React Bits AnimatedContent (GSAP + ScrollTrigger):
 * Smoothly slides, fades, scales, or unblurs content into place on scroll or mount.
 * Clears transform/filter on completion so 3D tilt cards, backdrop-blur, and dialogs stay unaffected.
 */
export function AnimatedContent({
  children,
  container,
  distance = 48,
  direction = "vertical",
  reverse = false,
  duration = 0.8,
  ease = "power3.out",
  initialOpacity = 0,
  animateOpacity = true,
  scale = 1,
  rotate = 0,
  blur = 0,
  threshold = 0.15,
  delay = 0,
  trigger = "scroll",
  once = true,
  onComplete,
  className = "",
}: AnimatedContentProps) {
  const ref = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || typeof window === "undefined") return undefined;

    const prefersReducedMotion = window.matchMedia?.(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion) {
      gsap.set(el, {
        clearProps: "transform,opacity,filter,visibility",
      });
      return undefined;
    }

    const axis = direction === "horizontal" ? "x" : "y";
    const offset = reverse ? -distance : distance;
    const startPct = Math.round((1 - Math.max(0, Math.min(0.95, threshold))) * 100);

    const scroller =
      typeof container === "string"
        ? document.querySelector(container) || undefined
        : container || undefined;

    const ctx = gsap.context(() => {
      const fromVars: gsap.TweenVars = {
        [axis]: offset,
        scale,
        rotation: rotate,
        opacity: animateOpacity ? initialOpacity : 1,
      };
      if (blur > 0) {
        fromVars.filter = `blur(${blur}px)`;
      }

      const toVars: gsap.TweenVars = {
        [axis]: 0,
        scale: 1,
        rotation: 0,
        opacity: 1,
        duration,
        delay,
        ease,
        clearProps: "transform,filter",
        onComplete,
      };
      if (blur > 0) {
        toVars.filter = "blur(0px)";
      }

      gsap.set(el, fromVars);

      if (trigger === "mount") {
        gsap.to(el, toVars);
        return;
      }

      const tl = gsap.timeline({
        paused: true,
      });
      tl.to(el, toVars);

      ScrollTrigger.create({
        trigger: el,
        scroller,
        start: `top ${startPct}%`,
        once,
        onEnter: () => tl.play(),
        onLeaveBack: once ? undefined : () => tl.reverse(),
      });
    }, ref);

    return () => {
      ctx.revert();
    };
  }, [
    container,
    distance,
    direction,
    reverse,
    duration,
    ease,
    initialOpacity,
    animateOpacity,
    scale,
    rotate,
    blur,
    threshold,
    delay,
    trigger,
    once,
    onComplete,
  ]);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}

export default AnimatedContent;
