import { ChevronDown } from "lucide-react";
import { portfolioData } from "../data/portfolioData";
import { DriftWall } from "./DriftWall";
import StrokeText from "./StrokeText";

export function Hero() {
  const { hero } = portfolioData;

  return (
    <section
      id="inicio"
      className="relative grid min-h-dvh grid-rows-[minmax(4.5rem,1fr)_auto_minmax(4.5rem,1fr)] items-center justify-items-center overflow-hidden bg-[#050505] px-6 md:grid-rows-[minmax(5.5rem,1fr)_auto_minmax(5.5rem,1fr)] md:px-12"
    >
      {/* Endless 3D monochrome Drift Wall background */}
      <DriftWall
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
        <h1 className="w-full" aria-label={hero.title}>
          <StrokeText
            text={hero.title}
            strokeColor="#FAFAFA"
            fillColor="#FAFAFA"
            strokeWidth={1.4}
            drawDuration={1.4}
            fillDelay={0.45}
            stagger={0.18}
            ease="power1.inOut"
            trigger="mount"
            fillMode="wipe"
            wipeFrom="left"
            fontSize={176}
            fontWeight={400}
            fontFamily="'Cormorant Garamond', Georgia, 'Times New Roman', serif"
            letterSpacing={-5}
            hoverRedraw
          />
        </h1>

        <div className="animate-fade-rise animate-delay-2 mt-7 flex w-full max-w-2xl flex-col items-center gap-6 pt-6 md:mt-10 md:gap-8 md:pt-8">
          <p className="max-w-xl text-center text-base leading-[1.65] font-normal text-[#D4D4D4] md:text-lg">
            {hero.subtitle}
          </p>
        </div>
      </div>

      <div className="relative z-10 flex w-full flex-col items-center justify-center gap-2 self-end pt-6 pb-6 text-center text-xs text-[#A3A3A3] sm:flex-row sm:gap-6 md:pb-10">
        <a
          href="#sobre"
          aria-label="Rolar para explorar"
          className="inline-flex h-11 w-11 items-center justify-center text-[#A3A3A3] transition-all duration-200 hover:translate-y-0.5 hover:text-[#FAFAFA]"
        >
          <ChevronDown className="h-5 w-5" strokeWidth={1.25} aria-hidden="true" />
        </a>
      </div>
    </section>
  );
}
