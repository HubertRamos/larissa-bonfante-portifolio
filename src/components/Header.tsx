import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { gsap } from "gsap";
import { Menu, X } from "lucide-react";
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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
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

  useEffect(() => {
    if (!visible && mobileMenuOpen) {
      setMobileMenuOpen(false);
    }
  }, [visible, mobileMenuOpen]);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileMenuOpen]);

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

          {/* Zone 2: Clean single-line navigation links */}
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

          {/* Zone 3: Single discreet action + mobile menu trigger */}
          <div className="flex items-center shrink-0">
            <a
              href="#contato"
              tabIndex={visible ? 0 : -1}
              className="hidden md:inline-flex items-center px-5 py-2.5 text-xs font-medium tracking-[0.06em] text-[#FAFAFA] border border-white/24 transition-colors duration-200 hover:bg-[#FAFAFA] hover:text-[#050505] whitespace-nowrap shrink-0"
            >
              {portfolioData.headerActionLabel}
            </a>

            <button
              type="button"
              tabIndex={visible ? 0 : -1}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-expanded={mobileMenuOpen}
              aria-controls="mobile-navigation"
              aria-label={mobileMenuOpen ? "Fechar menu de navegação" : "Abrir menu de navegação"}
              className="inline-flex h-11 w-11 items-center justify-center text-[#FAFAFA] md:hidden"
            >
              {mobileMenuOpen ? <X className="h-5 w-5" strokeWidth={1.5} /> : <Menu className="h-5 w-5" strokeWidth={1.5} />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile full-screen monochrome navigation overlay */}
      {visible && mobileMenuOpen && (
        <div
          id="mobile-navigation"
          role="dialog"
          aria-modal="true"
          aria-label="Menu de navegação"
          className="fixed inset-0 z-30 flex flex-col justify-between bg-[#050505] px-6 pt-28 pb-12 md:hidden"
        >
          <nav className="flex flex-col gap-6" aria-label="Links móveis">
            {portfolioData.navigation.map((item, idx) => (
              <a
                key={item.href}
                href={item.href}
                onClick={() => setMobileMenuOpen(false)}
                className="flex items-baseline justify-between border-b border-white/12 pb-5 text-[#FAFAFA] transition-opacity duration-200 hover:opacity-70"
              >
                <span className="font-display text-4xl font-normal tracking-[-0.01em]">
                  {item.label}
                </span>
                <span className="text-xs tabular-nums text-[#737373]">
                  0{idx + 1}
                </span>
              </a>
            ))}
          </nav>

          <div className="flex items-center justify-between text-xs text-[#737373]">
            <span>{portfolioData.brand.name}</span>
            <a
              href="#contato"
              onClick={() => setMobileMenuOpen(false)}
              className="text-[#FAFAFA] editorial-link"
            >
              {portfolioData.headerActionLabel}
            </a>
          </div>
        </div>
      )}
    </>
  );
}
