/**
 * Modelo de dados de uma experiência profissional.
 * Apenas `id`, `company`, `role` e `startDate` são obrigatórios.
 * Todos os demais campos são opcionais e, quando omitidos ou vazios,
 * não deixam lacunas visuais nem molduras vazias.
 */
export interface ExperienceItem {
  /** Identificador único (ex: "atelie-nome-2024"). */
  id: string;
  /** Numeração automática ("01", "02", ...) gerada pela ordem da lista. */
  index: string;
  /** Nome da empresa, marca, ateliê ou estúdio. */
  company: string;
  /** Cargo ou função exercida. */
  role: string;
  /** Data de início exibida na timeline (ex: "2023", "Mar 2023"). */
  startDate: string;
  /** Data de término opcional (omitir quando for a experiência atual). */
  endDate?: string;
  /** Indica se é a atuação atual (exibe "Atual" quando `endDate` está vazio). */
  current?: boolean;
  /** Cidade, estado ou modalidade opcional (ex: "São Paulo, SP · Presencial"). */
  location?: string;
  /** Resumo curto da atuação e do contexto da função. */
  description?: string;
  /** Lista opcional de principais responsabilidades ou entregas. */
  responsibilities?: string[];
  /** Lista opcional de atividades desenvolvidas. */
  activities?: string[];
  /** Caminho ou URL pública HTTPS opcional da logo (exibida sem moldura). */
  logo?: string;
  /** Texto alternativo acessível da logo. */
  logoAlt?: string;
  /** Inverte cores da logo quando ela for escura sobre fundo escuro (padrão: false). */
  logoInvert?: boolean;
  /** Imagem editorial opcional exibida no quadro de preview ao lado da lista. */
  previewImage?: string;
  /** Texto alternativo acessível da imagem de preview. */
  previewAlt?: string;
}

/**
 * Formato simplificado para cadastrar novas experiências profissionais.
 * O campo `index` ("01", "02", ...) é gerado automaticamente pela ordem do array.
 */
export type ExperienceInput = Omit<ExperienceItem, "index">;

/**
 * Registro central de experiências profissionais.
 * Substitua os textos e imagens de modelo abaixo pelos dados reais da Larissa.
 */
const RAW_EXPERIENCES: ExperienceInput[] = [
  {
    id: "experiencia-template-01",
    company: "Nome do ateliê",
    role: "Estagiária de Design de Moda",
    startDate: "Jan 2022",
    endDate: "Dez 2022",
    location: "Cidade, UF · Presencial",
    description:
      "Apoio no desenvolvimento de coleções sazonais, da pesquisa de referências ao acompanhamento das peças-piloto.",
    responsibilities: [
      "Pesquisa de tecidos, aviamentos e cartela de cores.",
      "Organização de fichas técnicas e provas de modelagem.",
    ],
    activities: [
      "Montagem de painéis de referência visual.",
      "Acompanhamento de amostras junto a fornecedores.",
    ],
    logo: "/assets/experiencia/logo-exemplo.svg",
    logoAlt: "Logo de modelo",
    previewImage: "/src/assets/images/exp_atelier_fabric_1798568694883.jpg",
    previewAlt: "Amostras de tecidos em seda e lã sobre mesa de ateliê",
  },
  {
    id: "experiencia-template-02",
    company: "Nome do estúdio",
    role: "Assistente de Criação",
    startDate: "Fev 2023",
    endDate: "Nov 2023",
    location: "Cidade, UF · Híbrido",
    description:
      "Suporte direto à direção criativa na construção de identidade visual, styling e produção de lookbooks.",
    responsibilities: [
      "Acompanhamento do cronograma criativo das coleções.",
      "Preparação de peças e materiais para ensaios editoriais.",
    ],
    activities: [
      "Curadoria de texturas e acabamentos.",
    ],
    previewImage: "/src/assets/images/exp_studio_moodboard_1798568694549.jpg",
    previewAlt: "Croquis, tesoura de costura e linho em estúdio de criação",
  },
  {
    id: "experiencia-template-03",
    company: "Nome da marca",
    role: "Designer de Moda",
    startDate: "Jan 2024",
    endDate: "Dez 2024",
    location: "Cidade, UF · Remoto",
    description:
      "Concepção de peças autorais com foco em silhueta, caimento e coerência estética entre coleção e campanha.",
    responsibilities: [
      "Desenvolvimento de croquis e especificação técnica de peças.",
      "Acompanhamento de prototipagem e revisão de acabamento.",
    ],
    activities: [
      "Apresentação conceitual da coleção para equipe interna.",
    ],
    previewImage: "/src/assets/images/exp_garment_form_1798568695124.jpg",
    previewAlt: "Peça estruturada em moulage sobre manequim de costura",
  },
  {
    id: "experiencia-template-04",
    company: "Nome da marca ou estúdio",
    role: "Direção Criativa",
    startDate: "Jan 2025",
    current: true,
    location: "Cidade, UF · Híbrido",
    description:
      "Condução da direção estética e narrativa das coleções, integrando pesquisa, escolha de materiais e imagem de marca.",
    responsibilities: [
      "Definição de conceito, paleta e seleção de tecidos.",
      "Alinhamento entre criação, modelagem e styling.",
    ],
    activities: [
      "Aprovação final de peças-piloto e padrão de qualidade.",
      "Direção de ensaios editoriais e materiais de divulgação.",
    ],
    previewImage: "/src/assets/images/exp_creative_direction_1798568695810.jpg",
    previewAlt: "Composição em preto e branco com lã, organza e gola de alfaiataria",
  },
];

export const experienceList: ExperienceItem[] = RAW_EXPERIENCES.map(
  (item, idx) => ({
    ...item,
    index: String(idx + 1).padStart(2, "0"),
  })
);
