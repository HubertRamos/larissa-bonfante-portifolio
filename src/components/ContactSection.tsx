import { useEffect, useRef, useState } from "react";
import { ArrowRight, Linkedin, Mail } from "lucide-react";
import { portfolioData } from "../data/portfolioData";
import {
  getCopyrightLine,
  hasConfiguredEmail,
  hasConfiguredUrl,
} from "../utils/portfolio";
import { AnimatedContent } from "./AnimatedContent";

function XLogoIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      className="h-[15px] w-[15px]"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.45-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117L17.083 19.77Z" />
    </svg>
  );
}

export function ContactSection() {
  const { contact, footer } = portfolioData;
  const [notice, setNotice] = useState<string | null>(null);
  const timerRef = useRef<number | null>(null);

  const emailConfigured = hasConfiguredEmail(contact.email);
  const linkedinSocial = contact.socials.find((s) => s.id === "linkedin");
  const xSocial = contact.socials.find((s) => s.id === "x");
  const linkedinConfigured = Boolean(
    linkedinSocial && hasConfiguredUrl(linkedinSocial)
  );
  const xConfigured = Boolean(xSocial && hasConfiguredUrl(xSocial));

  const copyrightText = getCopyrightLine(footer.name, footer.rightsText);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  const showPendingNotice = (label: string) => {
    setNotice(`${label} a definir em portfolioData.ts`);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      setNotice(null);
      timerRef.current = null;
    }, 3200);
  };

  const iconButtonBase =
    "inline-flex h-11 w-11 items-center justify-center rounded-lg border border-white/14 bg-[#070707] text-[#D4D4D4] transition-colors duration-200 hover:border-white/40 hover:bg-white/[0.06] hover:text-[#FAFAFA] focus-visible:outline focus-visible:outline-1 focus-visible:outline-white focus-visible:outline-offset-2";

  return (
    <section
      id="contato"
      className="px-6 py-24 md:px-12 md:py-32"
    >
      <AnimatedContent
        distance={48}
        duration={0.85}
        scale={0.985}
        threshold={0.15}
        className="mx-auto w-full max-w-[1200px] rounded-[20px] border border-white/[0.11] bg-[#000000] p-7 sm:p-10 md:p-12 lg:p-14"
      >
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-stretch lg:gap-12">
          {/* Left column: title, concise invitation, and primary/secondary actions */}
          <AnimatedContent
            distance={26}
            duration={0.75}
            delay={0.1}
            threshold={0.12}
            className="flex flex-col justify-center lg:col-span-7"
          >
            <h2 className="font-display text-[clamp(2.5rem,5.2vw,4.5rem)] leading-[0.98] font-normal tracking-[-0.02em] text-[#FAFAFA]">
              {contact.heading}
            </h2>

            <p className="mt-5 max-w-md text-sm leading-[1.68] text-[#A3A3A3] md:text-[15px]">
              {contact.lead}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              {emailConfigured ? (
                <a
                  href={`mailto:${contact.email}`}
                  className="inline-flex min-h-[46px] items-center justify-center gap-2.5 rounded-lg bg-[#FAFAFA] px-5 text-sm font-medium text-[#050505] transition-colors duration-200 hover:bg-[#E5E5E5] focus-visible:outline focus-visible:outline-1 focus-visible:outline-white focus-visible:outline-offset-2"
                >
                  <Mail className="h-4 w-4 shrink-0" strokeWidth={1.7} />
                  <span>Enviar e-mail</span>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => showPendingNotice("E-mail")}
                  className="inline-flex min-h-[46px] items-center justify-center gap-2.5 rounded-lg bg-[#FAFAFA] px-5 text-sm font-medium text-[#050505] transition-colors duration-200 hover:bg-[#E5E5E5] focus-visible:outline focus-visible:outline-1 focus-visible:outline-white focus-visible:outline-offset-2"
                >
                  <Mail className="h-4 w-4 shrink-0" strokeWidth={1.7} />
                  <span>Enviar e-mail</span>
                </button>
              )}

              <a
                href="#projetos"
                className="group inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg border border-white/16 bg-[#000000] px-5 text-sm font-medium text-[#FAFAFA] transition-colors duration-200 hover:border-white/38 hover:bg-white/[0.04] focus-visible:outline focus-visible:outline-1 focus-visible:outline-white focus-visible:outline-offset-2"
              >
                <span>Ver projetos</span>
                <ArrowRight
                  className="h-4 w-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5"
                  strokeWidth={1.6}
                />
              </a>
            </div>

            {notice && (
              <p
                role="status"
                aria-live="polite"
                className="mt-4 text-xs text-[#737373]"
              >
                {notice}
              </p>
            )}
          </AnimatedContent>

          {/* Right column: independent dark panel with centered icon squares and copyright */}
          <AnimatedContent
            distance={26}
            duration={0.75}
            delay={0.2}
            threshold={0.12}
            className="flex min-h-[220px] flex-col items-center justify-center gap-6 rounded-xl border border-white/[0.11] bg-[#050505] px-6 py-10 sm:min-h-[260px] lg:col-span-5 lg:min-h-[280px]"
          >
            <div className="flex items-center justify-center gap-3">
              {emailConfigured ? (
                <a
                  href={`mailto:${contact.email}`}
                  aria-label="Enviar e-mail"
                  className={iconButtonBase}
                >
                  <Mail className="h-[17px] w-[17px]" strokeWidth={1.6} />
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => showPendingNotice("E-mail")}
                  aria-label="E-mail (a definir)"
                  className={iconButtonBase}
                >
                  <Mail className="h-[17px] w-[17px]" strokeWidth={1.6} />
                </button>
              )}

              {linkedinConfigured && linkedinSocial ? (
                <a
                  href={linkedinSocial.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="LinkedIn"
                  className={iconButtonBase}
                >
                  <Linkedin className="h-[17px] w-[17px]" strokeWidth={1.6} />
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => showPendingNotice("LinkedIn")}
                  aria-label="LinkedIn (a definir)"
                  className={iconButtonBase}
                >
                  <Linkedin className="h-[17px] w-[17px]" strokeWidth={1.6} />
                </button>
              )}

              {xConfigured && xSocial ? (
                <a
                  href={xSocial.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="X (Twitter)"
                  className={iconButtonBase}
                >
                  <XLogoIcon />
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => showPendingNotice("X (Twitter)")}
                  aria-label="X (Twitter) (a definir)"
                  className={iconButtonBase}
                >
                  <XLogoIcon />
                </button>
              )}
            </div>

            <p className="text-center text-xs text-[#737373] tabular-nums">
              {copyrightText}
            </p>
          </AnimatedContent>
        </div>
      </AnimatedContent>
    </section>
  );
}
