import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { portfolioData } from "../data/portfolioData";

interface HeaderProps {
  visible?: boolean;
  animateEnter?: boolean;
  onExited?: () => void;
}

const EXIT_DURATION = 0.25;
const ENTER_DELAY = 0.25;
const ENTER_DURATION = 0.3;

const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export function Header({
  visible = true,
  animateEnter = false,
  onExited,
}: HeaderProps) {
  const [isScrolled, setIsScrolled] = useState(false);
  const headerRef = useRef<HTMLElement | null>(null);
  const tweenRef = useRef<gsap.core.Tween | null>(null);
  const onExitedRef = useRef(onExited);
  const hasMountedRef = useRef(false);

  useEffect(() => {
    onExitedRef.current = onExited;
  }, [onExited]);

  useEffect(() => {
    const onScroll = () => {
      setIsScrolled(window.scrollY > 24);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useLayoutEffect(() => {
    const el = headerRef.current;
    if (!el) return;

    tweenRef.current?.kill();
    const reduced = prefersReducedMotion();

    if (visible) {
      // First load at top of page: show immediately without flash
      if (!hasMountedRef.current && !animateEnter) {
        hasMountedRef.current = true;
        gsap.set(el, { autoAlpha: 1, y: 0 });
        return;
      }

      if (reduced) {
        hasMountedRef.current = true;
        gsap.set(el, { autoAlpha: 1, y: 0 });
        return;
      }

      // Fresh remount returning to top: start hidden slightly above, then fade/slide in
      if (!hasMountedRef.current) {
        hasMountedRef.current = true;
        gsap.set(el, { autoAlpha: 0, y: -12 });
      }

      tweenRef.current = gsap.to(el, {
        autoAlpha: 1,
        y: 0,
        delay: ENTER_DELAY,
        duration: ENTER_DURATION,
        ease: "power2.inOut",
      });
    } else {
      hasMountedRef.current = true;

      if (reduced) {
        gsap.set(el, { autoAlpha: 0, y: 0 });
        onExitedRef.current?.();
        return;
      }

      tweenRef.current = gsap.to(el, {
        autoAlpha: 0,
        y: -14,
        duration: EXIT_DURATION,
        ease: "power2.inOut",
        onComplete: () => {
          onExitedRef.current?.();
        },
      });
    }

    return () => {
      tweenRef.current?.kill();
    };
  }, [visible, animateEnter]);

  return (
    <>
      <header
        ref={headerRef}
        aria-hidden={!visible || undefined}
        className={`fixed top-0 left-0 right-0 z-40 transition-[background-color,border-color] duration-200 ease-out will-change-[transform,opacity] ${
          visible ? "pointer-events-auto" : "pointer-events-none"
        } ${
          isScrolled
            ? "bg-[#050505]/92 backdrop-blur-md border-b border-white/12"
            : "bg-transparent border-b border-transparent"
        }`}
      >
        <div className="mx-auto flex h-16 max-w-[1360px] items-center justify-between gap-8 px-6 md:h-20 md:px-12">
          {/* Zone 1: Single text wordmark */}
          <a
            href="#inicio"
            tabIndex={visible ? 0 : -1}
            className="text-sm font-semibold tracking-[0.28em] text-[#FAFAFA] whitespace-nowrap shrink-0 transition-opacity duration-200 hover:opacity-75"
          >
            {portfolioData.brand.headerWordmark}
          </a>

          {/* Zone 2: Clean single-line navigation links aligned flush right on desktop */}
          <nav
            aria-label="Navegação principal"
            className="hidden md:flex items-center gap-8 text-[13px] font-medium tracking-[0.04em] text-[#A3A3A3]"
          >
            {portfolioData.navigation.map((item) => (
              <a
                key={item.href}
                href={item.href}
                tabIndex={visible ? 0 : -1}
                className="editorial-link whitespace-nowrap shrink-0 transition-colors duration-200 hover:text-[#FAFAFA]"
              >
                {item.label}
              </a>
            ))}
          </nav>
        </div>
      </header>
    </>
  );
}
