/**
 * Modelo de dados de uma formação ou certificação.
 * Apenas `id`, `title` e `institution` são obrigatórios.
 * Todos os demais campos são opcionais e, quando omitidos ou vazios,
 * não são renderizados no card nem no modal de detalhes.
 */
export interface EducationItem {
  /** Identificador único (ex: "graduacao-moda-usp"). */
  id: string;
  /** Numeração automática ("01", "02", ...) gerada pela ordem da lista. */
  index: string;
  /** Nome da formação, curso ou certificação. */
  title: string;
  /** Nome da instituição emissora. */
  institution: string;
  /** Descrição breve exibida no card. */
  shortDescription?: string;
  /** Descrição detalhada exibida no modal (se omitida, usa `shortDescription`). */
  detailedDescription?: string;
  /** Ano ou data de conclusão (ex: "2024" ou "Jun 2024"). */
  date?: string;
  /** Carga horária opcional (ex: "120 horas"). */
  workload?: string;
  /** Caminho ou URL da imagem do certificado (proporção original preservada). */
  image?: string;
  /** Texto alternativo acessível da imagem do certificado. */
  imageAlt?: string;
  /** Código de verificação ou credencial opcional. */
  verificationCode?: string;
  /** Link externo opcional para validar ou visualizar o certificado. */
  url?: string;
  /** Rótulo opcional do link externo (padrão: "Verificar certificado"). */
  urlLabel?: string;
  /** Informações complementares curtas exibidas no card quando preenchidas. */
  additionalInfo?: string;
}

/**
 * Formato simplificado para cadastrar novas formações ou certificações.
 * O campo `index` ("01", "02", ...) é gerado automaticamente pela ordem do array.
 */
export type EducationInput = Omit<EducationItem, "index">;

/**
 * Registro central de formações e certificações.
 *
 * Como adicionar uma nova formação ou certificação:
 * 1. Salve a imagem do certificado em `public/assets/...` (ou use uma URL pública HTTPS).
 * 2. Adicione um objeto ao array `RAW_EDUCATIONS` abaixo (ou crie um arquivo dedicado
 *    em `src/data/education/` e importe aqui, seguindo o padrão de `src/data/projects/`).
 *
 * Exemplo de estrutura (não ativo):
 *
 * {
 *   id: "identificador-unico",
 *   title: "Nome da formação ou certificação",
 *   institution: "Nome da instituição",
 *   shortDescription: "Resumo breve exibido no card.",
 *   detailedDescription: "Descrição completa exibida no modal.",
 *   date: "2024",
 *   workload: "120 horas",
 *   image: "/assets/certificados/meu-certificado.jpg",
 *   imageAlt: "Certificado de Nome da formação emitido por Nome da instituição",
 *   verificationCode: "ABC-123456",
 *   url: "https://instituicao.com/verificar/ABC-123456",
 *   urlLabel: "Verificar credencial",
 *   additionalInfo: "Modalidade presencial · São Paulo",
 * }
 *
 * A numeração ("01", "02", ...), a quantidade de cartões e o empilhamento
 * da animação Scroll Stack se ajustam automaticamente.
 */
const RAW_EDUCATIONS: EducationInput[] = [
  {
    id: "exemplo-alfaiataria-autoral",
    title: "Alfaiataria e Construção Autoral",
    institution: "Ateliê Modelo · Exemplo",
    shortDescription:
      "Formação demonstrativa com foco em modelagem estrutural, acabamento de alfaiataria e desconstrução de formas clássicas.",
    detailedDescription:
      "Registro de exemplo para visualização do layout e da animação Scroll Stack.\n\nAborda construção de bases de alfaiataria, cortes assimétricos, entretelagem, estudo de caimento em diferentes gramaturas e processos de finalização artesanal aplicados a coleções autorais.",
    date: "2024",
    workload: "120 horas",
    image: "/assets/certificados/certificado-exemplo-alfaiataria.jpg",
    imageAlt:
      "Certificado de exemplo do curso Alfaiataria e Construção Autoral emitido por Ateliê Modelo",
    verificationCode: "EXEMPLO-2024-001",
    additionalInfo: "Modalidade presencial · Certificação de exemplo",
  },
  {
    id: "exemplo-direcao-criativa-editorial",
    title: "Direção Criativa e Editorial de Moda",
    institution: "Instituto Exemplo de Design",
    shortDescription:
      "Certificação demonstrativa sobre narrativa visual, styling, pesquisa estética e direção de arte para editoriais.",
    detailedDescription:
      "Registro de exemplo para visualização do modal expandido e da hierarquia de informações.\n\nExplora concepção de campanhas e lookbooks, curadoria de referências, linguagem fotográfica, composição de paleta e coerência visual entre coleção, imagem e apresentação de portfólio.",
    date: "2025",
    workload: "80 horas",
    image: "/assets/certificados/certificado-exemplo-direcao.jpg",
    imageAlt:
      "Certificado de exemplo do curso Direção Criativa e Editorial de Moda emitido por Instituto Exemplo de Design",
    verificationCode: "EXEMPLO-2025-002",
    additionalInfo: "Programa de aperfeiçoamento · Certificação de exemplo",
  },
];

export const educationList: EducationItem[] = RAW_EDUCATIONS.map(
  (item, idx) => ({
    ...item,
    index: String(idx + 1).padStart(2, "0"),
  })
);
