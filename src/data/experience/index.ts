/**
 * Modelo de dados de uma experiência profissional.
 * Apenas `id`, `company`, `role` e `startDate` são obrigatórios.
 * Todos os demais campos são opcionais e, quando omitidos ou vazios,
 * não deixam lacunas visuais nem elementos quebrados nos painéis.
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
  /** Data de início exibida na timeline e no painel (ex: "2023", "Mar 2023"). */
  startDate: string;
  /** Data de término opcional (omitir quando for a experiência atual). */
  endDate?: string;
  /** Indica se é a atuação atual (exibe "Atual" quando `endDate` está vazio). */
  current?: boolean;
  /** Cidade, estado ou modalidade opcional (ex: "São Paulo, SP · Presencial"). */
  location?: string;
  /** Descrição editorial das atividades e do contexto da função. */
  description?: string;
  /** Lista opcional de principais responsabilidades ou entregas. */
  responsibilities?: string[];
  /** Lista opcional de atividades desenvolvidas. */
  activities?: string[];
  /** Caminho ou URL pública HTTPS opcional da logo da empresa/marca (exibida dinamicamente). */
  logo?: string;
  /** Texto alternativo acessível da logo. */
  logoAlt?: string;
  /** Inverte cores da logo quando ela for escura sobre fundo escuro (padrão: false). */
  logoInvert?: boolean;
}

/**
 * Formato simplificado para cadastrar novas experiências profissionais.
 * O campo `index` ("01", "02", ...) é gerado automaticamente pela ordem do array.
 */
export type ExperienceInput = Omit<ExperienceItem, "index">;

/**
 * Registro central de experiências profissionais.
 *
 * Como adicionar uma nova experiência:
 * 1. (Opcional) Salve a logo em `public/assets/experiencia/...` ou use URL HTTPS pública.
 * 2. Adicione um objeto ao array `RAW_EXPERIENCES` abaixo na ordem desejada.
 *
 * Exemplo de estrutura (não ativo):
 *
 * {
 *   id: "nome-da-empresa-2024",
 *   company: "Nome da empresa ou ateliê",
 *   role: "Cargo ou função",
 *   startDate: "Jan 2024",
 *   endDate: "Dez 2024", // ou omita e use `current: true`
 *   current: false,
 *   location: "São Paulo, SP",
 *   description: "Resumo claro sobre a atuação e o contexto criativo.",
 *   responsibilities: [
 *     "Primeira responsabilidade relevante.",
 *   ],
 *   activities: [
 *     "Atividade desenvolvida no dia a dia.",
 *   ],
 *   logo: "/assets/experiencia/logo-empresa.svg",
 *   logoAlt: "Logo da empresa",
 *   logoInvert: false,
 * }
 *
 * A seção suporta dinamicamente qualquer quantidade de experiências (0, 1, 2, 3, N),
 * com ou sem logo.
 */
const RAW_EXPERIENCES: ExperienceInput[] = [
  {
    id: "exemplo-experiencia-01",
    company: "Ateliê Exemplo 01",
    role: "Estagiária de Design de Moda",
    startDate: "Jan 2022",
    endDate: "Dez 2022",
    location: "Local de exemplo · Presencial",
    description:
      "Registro demonstrativo com logo dinâmica e conteúdo estendido para testar o bloqueio de scroll: por padrão o scroll move a página; clique no card para selecioná-lo e rolar o conteúdo interno.",
    responsibilities: [
      "Apoio em pesquisa de tendências, tecidos e aviamentos.",
      "Organização de fichas técnicas e provas de modelagem.",
      "Acompanhamento de fornecedores e controle de amostras.",
      "Revisão de acabamentos e detalhamento de peças-piloto.",
    ],
    activities: [
      "Desenvolvimento de painéis de referência visual.",
      "Documentação fotográfica de protótipos e variações.",
      "Suporte na montagem de apresentações sazonais.",
      "Catalogação de materiais e especificações técnicas.",
    ],
    logo: "/assets/experiencia/logo-exemplo.svg",
    logoAlt: "Logo demonstrativa de Ateliê Exemplo 01",
  },
  {
    id: "exemplo-experiencia-02",
    company: "Estúdio Exemplo 02",
    role: "Assistente de Criação",
    startDate: "Fev 2023",
    endDate: "Nov 2023",
    location: "Local de exemplo · Híbrido",
    description:
      "Registro demonstrativo sem logo para validar que o espaço se adapta dinamicamente sem deixar lacunas ou molduras vazias.",
    responsibilities: [
      "Acompanhamento de desenvolvimento de coleções.",
      "Suporte em direção criativa e preparação de lookbooks.",
    ],
    activities: [
      "Curadoria de paleta de cores e cartela de materiais.",
    ],
  },
  {
    id: "exemplo-experiencia-03",
    company: "Marca Exemplo 03",
    role: "Designer de Moda",
    startDate: "Jan 2024",
    endDate: "Dez 2024",
    location: "Local de exemplo · Remoto",
    description:
      "Registro demonstrativo para testar a janela dinâmica no mobile (sempre mostrando o card ativo e no máximo 2 faixas fechadas na tela).",
    responsibilities: [
      "Conceito criativo e desenvolvimento de peças autorais.",
      "Acompanhamento de prototipagem e acabamento final.",
    ],
    activities: [
      "Apresentação de coleções e narrativa visual de marca.",
    ],
  },
  {
    id: "exemplo-experiencia-04",
    company: "Maison Exemplo 04",
    role: "Diretora Criativa · Moda",
    startDate: "Jan 2025",
    current: true,
    location: "Local de exemplo · Híbrido",
    description:
      "Quarto registro demonstrativo atual. No mobile, toque no card para expandir em largura total e altura ampliada, liberando a rolagem interna para leitura confortável.",
    responsibilities: [
      "Direção criativa de coleções sazonais e linhas autorais.",
      "Curadoria de tecidos nobres, paleta de cores e identidade visual.",
      "Coordenação de equipe de criação, modelagem e styling.",
      "Supervisão de ensaios editoriais, lookbooks e campanhas.",
    ],
    activities: [
      "Definição de conceito e storytelling de cada lançamento.",
      "Aprovação de peças-piloto e padrões de acabamento.",
      "Parcerias criativas com fotógrafos, artesãos e fornecedores.",
    ],
  },
];

export const experienceList: ExperienceItem[] = RAW_EXPERIENCES.map(
  (item, idx) => ({
    ...item,
    index: String(idx + 1).padStart(2, "0"),
  })
);
