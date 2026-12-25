import { portfolioData } from "../data/portfolioData";
import { ReflectiveCard } from "./ReflectiveCard";
import { AnimatedContent } from "./AnimatedContent";

export function AboutSection() {
  const { about, brand } = portfolioData;

  return (
    <section
      id="sobre"
      className="px-6 py-24 md:px-12 md:py-36"
    >
      <div className="mx-auto grid w-full max-w-[1360px] grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16 lg:items-stretch">
        {/* Left: Personal presentation text & quiet metadata */}
        <div className="flex flex-col justify-between gap-12 lg:col-span-7">
          <AnimatedContent distance={42} duration={0.8} threshold={0.18}>
            <h2 className="font-display text-[clamp(2.5rem,5vw,4rem)] leading-[1] font-normal tracking-[-0.02em] text-[#FAFAFA]">
              {about.heading}
            </h2>

            <p className="mt-10 max-w-2xl text-xl leading-[1.55] font-normal text-[#FAFAFA] md:text-2xl">
              {about.statement}
            </p>

            <p className="mt-6 max-w-lg text-sm leading-[1.7] text-[#737373]">
              {about.secondaryNote}
            </p>
          </AnimatedContent>

          <AnimatedContent distance={28} duration={0.75} delay={0.12} threshold={0.12}>
            <dl className="grid grid-cols-1 gap-6 border-t border-white/12 pt-8 sm:grid-cols-3">
              {about.metadata.map((item) => (
                <div key={item.label} className="flex flex-col gap-1.5">
                  <dt className="text-xs tracking-[0.08em] text-[#737373] uppercase">
                    {item.label}
                  </dt>
                  <dd className="text-sm font-medium text-[#FAFAFA]">
                    {item.value}
                  </dd>
                </div>
              ))}
            </dl>
          </AnimatedContent>
        </div>

        {/* Right: Interactive ReflectiveCard portrait (exact 9:16 ratio for full photo) */}
        {/*Deixa sem cor*/}
        <AnimatedContent
          distance={52}
          duration={0.85}
          delay={0.14}
          scale={0.97}
          threshold={0.15}
          className="flex items-center justify-center lg:col-span-5 lg:justify-end"
        >
          <ReflectiveCard
            imageSrc={about.portrait.image}
            imageAlt={about.portrait.alt}
            name={brand.name}
            role={brand.rolePlaceholder}
            badge={brand.headerWordmark}
            metalness={0.85}
            roughness={0.22}
            tiltAmplitude={10}
            grayscale={false}
            className="mx-auto aspect-[9/16] w-full max-w-[340px] sm:max-w-[360px] lg:mx-0 lg:max-w-[380px]"
          />
        </AnimatedContent>
      </div>
    </section>
  );
}
