import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Header } from "./components/Header";
import { StaggeredMenu } from "./components/StaggeredMenu";
import { Hero } from "./components/Hero";
import { AboutSection } from "./components/AboutSection";
import { ProjectsSection } from "./components/ProjectsSection";
import { ExperienceSection } from "./components/ExperienceSection";
import { EducationSection } from "./components/EducationSection";
import { ContactSection } from "./components/ContactSection";
import { Footer } from "./components/Footer";
import { Particles } from "./components/Particles";
import { ScrollToTopButton } from "./components/ScrollToTopButton";
import { portfolioData } from "./data/portfolioData";
import { hasConfiguredUrl } from "./utils/portfolio";

export default function App() {
  const [pastHero, setPastHero] = useState(false);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== "undefined" ? window.matchMedia("(max-width: 767px)").matches : false
  );
  const [headerMounted, setHeaderMounted] = useState(true);
  const [headerAnimateEnter, setHeaderAnimateEnter] = useState(false);
  const pastHeroRef = useRef(false);

  useEffect(() => {
    const mql = window.matchMedia("(max-width: 767px)");
    const onChange = (event: MediaQueryListEvent) => setIsMobile(event.matches);
    setIsMobile(mql.matches);
    mql.addEventListener("change", onChange);
    return () => mql.removeEventListener("change", onChange);
  }, []);

  const updateHeroState = useCallback((isPast: boolean) => {
    if (pastHeroRef.current === isPast) return;
    pastHeroRef.current = isPast;
    setPastHero(isPast);

    if (!isPast) {
      setHeaderAnimateEnter(true);
      setHeaderMounted(true);
    }
  }, []);

  const handleHeaderExited = useCallback(() => {
    if (pastHeroRef.current) {
      setHeaderMounted(false);
    }
  }, []);

  useEffect(() => {
    const heroEl = document.getElementById("inicio");
    if (!heroEl) return;

    const updateFromPosition = () => {
      const rect = heroEl.getBoundingClientRect();
      updateHeroState(rect.bottom <= 16);
    };

    updateFromPosition();

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (!entry) return;
        const rect = entry.boundingClientRect;
        updateHeroState(entry.intersectionRatio <= 0.02 && rect.top < 0);
      },
      {
        threshold: [0, 0.02, 0.1, 0.25, 0.5, 1],
      }
    );

    observer.observe(heroEl);
    window.addEventListener("resize", updateFromPosition, { passive: true });
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", updateFromPosition);
    };
  }, [updateHeroState]);

  const staggeredItems = useMemo(
    () =>
      portfolioData.navigation.map((item) => ({
        label: item.label,
        ariaLabel: `Ir para ${item.label}`,
        link: item.href,
      })),
    []
  );

  const configuredSocials = useMemo(
    () =>
      portfolioData.contact.socials
        .filter((social) => hasConfiguredUrl(social))
        .map((social) => ({
          label: social.label,
          link: social.href,
        })),
    []
  );

  return (
    <div className="min-h-screen bg-[#050505] text-[#FAFAFA]">
      {headerMounted && (
        <Header
          visible={!pastHero}
          animateEnter={headerAnimateEnter}
          onExited={handleHeaderExited}
        />
      )}

      <StaggeredMenu
        isFixed
        visible={pastHero || isMobile}
        showLogo={false}
        position="right"
        logoText={portfolioData.brand.headerWordmark}
        logoHref="#inicio"
        menuLabel="Menu"
        closeLabel="Fechar"
        items={staggeredItems}
        socialItems={configuredSocials}
        displaySocials={configuredSocials.length > 0}
        displayItemNumbering
        colors={["#141414", "#262626", "#404040"]}
        menuButtonColor="#FAFAFA"
        openMenuButtonColor="#FAFAFA"
        accentColor="#A3A3A3"
        changeMenuColorOnOpen={false}
        closeOnClickAway
      />

      <main>
        <Hero />

        {/* Background de teste (Particles) — aplicado apenas abaixo do Hero */}
        <div className="relative bg-[#050505]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-0 overflow-clip"
          >
            <div className="sticky top-0 h-screen w-full">
              <Particles
                particleCount={200}
                particleSpread={10}
                speed={0.14}
                particleColors={["#FFFFFF", "#D4D4D4", "#A3A3A3"]}
                moveParticlesOnHover
                particleHoverFactor={1.1}
                scrollParallax={0.45}
                alphaParticles
                particleBaseSize={95}
                sizeRandomness={1}
                cameraDistance={18}
                shape="circle"
                className="opacity-75"
              />
            </div>
            {/* Suaviza apenas a transição logo abaixo do Hero */}
            <div className="pointer-events-none absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-[#050505] to-transparent" />
          </div>

          <div className="relative z-10">
            <AboutSection />
            <ProjectsSection />
            <ExperienceSection />
            <EducationSection />
            <ContactSection />
            <Footer />
          </div>
        </div>
      </main>

      <ScrollToTopButton />
    </div>
  );
}
