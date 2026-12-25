import type { PortfolioProject } from "../portfolioData";
import { oceanProject } from "./ocean";

/**
 * Formato simplificado para cadastrar novos projetos.
 * O campo `index` ("01", "02", ...) é gerado automaticamente pela ordem da lista.
 */
export type ProjectInput = Omit<PortfolioProject, "index">;

/**
 * Registro central de projetos.
 *
 * Como adicionar um novo projeto:
 * 1. Duplique `src/data/projects/ocean.ts` (ex: `novoProjeto.ts`) e edite os dados.
 * 2. Importe aqui e adicione ao array `RAW_PROJECTS`.
 *
 * A numeração ("01", "02", ...), a quantidade de cards e a animação dinâmica
 * da seção Projetos se ajustam automaticamente.
 */
const RAW_PROJECTS: ProjectInput[] = [
  oceanProject,
];

export const projectsList: PortfolioProject[] = RAW_PROJECTS.map(
  (project, idx) => ({
    ...project,
    index: String(idx + 1).padStart(2, "0"),
  })
);
