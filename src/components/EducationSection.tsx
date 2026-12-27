import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { ArrowUpRight, Check, Copy, X } from "lucide-react";
import gsap from "gsap";
import { portfolioData } from "../data/portfolioData";
import { hasConfiguredUrl } from "../utils/portfolio";
import { AnimatedContent } from "./AnimatedContent";
import { ScrollStack, ScrollStackItem } from "./ScrollStack";
import { EducationCard } from "./EducationCard";

type ModalPhase = "closed" | "opening" | "open" | "closing";

interface RectGeometry {
  left: number;
  top: number;
  width: number;
  height: number;
  radius: number;
}

function hasText(value?: string): value is string {
  return Boolean(value && value.trim().length > 0);
}

function measureRect(el: HTMLElement | null | undefined): RectGeometry | null {
  if (!el) return null;
  const rect = el.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return null;
  const computedRadius = parseFloat(getComputedStyle(el).borderRadius) || 12;
  return {
    left: rect.left,
    top: rect.top,
    width: rect.width,
    height: rect.height,
    radius: computedRadius,
  };
}

function isRectVisible(rect: RectGeometry): boolean {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  return (
    rect.top + rect.height > 0 &&
    rect.top < vh &&
    rect.left + rect.width > 0 &&
    rect.left < vw
  );
}

