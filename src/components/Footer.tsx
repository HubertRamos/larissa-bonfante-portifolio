import { portfolioData } from "../data/portfolioData";
import { getCopyrightLine } from "../utils/portfolio";
import { AnimatedContent } from "./AnimatedContent";

export function Footer() {
  const { footer } = portfolioData;
  const copyrightText = getCopyrightLine(footer.name, footer.rightsText);

  return (
    <footer className="px-6 py-10 md:px-12 md:py-12">
      <AnimatedContent
        distance={20}
        duration={0.65}
        threshold={0.05}
        className="mx-auto flex w-full max-w-[1360px] flex-col items-start gap-6 sm:flex-row sm:items-center"
      >
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:gap-4">
          <span className="font-display text-xl font-normal text-[#FAFAFA]">
            {footer.name}
          </span>
          <span className="hidden text-[#525252] sm:inline" aria-hidden="true">
            ·
          </span>
          <p className="text-xs text-[#737373] tabular-nums">{copyrightText}</p>
        </div>
      </AnimatedContent>
    </footer>
  );
}
