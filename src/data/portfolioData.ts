import { projectsList } from "./projects";
import { educationList, type EducationItem } from "./education";
import { experienceList, type ExperienceItem } from "./experience";

export type ProjectCategory =
  | "Todos"
  | "Coleção"
  | "Identidade"
  | "Editorial"
  | "Digital"
  | "Direção de Arte";

export type ProjectCategoryKey = Exclude<ProjectCategory, "Todos">;

export type FrameMotif = "monolith" | "horizon" | "aperture" | "column";

export interface ProjectMediaItem {
  src: string;
  alt?: string;
  caption?: string;
  /**
   * Nome opcional do material/tecido (ex: "Crepe de alfaiataria", "Sarja").
   */
  materialName?: string;
  /**
   * Composição opcional do material (ex: "96% Poliéster · 4% Elastano").
   */
  composition?: string;
  /**
   * Observação opcional do material (ex: gramatura, caimento, acabamento).
   */
  details?: string;
}

export type ProjectMediaInput = string | ProjectMediaItem;

export interface ProjectColorSwatch {
  name: string;
  hex: string;
  pantone?: string;
}

export interface PortfolioProject {
  id: string;
  index: string;
  title: string;
  category: ProjectCategoryKey;
  year: string;
  /**
   * Texto base do projeto (mantido para compatibilidade).
   * Se `collectionDescription` for informado, ele será exibido no modal.
   */
  description: string;
  /**
   * Imagem principal exibida no card da seção Projetos.
   * Deixe vazio enquanto a imagem não estiver pronta.
   */
  image: string;
  imageAlt: string;
  /**
   * Imagem de capa opcional para o modal (se omitida, usa `image`).
   */
  cover?: string;
  /**
   * Nome opcional da coleção no modal (se omitido, usa `title`).
   */
  collectionName?: string;
  /**
   * Descrição editorial da coleção exibida no modal (se omitida, usa `description`).
   */
  collectionDescription?: string;
  /**
   * Imagens do resultado final (aceita 0, 1 ou várias imagens).
   * Cada item pode ser uma string (caminho/URL) ou `{ src, alt?, caption? }`.
   */
  finalImages?: ProjectMediaInput[];
  /**
   * Descrição opcional exibida logo abaixo das imagens do resultado final.
   */
  finalDescription?: string;
  /**
   * Imagens originais da paleta de cores (aceita 0, 1 ou várias imagens).
   */
  colorPaletteImages?: ProjectMediaInput[];
  /**
   * Amostras individuais de cor opcionais com nome, código HEX e Pantone opcional.
   */
  colorPalette?: ProjectColorSwatch[];
  /**
   * Imagens da cartela de materiais / tecidos / aviamentos (aceita 0, 1 ou várias imagens).
   */
  materialsImages?: ProjectMediaInput[];
  /**
   * Esboços, croquis e estudos do processo criativo (aceita 0, 1 ou várias imagens).
   */
  sketches?: ProjectMediaInput[];
  aspectClass: "aspect-[16/10]" | "aspect-[4/5]" | "aspect-[4/3]" | "aspect-[3/4]";
  layoutSpan: "wide" | "standard";
  motif: FrameMotif;
  /**
   * Link externo opcional para visualizar o projeto completo (ex: "https://...").
   */
  url?: string;
  /**
   * Rótulo opcional do botão/link do projeto.
   */
  urlLabel?: string;
  /**
   * Define se a imagem do card/capa será exibida em preto e branco (padrão: true).
   * Use `false` para preservar as cores originais da foto.
   */
  grayscale?: boolean;
  /**
   * Define se as galerias editoriais internas (resultado final, paleta, materiais,
   * esboços) serão exibidas em preto e branco (padrão: false para preservar cores
   * e texturas reais).
   */
  editorialGrayscale?: boolean;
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
  experience: {
    heading: string;
    subtitle: string;
    items: ExperienceItem[];
  };
  education: {
    heading: string;
    subtitle: string;
    items: EducationItem[];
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
    { label: "Experiência", href: "#experiencia" },
    { label: "Formação", href: "#formacao" },
    { label: "Contato", href: "#contato" },
  ],
  headerActionLabel: "Falar comigo",
  hero: {
    kicker: "Design de Moda · Direção Criativa",
    title: "Larissa Bonfante",
    subtitle:
      "Criação de coleções, pesquisa de materiais e narrativa visual com olhar autoral e rigor no detalhe.",
    primaryCta: "Ver projetos",
    primaryCtaHref: "#projetos",
    secondaryNote: "Portfólio selecionado · Edição editorial",
  },
  about: {
    heading: "Um pouco sobre mim",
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
      image: "/assets/aistudio/Larissa_15083d2d.jpeg",
      alt: "Retrato de Larissa Bonfante",
      caption: "Área preparada para fotografia",
      ratioLabel: "Proporção 3:4",
    },
  },
  projects: {
    heading: "Meus projetos",
    subtitle: "Seleção de coleções e projetos autorais.",
    filterCategories: [
      "Todos",
      "Coleção",
      "Identidade",
      "Editorial",
      "Digital",
      "Direção de Arte",
    ],
    evaluatorTriggerLabel: "Classificar brief",
    items: projectsList,
  },
  experience: {
    heading: "Minha trajetória",
    subtitle:
      "Atuação, responsabilidades e projetos que marcaram cada etapa da trajetória.",
    items: experienceList,
  },
  education: {
    heading: "Minha formação",
    subtitle: "Trajetória acadêmica, cursos e certificações selecionados.",
    items: educationList,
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
