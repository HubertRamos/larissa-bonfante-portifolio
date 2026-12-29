import { useEffect, useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";
import { portfolioData, type ProjectMediaInput } from "../data/portfolioData";
import { DriftWall, type DriftWallItem } from "./DriftWall";
import StrokeText from "./StrokeText";
import { AnimatedContent } from "./AnimatedContent";

function extractMediaSrc(entry: ProjectMediaInput): string {
  return typeof entry === "string" ? entry.trim() : entry.src.trim();
}

/**
 * Coleta automaticamente apenas as fotografias reais dos projetos
 * (capas, resultados finais e tecidos/materiais), ignorando a foto
 * da seção Sobre, desenhos/esboços e pranchas gráficas.
 */
function collectPortfolioPhotos(): DriftWallItem[] {
  const seen = new Set<string>();
  const collected: DriftWallItem[] = [];

  const pushUnique = (
    rawSrc: string | undefined,
    id: string,
    objectPosition?: string
  ) => {
    const src = rawSrc?.trim();
    if (!src || seen.has(src)) return;
    seen.add(src);
    collected.push({
      id,
      src,
      alt: "",
      objectPosition,
    });
  };

  portfolioData.projects.items.forEach((project) => {
    pushUnique(project.image, `${project.id}-image`, "50% 50%");
    pushUnique(project.cover, `${project.id}-cover`, "50% 50%");

    project.finalImages?.forEach((entry, index) => {
      pushUnique(
        extractMediaSrc(entry),
        `${project.id}-final-${index}`,
        "50% 22%"
      );
    });

    project.materialsImages?.forEach((entry, index) => {
      pushUnique(
        extractMediaSrc(entry),
        `${project.id}-material-${index}`,
        "50% 50%"
      );
    });
  });

  return collected;
}

/**
 * Ajuste aqui a velocidade da animação de escrita do título.
 * Valores menores = animação mais rápida.
 */
const STROKE_ANIMATION = {
  // Desktop e tablet (1 linha)
  desktop: {
    drawDuration: 0.95, // Duração do traço de cada letra (em segundos)
    stagger: 0.075,     // Intervalo entre o início de cada letra
    fillDelay: 0.35,    // Atraso para iniciar o preenchimento
    ease: "power1.inOut",
  },
  // Mobile (2 linhas simultâneas)
  mobile: {
    drawDuration: 0.9,  // Duração do traço de cada letra (em segundos)
    stagger: 0.08,      // Intervalo entre o início de cada letra
    fillDelay: 0.2,     // Atraso para iniciar o preenchimento
    ease: "power1.inOut",
  },
};

const SHARED_STROKE_PROPS = {
  strokeColor: "#FAFAFA",
  fillColor: "#FAFAFA",
  trigger: "mount" as const,
  fillMode: "wipe" as const,
  wipeFrom: "left" as const,
  fontWeight: 400,
  fontFamily: "'Cormorant Garamond', Georgia, 'Times New Roman', serif",
  hoverRedraw: true,
};

export function Hero() {
  const { hero } = portfolioData;
  const heroPhotos = useMemo(() => collectPortfolioPhotos(), []);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia("(max-width: 639px)").matches : false
  );

  useEffect(() => {
    const mediaQuery = window.matchMedia("(max-width: 639px)");
    const handleChange = (event: MediaQueryListEvent) => setIsMobile(event.matches);

    setIsMobile(mediaQuery.matches);
    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, []);

  const titleParts = hero.title.trim().split(/\s+/);
  const firstLine = titleParts[0] ?? hero.title;
  const secondLine = titleParts.slice(1).join(" ");

  return (
    <section
      id="inicio"
      className="relative grid min-h-dvh grid-rows-[minmax(4.5rem,1fr)_auto_minmax(4.5rem,1fr)] items-center justify-items-center overflow-hidden bg-[#050505] px-6 md:grid-rows-[minmax(5.5rem,1fr)_auto_minmax(5.5rem,1fr)] md:px-12"
    >
      {/* Endless 3D monochrome Drift Wall populated automatically with real portfolio photos */}
      <DriftWall
        items={heroPhotos}
        randomize
        columns={6}
        tileWidth={250}
        tileHeight={166}
        gap={20}
        radius={12}
        tilt={14}
        turn={-16}
        roll={-7}
        perspective={1100}
        depth={120}
        speed={42}
        variance={0.28}
        parallax={4}
        dim={0.76}
        fade
        overlayColor="#050505"
      />

      {/* Symmetrical dark scrim to protect centered foreground typography contrast */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[#050505]/45"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#050505]/68 via-transparent to-[#050505]/82"
      />

      {/* Symmetric top track keeps the center composition mathematically centered below the Header */}
      <div aria-hidden="true" className="w-full" />

      <div className="relative z-10 mx-auto flex w-full max-w-[960px] flex-col items-center justify-center py-6 text-center md:py-10">
        {hero.kicker && (
          <AnimatedContent
            trigger="mount"
            distance={14}
            duration={0.65}
            delay={0.12}
            className="mb-3 md:mb-4"
          >
            <p className="text-[11px] font-normal tracking-[0.24em] text-[#C4C4C4] uppercase [text-shadow:0_2px_18px_rgba(0,0,0,0.85)] md:text-xs">
              {hero.kicker}
            </p>
          </AnimatedContent>
        )}

        <h1 className="w-full" aria-label={hero.title}>
          {isMobile && secondLine ? (
            <div className="mx-auto flex w-full max-w-[340px] flex-col items-center">
              <div className="w-full">
                <StrokeText
                  {...SHARED_STROKE_PROPS}
                  {...STROKE_ANIMATION.mobile}
                  text={firstLine}
                  strokeWidth={1.35}
                  fontSize={132}
                  letterSpacing={-3}
                />
              </div>
              <div className="-mt-[13%] w-[82%]">
                <StrokeText
                  {...SHARED_STROKE_PROPS}
                  {...STROKE_ANIMATION.mobile}
                  text={secondLine}
                  strokeWidth={1.25}
                  fontSize={96}
                  letterSpacing={-2.5}
                />
              </div>
            </div>
          ) : (
            <StrokeText
              {...SHARED_STROKE_PROPS}
              {...STROKE_ANIMATION.desktop}
              text={hero.title}
              strokeWidth={1.4}
              fontSize={176}
              letterSpacing={-5}
            />
          )}
        </h1>

        <AnimatedContent
          trigger="mount"
          distance={22}
          duration={0.75}
          delay={0.32}
          className="mt-3 flex w-full max-w-2xl flex-col items-center gap-6 pt-2 md:mt-7 md:gap-8 md:pt-4"
        >
          <p className="max-w-[44ch] text-balance text-center text-[15px] leading-[1.68] font-normal text-[#DADADA] [text-shadow:0_2px_20px_rgba(0,0,0,0.85)] md:text-[17px]">
            {hero.subtitle}
          </p>
        </AnimatedContent>
      </div>

      <AnimatedContent
        trigger="mount"
        distance={16}
        duration={0.65}
        delay={0.5}
        className="relative z-10 flex w-full flex-col items-center justify-center gap-2 self-end pt-6 pb-6 text-center text-xs text-[#A3A3A3] sm:flex-row sm:gap-6 md:pb-10"
      >
        <a
          href="#sobre"
          aria-label="Rolar para explorar"
          className="inline-flex h-11 w-11 items-center justify-center text-[#A3A3A3] transition-all duration-200 hover:translate-y-0.5 hover:text-[#FAFAFA]"
        >
          <ChevronDown className="h-5 w-5" strokeWidth={1.25} aria-hidden="true" />
        </a>
      </AnimatedContent>
    </section>
  );
}
