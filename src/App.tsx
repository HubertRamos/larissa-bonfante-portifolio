import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Header } from "./components/Header";
import { StaggeredMenu } from "./components/StaggeredMenu";
import { Hero } from "./components/Hero";
import { AboutSection } from "./components/AboutSection";
import { ProjectsSection } from "./components/ProjectsSection";
import { ContactSection } from "./components/ContactSection";
import { Footer } from "./components/Footer";
import { portfolioData } from "./data/portfolioData";
import { hasConfiguredUrl } from "./utils/portfolio";

export default function App() {
  const [pastHero, setPastHero] = useState(false);
  const [headerMounted, setHeaderMounted] = useState(true);
  const [headerAnimateEnter, setHeaderAnimateEnter] = useState(false);
  const pastHeroRef = useRef(false);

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
        visible={pastHero}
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
        <AboutSection />
        <ProjectsSection />
        <ContactSection />
      </main>
      <Footer />
    </div>
  );
}
