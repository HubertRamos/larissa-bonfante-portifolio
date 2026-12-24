import { useState } from "react";
import { portfolioData } from "../data/portfolioData";

export function AboutSection() {
  const { about } = portfolioData;
  const [imageError, setImageError] = useState(false);
  const showImage = Boolean(about.portrait.image.trim()) && !imageError;

  return (
    <section
      id="sobre"
      className="px-6 py-24 md:px-12 md:py-36"
    >
      <div className="mx-auto grid w-full max-w-[1360px] grid-cols-1 gap-12 lg:grid-cols-12 lg:gap-16 lg:items-stretch">
        {/* Left: Personal presentation text & quiet metadata */}
        <div className="flex flex-col justify-between gap-12 lg:col-span-7">
          <div>
            <h2 className="font-display text-[clamp(2.5rem,5vw,4rem)] leading-[1] font-normal tracking-[-0.02em] text-[#FAFAFA]">
              {about.heading}
            </h2>

            <p className="mt-10 max-w-2xl text-xl leading-[1.55] font-normal text-[#FAFAFA] md:text-2xl">
              {about.statement}
            </p>

            <p className="mt-6 max-w-lg text-sm leading-[1.7] text-[#737373]">
              {about.secondaryNote}
            </p>
          </div>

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
        </div>

        {/* Right: Prepared 3:4 portrait frame */}
        <div className="lg:col-span-5">
          <div className="relative flex aspect-[3/4] w-full flex-col justify-between overflow-hidden border border-white/14 bg-[#0B0B0B] lg:h-full lg:aspect-auto lg:min-h-[480px]">
            {showImage ? (
              <img
                src={about.portrait.image}
                alt={about.portrait.alt}
                referrerPolicy="no-referrer"
                onError={() => setImageError(true)}
                className="h-full w-full object-cover grayscale contrast-[1.06]"
              />
            ) : (
              <>
                <div className="relative flex flex-1 items-center justify-center p-10">
                  <div className="prepared-frame-grid pointer-events-none absolute inset-0" />

                  {/* Subtle minimalist registration marks framing the photo area */}
                  <span className="pointer-events-none absolute top-5 left-5 h-4 w-4 border-t border-l border-white/30" />
                  <span className="pointer-events-none absolute top-5 right-5 h-4 w-4 border-t border-r border-white/30" />
                  <span className="pointer-events-none absolute bottom-5 left-5 h-4 w-4 border-b border-l border-white/30" />
                  <span className="pointer-events-none absolute bottom-5 right-5 h-4 w-4 border-b border-r border-white/30" />

                  <svg
                    viewBox="0 0 180 220"
                    className="relative z-10 h-44 w-36 text-white/24"
                    fill="none"
                    aria-hidden="true"
                  >
                    <circle cx="90" cy="84" r="36" stroke="currentColor" strokeWidth="1" />
                    <path
                      d="M34 200 C34 156, 58 134, 90 134 C122 134, 146 156, 146 200"
                      stroke="currentColor"
                      strokeWidth="1"
                    />
                    <line x1="90" y1="20" x2="90" y2="210" stroke="currentColor" strokeWidth="0.6" strokeDasharray="3 4" />
                    <line x1="18" y1="84" x2="162" y2="84" stroke="currentColor" strokeWidth="0.6" strokeDasharray="3 4" />
                  </svg>
                </div>

                <div className="relative z-10 flex items-center justify-between border-t border-white/10 bg-[#0B0B0B] px-6 py-4 text-xs text-[#A3A3A3]">
                  <span>{about.portrait.caption}</span>
                  <span className="tabular-nums text-[#737373]">
                    {about.portrait.ratioLabel}
                  </span>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