export function EducationSection() {
  const { education } = portfolioData;
  const items = education.items;

  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const [copiedCode, setCopiedCode] = useState(false);

  const cardMapRef = useRef<Map<number, HTMLButtonElement>>(new Map());
  const mediaMapRef = useRef<Map<number, HTMLElement>>(new Map());
  const backdropRef = useRef<HTMLDivElement>(null);
  const shellRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const modalMediaRef = useRef<HTMLDivElement>(null);
  const ghostRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  const phaseRef = useRef<ModalPhase>("closed");
  const tlRef = useRef<gsap.core.Timeline | null>(null);
  const rafRef = useRef<number | null>(null);
  const sourceGeomRef = useRef<RectGeometry | null>(null);
  const bodyOverflowRef = useRef<string>("");
  const lastActiveIndexRef = useRef<number | null>(null);

  const activeItem =
    activeIndex !== null && items[activeIndex] ? items[activeIndex] : null;

  const registerCard = useCallback((index: number, el: HTMLButtonElement | null) => {
    if (el) {
      cardMapRef.current.set(index, el);
    } else {
      cardMapRef.current.delete(index);
    }
  }, []);

  const registerMedia = useCallback((index: number, el: HTMLElement | null) => {
    if (el) {
      mediaMapRef.current.set(index, el);
    } else {
      mediaMapRef.current.delete(index);
    }
  }, []);

  const hideGhost = useCallback(() => {
    if (ghostRef.current) {
      gsap.set(ghostRef.current, { display: "none", opacity: 0 });
    }
  }, []);

  const finishClose = useCallback(
    (focusIndex: number | null) => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
      tlRef.current?.kill();
      tlRef.current = null;

      hideGhost();
      document.body.style.overflow = bodyOverflowRef.current;
      phaseRef.current = "closed";
      lastActiveIndexRef.current = null;
      setCopiedCode(false);
      setActiveIndex(null);

      if (focusIndex !== null) {
        const trigger = cardMapRef.current.get(focusIndex);
        requestAnimationFrame(() => {
          trigger?.focus({ preventScroll: true });
        });
      }
    },
    [hideGhost]
  );

  const openItem = useCallback(
    (index: number, cardEl: HTMLButtonElement | null, mediaEl: HTMLElement | null) => {
      if (phaseRef.current === "closing") {
        tlRef.current?.kill();
        tlRef.current = null;
        hideGhost();
        phaseRef.current = "closed";
      }

      const sourceEl =
        mediaEl ??
        mediaMapRef.current.get(index) ??
        cardEl ??
        cardMapRef.current.get(index) ??
        null;

      sourceGeomRef.current = measureRect(sourceEl);
      lastActiveIndexRef.current = index;
      setCopiedCode(false);
      setActiveIndex(index);
    },
    [hideGhost]
  );

  const requestClose = useCallback(() => {
    if (activeIndex === null || phaseRef.current === "closing") return;
    const closingIndex = activeIndex;

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    if (prefersReducedMotion) {
      finishClose(closingIndex);
      return;
    }

    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    tlRef.current?.kill();
    tlRef.current = null;
    phaseRef.current = "closing";

    const backdropEl = backdropRef.current;
    const shellEl = shellRef.current;
    const contentEl = contentRef.current;
    const ghostEl = ghostRef.current;
    const liveMediaEl = modalMediaRef.current;

    const item = items[closingIndex];
    const hasImage = Boolean(item && hasText(item.image));
    const destEl =
      (hasImage ? mediaMapRef.current.get(closingIndex) : null) ??
      cardMapRef.current.get(closingIndex) ??
      null;
    const destGeom = measureRect(destEl);
    const startGeom = measureRect(hasImage ? liveMediaEl : shellEl);

    if (hasImage && ghostEl && startGeom && destGeom && isRectVisible(destGeom)) {
      const tl = gsap.timeline({
        onComplete: () => finishClose(closingIndex),
      });
      tlRef.current = tl;

      gsap.set(ghostEl, {
        display: "block",
        left: startGeom.left,
        top: startGeom.top,
        width: startGeom.width,
        height: startGeom.height,
        borderRadius: startGeom.radius,
        opacity: 1,
      });

      if (liveMediaEl) gsap.set(liveMediaEl, { opacity: 0 });
      if (contentEl) {
        tl.to(contentEl, { opacity: 0, y: 12, duration: 0.16, ease: "power2.in" }, 0);
      }
      if (shellEl) {
        tl.to(
          shellEl,
          { opacity: 0, scale: 0.96, duration: 0.22, ease: "power2.in" },
          0.02
        );
      }
      if (backdropEl) {
        tl.to(backdropEl, { opacity: 0, duration: 0.34, ease: "power2.inOut" }, 0.06);
      }
      tl.to(
        ghostEl,
        {
          left: destGeom.left,
          top: destGeom.top,
          width: destGeom.width,
          height: destGeom.height,
          borderRadius: destGeom.radius,
          duration: 0.42,
          ease: "power3.inOut",
        },
        0.04
      );
      tl.to(ghostEl, { opacity: 0, duration: 0.1, ease: "power1.out" }, 0.38);
      return;
    }

    // Fechamento suave caso o card de origem esteja fora da área visível ou sem imagem
    const tl = gsap.timeline({
      onComplete: () => finishClose(closingIndex),
    });
    tlRef.current = tl;

    if (shellEl) {
      tl.to(
        shellEl,
        { opacity: 0, scale: 0.94, y: 14, duration: 0.26, ease: "power2.in" },
        0
      );
    }
    if (backdropEl) {
      tl.to(backdropEl, { opacity: 0, duration: 0.26, ease: "power2.in" }, 0);
    }
  }, [activeIndex, finishClose, items]);

  // Animação FLIP de abertura sincronizada com o DOM recém-montado no portal
  useLayoutEffect(() => {
    if (!activeItem) return;

    if (phaseRef.current === "closed") {
      bodyOverflowRef.current = document.body.style.overflow;
      document.body.style.overflow = "hidden";
    }

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;

    const backdropEl = backdropRef.current;
    const shellEl = shellRef.current;
    const contentEl = contentRef.current;
    const ghostEl = ghostRef.current;
    const destMediaEl = modalMediaRef.current;
    const sourceGeom = sourceGeomRef.current;
    const hasImage = hasText(activeItem.image);

    if (prefersReducedMotion) {
      hideGhost();
      if (backdropEl) gsap.set(backdropEl, { opacity: 1 });
      if (shellEl) gsap.set(shellEl, { opacity: 1, scale: 1, y: 0 });
      if (contentEl) gsap.set(contentEl, { opacity: 1, y: 0 });
      if (destMediaEl) gsap.set(destMediaEl, { opacity: 1 });
      phaseRef.current = "open";
      closeButtonRef.current?.focus({ preventScroll: true });
      return;
    }

    phaseRef.current = "opening";

    if (backdropEl) gsap.set(backdropEl, { opacity: 0 });
    if (shellEl) gsap.set(shellEl, { opacity: 0, scale: 0.96, y: 16 });
    if (contentEl) gsap.set(contentEl, { opacity: 0, y: 14 });
    if (destMediaEl && hasImage && sourceGeom) gsap.set(destMediaEl, { opacity: 0 });

    rafRef.current = requestAnimationFrame(() => {
      rafRef.current = null;
      const destGeom = measureRect(hasImage ? destMediaEl : shellEl);

      const tl = gsap.timeline({
        onComplete: () => {
          hideGhost();
          if (destMediaEl) gsap.set(destMediaEl, { opacity: 1 });
          phaseRef.current = "open";
          closeButtonRef.current?.focus({ preventScroll: true });
        },
      });
      tlRef.current = tl;

      if (hasImage && ghostEl && sourceGeom && destGeom) {
        gsap.set(ghostEl, {
          display: "block",
          left: sourceGeom.left,
          top: sourceGeom.top,
          width: sourceGeom.width,
          height: sourceGeom.height,
          borderRadius: sourceGeom.radius,
          opacity: 1,
        });

        if (backdropEl) {
          tl.to(backdropEl, { opacity: 1, duration: 0.34, ease: "power2.out" }, 0);
        }
        tl.to(
          ghostEl,
          {
            left: destGeom.left,
            top: destGeom.top,
            width: destGeom.width,
            height: destGeom.height,
            borderRadius: destGeom.radius,
            duration: 0.5,
            ease: "power3.inOut",
          },
          0
        );
        if (shellEl) {
          tl.to(
            shellEl,
            { opacity: 1, scale: 1, y: 0, duration: 0.36, ease: "power3.out" },
            0.16
          );
        }
        if (destMediaEl) {
          tl.to(destMediaEl, { opacity: 1, duration: 0.14, ease: "power1.out" }, 0.44);
        }
        tl.to(ghostEl, { opacity: 0, duration: 0.12, ease: "power1.out" }, 0.48);
        if (contentEl) {
          tl.to(
            contentEl,
            { opacity: 1, y: 0, duration: 0.34, ease: "power2.out" },
            0.28
          );
        }
      } else {
        if (backdropEl) {
          tl.to(backdropEl, { opacity: 1, duration: 0.3, ease: "power2.out" }, 0);
        }
        if (shellEl) {
          tl.to(
            shellEl,
            { opacity: 1, scale: 1, y: 0, duration: 0.38, ease: "power3.out" },
            0.04
          );
        }
        if (contentEl) {
          tl.to(
            contentEl,
            { opacity: 1, y: 0, duration: 0.32, ease: "power2.out" },
            0.16
          );
        }
      }
    });

    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [activeItem, hideGhost]);

  // Atalho de teclado Escape
  useEffect(() => {
    if (!activeItem) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        requestClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeItem, requestClose]);

  // Garante liberação do scroll caso o componente seja desmontado com o modal aberto
  useEffect(() => {
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current);
      tlRef.current?.kill();
      if (lastActiveIndexRef.current !== null) {
        document.body.style.overflow = bodyOverflowRef.current;
      }
    };
  }, []);

  const handleCopyCode = useCallback(async (code: string) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      window.setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      setCopiedCode(false);
    }
  }, []);

  const activeHasImage = Boolean(activeItem && hasText(activeItem.image));
  const activeDescription = activeItem
    ? hasText(activeItem.detailedDescription)
      ? activeItem.detailedDescription
      : hasText(activeItem.shortDescription)
        ? activeItem.shortDescription
        : ""
    : "";
  const activeHasUrl = Boolean(
    activeItem && hasText(activeItem.url) && hasConfiguredUrl({ href: activeItem.url })
  );

  return (
    <section id="formacao" className="px-6 py-24 md:px-12 md:py-36">
      <div className="mx-auto w-full max-w-[1360px]">
        <AnimatedContent distance={42} duration={0.8} threshold={0.18}>
          <h2 className="font-display text-[clamp(2.5rem,5vw,4rem)] leading-[1] font-normal tracking-[-0.02em] text-[#FAFAFA]">
            {education.heading}
          </h2>
          {hasText(education.subtitle) && (
            <p className="mt-4 max-w-xl text-sm leading-[1.65] text-[#A3A3A3] md:text-base">
              {education.subtitle}
            </p>
          )}
        </AnimatedContent>

        {items.length === 0 ? (
          <div className="mt-14 border-t border-white/10 py-16 text-center text-sm text-[#737373]">
            Nenhuma formação ou certificação cadastrada ainda.
          </div>
        ) : (
          <div className="mt-12 md:mt-16">
            <ScrollStack
              useWindowScroll
              itemCount={items.length}
              itemDistance={72}
              itemStackDistance={22}
              itemScale={0.032}
              baseScale={0.88}
              stackPosition="14%"
              scaleEndPosition="8%"
              blurAmount={0}
            >
              {items.map((item, idx) => (
                <ScrollStackItem key={item.id}>
                  <EducationCard
                    item={item}
                    registerCard={(el) => registerCard(idx, el)}
                    registerMedia={(el) => registerMedia(idx, el)}
                    onSelect={(cardEl, mediaEl) => openItem(idx, cardEl, mediaEl)}
                  />
                </ScrollStackItem>
              ))}
            </ScrollStack>
          </div>
        )}
      </div>

      {/* Modal de detalhes com transição FLIP renderizado em portal */}
      {activeItem &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 sm:p-6 md:p-8"
            role="presentation"
          >
            <div
              ref={backdropRef}
              onClick={requestClose}
              aria-hidden="true"
              className="absolute inset-0 bg-[#050505]/92 backdrop-blur-md"
            />

            <div
              ref={shellRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="education-modal-title"
              className="relative z-10 flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-white/16 bg-[#080808] text-[#FAFAFA] shadow-[0_40px_120px_rgba(0,0,0,0.88)] will-change-[transform,opacity]"
            >
              {/* Cabeçalho do modal */}
              <div className="flex shrink-0 items-center justify-between gap-4 border-b border-white/12 bg-[#080808]/95 px-5 py-3.5 backdrop-blur-sm md:px-7 md:py-4">
                <div className="flex min-w-0 items-center gap-2 text-xs text-[#A3A3A3]">
                  <span className="tabular-nums">{activeItem.index}</span>
                  <span aria-hidden="true">·</span>
                  <span className="truncate">{activeItem.institution}</span>
                  {hasText(activeItem.date) && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="shrink-0 tabular-nums">{activeItem.date}</span>
                    </>
                  )}
                </div>

                <button
                  ref={closeButtonRef}
                  type="button"
                  onClick={requestClose}
                  aria-label="Fechar detalhes da formação"
                  className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-white/18 text-[#FAFAFA] transition-colors duration-200 hover:bg-[#FAFAFA] hover:text-[#050505]"
                >
                  <X className="h-4 w-4" strokeWidth={1.5} />
                </button>
              </div>

              {/* Conteúdo rolável do modal */}
              <div className="flex-1 overflow-y-auto overscroll-contain">
                <div className="flex flex-col gap-6 p-5 sm:p-6 md:gap-8 md:p-8">
                  {activeHasImage && (
                    <div
                      ref={modalMediaRef}
                      className="relative flex w-full items-center justify-center overflow-hidden rounded-xl border border-white/12 bg-[#050505] p-3 sm:p-5"
                    >
                      <img
                        src={activeItem.image}
                        alt={
                          hasText(activeItem.imageAlt)
                            ? activeItem.imageAlt
                            : `Certificado de ${activeItem.title} emitido por ${activeItem.institution}`
                        }
                        referrerPolicy="no-referrer"
                        className="block h-auto max-h-[62vh] w-full object-contain"
                      />
                    </div>
                  )}

                  <div ref={contentRef} className="grid gap-8 md:grid-cols-12">
                    <div className="md:col-span-7">
                      <h3
                        id="education-modal-title"
                        className="font-display text-[clamp(1.75rem,3vw,2.6rem)] leading-[1.1] font-normal tracking-[-0.02em] text-[#FAFAFA]"
                      >
                        {activeItem.title}
                      </h3>

                      <p className="mt-2.5 text-sm font-medium text-[#D4D4D4] md:text-base">
                        {activeItem.institution}
                      </p>

                      {activeDescription && (
                        <p className="mt-5 whitespace-pre-line text-sm leading-[1.75] text-[#A3A3A3] md:text-[15px]">
                          {activeDescription}
                        </p>
                      )}

                      {hasText(activeItem.additionalInfo) && (
                        <p className="mt-4 text-xs leading-[1.6] text-[#8F8F8F]">
                          {activeItem.additionalInfo}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-col gap-5 md:col-span-5 md:border-l md:border-white/10 md:pl-8">
                      {hasText(activeItem.date) && (
                        <div>
                          <span className="block text-[10px] tracking-[0.14em] text-[#8F8F8F] uppercase">
                            Data / Ano
                          </span>
                          <span className="mt-1 block text-sm tabular-nums text-[#FAFAFA]">
                            {activeItem.date}
                          </span>
                        </div>
                      )}

                      {hasText(activeItem.workload) && (
                        <div>
                          <span className="block text-[10px] tracking-[0.14em] text-[#8F8F8F] uppercase">
                            Carga horária
                          </span>
                          <span className="mt-1 block text-sm tabular-nums text-[#FAFAFA]">
                            {activeItem.workload}
                          </span>
                        </div>
                      )}

                      {hasText(activeItem.verificationCode) && (
                        <div>
                          <span className="block text-[10px] tracking-[0.14em] text-[#8F8F8F] uppercase">
                            Código de verificação
                          </span>
                          <div className="mt-1.5 flex items-center gap-2">
                            <code className="rounded border border-white/14 bg-[#050505] px-2.5 py-1 text-xs tracking-[0.04em] text-[#FAFAFA]">
                              {activeItem.verificationCode}
                            </code>
                            <button
                              type="button"
                              onClick={() =>
                                handleCopyCode(activeItem.verificationCode!)
                              }
                              aria-label="Copiar código de verificação"
                              className="inline-flex h-8 w-8 items-center justify-center rounded border border-white/16 text-[#D4D4D4] transition-colors duration-200 hover:bg-[#FAFAFA] hover:text-[#050505]"
                            >
                              {copiedCode ? (
                                <Check className="h-3.5 w-3.5" strokeWidth={1.6} />
                              ) : (
                                <Copy className="h-3.5 w-3.5" strokeWidth={1.6} />
                              )}
                            </button>
                          </div>
                        </div>
                      )}

                      {activeHasUrl && activeItem.url && (
                        <div className="pt-2">
                          <a
                            href={activeItem.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-ink-solid inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-xs font-medium tracking-[0.06em] uppercase transition-opacity duration-200 hover:opacity-88"
                          >
                            <span>
                              {hasText(activeItem.urlLabel)
                                ? activeItem.urlLabel
                                : "Verificar certificado"}
                            </span>
                            <ArrowUpRight className="h-3.5 w-3.5" strokeWidth={1.8} />
                          </a>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Camada FLIP voadora conectando a imagem do cartão ao modal */}
            {activeHasImage && (
              <div
                ref={ghostRef}
                aria-hidden="true"
                style={{ display: "none" }}
                className="pointer-events-none fixed z-[120] overflow-hidden rounded-lg border border-white/14 bg-[#050505] shadow-[0_32px_90px_rgba(0,0,0,0.82)] will-change-[left,top,width,height,border-radius,opacity]"
              >
                <img
                  src={activeItem.image}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-contain"
                />
              </div>
            )}
          </div>,
          document.body
        )}
    </section>
  );
}
