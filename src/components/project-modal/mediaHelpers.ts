import type {
  PortfolioProject,
  ProjectColorSwatch,
  ProjectMediaInput,
} from "../../data/portfolioData";

export interface NormalizedMediaItem {
  id: string;
  src: string;
  alt: string;
  caption?: string;
  materialName?: string;
  composition?: string;
  details?: string;
}

export function normalizeMediaList(
  items: ProjectMediaInput[] | undefined,
  defaultAltPrefix: string,
  sectionKey: string
): NormalizedMediaItem[] {
  if (!items || items.length === 0) return [];

  const result: NormalizedMediaItem[] = [];
  items.forEach((entry, index) => {
    if (typeof entry === "string") {
      const src = entry.trim();
      if (!src) return;
      result.push({
        id: `${sectionKey}-${index}`,
        src,
        alt: `${defaultAltPrefix} — imagem ${index + 1}`,
      });
      return;
    }

    const src = entry.src.trim();
    if (!src) return;
    result.push({
      id: `${sectionKey}-${index}`,
      src,
      alt: entry.alt?.trim() || `${defaultAltPrefix} — imagem ${index + 1}`,
      caption: entry.caption?.trim() || undefined,
      materialName: entry.materialName?.trim() || undefined,
      composition: entry.composition?.trim() || undefined,
      details: entry.details?.trim() || undefined,
    });
  });

  return result;
}

export function normalizeColorPalette(
  swatches: ProjectColorSwatch[] | undefined
): ProjectColorSwatch[] {
  if (!swatches || swatches.length === 0) return [];
  return swatches.filter(
    (swatch) => Boolean(swatch.hex?.trim()) && Boolean(swatch.name?.trim())
  );
}

export interface ProjectEditorialData {
  coverSrc: string;
  coverAlt: string;
  collectionName: string;
  collectionDescription: string;
  finalImages: NormalizedMediaItem[];
  additionalFinalImages: NormalizedMediaItem[];
  finalDescription: string;
  colorPaletteImages: NormalizedMediaItem[];
  colorPalette: ProjectColorSwatch[];
  materialsImages: NormalizedMediaItem[];
  sketches: NormalizedMediaItem[];
  hasVisualDirection: boolean;
  hasCreativeProcess: boolean;
}

/**
 * Resolves all editorial modal content dynamically from a project record.
 * Never duplicates images, never fabricates placeholders, and omits empty sections.
 */
export function resolveProjectEditorialData(
  project: PortfolioProject
): ProjectEditorialData {
  const collectionName = project.collectionName?.trim() || project.title;
  const collectionDescription =
    project.collectionDescription?.trim() || project.description?.trim() || "";

  const finalImages = normalizeMediaList(
    project.finalImages,
    `${collectionName} — resultado final`,
    `${project.id}-final`
  );

  const explicitCover = project.cover?.trim() || "";
  const fallbackImage = project.image?.trim() || "";
  const coverSrc = explicitCover || fallbackImage || finalImages[0]?.src || "";
  const coverAlt = project.imageAlt?.trim() || `${collectionName} — capa`;

  // Avoid showing the exact same photograph twice directly below the opening hero frame
  const additionalFinalImages = finalImages.filter(
    (item) => item.src !== coverSrc
  );

  const colorPaletteImages = normalizeMediaList(
    project.colorPaletteImages,
    `${collectionName} — paleta de cores`,
    `${project.id}-palette`
  );

  const colorPalette = normalizeColorPalette(project.colorPalette);

  const materialsImages = normalizeMediaList(
    project.materialsImages,
    `${collectionName} — cartela de materiais`,
    `${project.id}-materials`
  );

  const sketches = normalizeMediaList(
    project.sketches,
    `${collectionName} — esboço`,
    `${project.id}-sketch`
  );

  return {
    coverSrc,
    coverAlt,
    collectionName,
    collectionDescription,
    finalImages,
    additionalFinalImages,
    finalDescription: project.finalDescription?.trim() || "",
    colorPaletteImages,
    colorPalette,
    materialsImages,
    sketches,
    hasVisualDirection:
      colorPaletteImages.length > 0 ||
      colorPalette.length > 0 ||
      materialsImages.length > 0,
    hasCreativeProcess: sketches.length > 0,
  };
}
