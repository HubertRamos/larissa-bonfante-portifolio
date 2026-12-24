export type ProjectCategory = "Todos" | "Identidade" | "Editorial" | "Digital" | "Direção de Arte";

export type ProjectCategoryKey = Exclude<ProjectCategory, "Todos">;

export type FrameMotif = "monolith" | "horizon" | "aperture" | "column";

export interface PortfolioProject {
  id: string;
  index: string;
  title: string;
  category: ProjectCategoryKey;
  year: string;
  description: string;
  /**
   * Deixe vazio enquanto a imagem final do projeto não estiver pronta.
   * Ao preencher com um caminho local (ex: "/assets/projeto-01.jpg") ou URL válida,
   * o site exibirá automaticamente a imagem no lugar do espaço reservado.
   */
  image: string;
  imageAlt: string;
  aspectClass: "aspect-[16/10]" | "aspect-[4/5]" | "aspect-[4/3]" | "aspect-[3/4]";
  layoutSpan: "wide" | "standard";
  motif: FrameMotif;
}

export interface SocialLink {
  id: string;
  label: string;
  /**
   * Deixe vazio até que o endereço real da rede social seja definido.
   */
  href: string;
  handle: string;
}

export interface PortfolioContent {
  brand: {
    headerWordmark: string;
    name: string;
    rolePlaceholder: string;
  };
  navigation: Array<{
    label: string;
    href: string;
  }>;
  headerActionLabel: string;
  hero: {
    kicker: string;
    title: string;
    subtitle: string;
    primaryCta: string;
    primaryCtaHref: string;
    secondaryNote: string;
  };
  about: {
    heading: string;
    statement: string;
    secondaryNote: string;
    metadata: Array<{
      label: string;
      value: string;
    }>;
    portrait: {
      /**
       * Preencha com o caminho da fotografia quando disponível.
       */
      image: string;
      alt: string;
      caption: string;
      ratioLabel: string;
    };
  };
  projects: {
    heading: string;
    subtitle: string;
    filterCategories: ProjectCategory[];
    evaluatorTriggerLabel: string;
    items: PortfolioProject[];
  };
  contact: {
    heading: string;
    lead: string;
    emailLabel: string;
    /**
     * Preencha com o e-mail real quando estiver definido.
     */
    email: string;
    emailPlaceholderText: string;
    socialHeading: string;
    socials: SocialLink[];
  };
  footer: {
    name: string;
    rightsText: string;
    backToTopLabel: string;
  };
}

/**
 * Central de conteúdo editável do portfólio.
 * Altere textos, projetos, imagens e links apenas neste arquivo.
 */
export const portfolioData: PortfolioContent = {
  brand: {
    headerWordmark: "WINGS",
    name: "Larissa Bonfante",
    rolePlaceholder: "Portfólio · Primeira Versão",
  },
  navigation: [
    { label: "Início", href: "#inicio" },
    { label: "Sobre", href: "#sobre" },
    { label: "Projetos", href: "#projetos" },
    { label: "Contato", href: "#contato" },
  ],
  headerActionLabel: "Falar comigo",
  hero: {
    kicker: "Portfólio selecionado",
    title: "Larissa Bonfante",
    subtitle:
      "Frase curta de apresentação — espaço provisório para definir sua assinatura criativa, área de atuação e ponto de vista.",
    primaryCta: "Ver projetos",
    primaryCtaHref: "#projetos",
    secondaryNote: "Edição inicial · Preto e branco",
  },
  about: {
    heading: "Sobre",
    statement:
      "Espaço reservado para uma apresentação pessoal direta e autêntica. Em poucas linhas, este texto deve traduzir quem é Larissa Bonfante, sua trajetória e o que orienta seu trabalho.",
    secondaryNote:
      "Conteúdo provisório, estruturado para ser substituído facilmente em portfolioData.ts.",
    metadata: [
      { label: "Atuação", value: "A definir" },
      { label: "Localização", value: "A definir" },
      { label: "Disponibilidade", value: "A definir" },
    ],
    portrait: {
      image: "",
      alt: "Retrato de Larissa Bonfante",
      caption: "Área preparada para fotografia",
      ratioLabel: "Proporção 3:4",
    },
  },
  projects: {
    heading: "Projetos",
    subtitle:
      "Galeria preparada para receber imagens em destaque. Nenhuma obra real foi inventada nesta versão inicial.",
    filterCategories: [
      "Todos",
      "Identidade",
      "Editorial",
      "Digital",
      "Direção de Arte",
    ],
    evaluatorTriggerLabel: "Classificar brief",
    items: [
      {
        id: "espaco-projeto-01",
        index: "01",
        title: "Projeto 01 — A definir",
        category: "Identidade",
        year: "—",
        description:
          "Descrição curta do projeto, resumindo o contexto e o resultado visual em até duas linhas.",
        image: "",
        imageAlt: "Espaço reservado para a imagem do Projeto 01",
        aspectClass: "aspect-[16/10]",
        layoutSpan: "wide",
        motif: "monolith",
      },
      {
        id: "espaco-projeto-02",
        index: "02",
        title: "Projeto 02 — A definir",
        category: "Editorial",
        year: "—",
        description:
          "Espaço reservado para destacar uma publicação, catálogo ou estudo tipográfico.",
        image: "",
        imageAlt: "Espaço reservado para a imagem do Projeto 02",
        aspectClass: "aspect-[4/5]",
        layoutSpan: "standard",
        motif: "column",
      },
      {
        id: "espaco-projeto-03",
        index: "03",
        title: "Projeto 03 — A definir",
        category: "Digital",
        year: "—",
        description:
          "Espaço reservado para uma experiência digital, site ou interface minimalista.",
        image: "",
        imageAlt: "Espaço reservado para a imagem do Projeto 03",
        aspectClass: "aspect-[4/5]",
        layoutSpan: "standard",
        motif: "horizon",
      },
      {
        id: "espaco-projeto-04",
        index: "04",
        title: "Projeto 04 — A definir",
        category: "Direção de Arte",
        year: "—",
        description:
          "Espaço reservado para um ensaio fotográfico, campanha ou concepção estética.",
        image: "",
        imageAlt: "Espaço reservado para a imagem do Projeto 04",
        aspectClass: "aspect-[16/10]",
        layoutSpan: "wide",
        motif: "aperture",
      },
    ],
  },
  contact: {
    heading: "Vamos conversar",
    lead: "Aberta a novos projetos, colaborações e boas conversas. Entre em contato se tiver uma ideia ou oportunidade em mente.",
    emailLabel: "E-mail",
    email: "",
    emailPlaceholderText: "E-mail a definir em portfolioData.ts",
    socialHeading: "Redes sociais",
    socials: [
      { id: "linkedin", label: "LinkedIn", href: "", handle: "A definir" },
      { id: "x", label: "X", href: "", handle: "A definir" },
      { id: "instagram", label: "Instagram", href: "", handle: "A definir" },
      { id: "behance", label: "Behance", href: "", handle: "A definir" },
    ],
  },
  footer: {
    name: "Wings",
    rightsText: "Todos os direitos reservados.",
    backToTopLabel: "Voltar ao topo",
  },
};
