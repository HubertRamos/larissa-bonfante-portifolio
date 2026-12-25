import type { ProjectInput } from "./index";

/**
 * Projeto 01 — Coleção OCEAN.
 * Para criar um novo projeto, duplique este arquivo, edite os campos
 * e registre-o em src/data/projects/index.ts.
 */
export const oceanProject: ProjectInput = {
  id: "ocean",
  title: "Ocean",
  collectionName: "Ocean",
  category: "Coleção",
  year: "",
  description:
    "A coleção OCEAN tem como inspiração a profundidade e o movimento dos oceanos, explorando uma paleta de cores profundas, com destaque no azul. As peças combinam drapeados suaves, que remetem ao movimento das ondas e à delicadeza das asas do tsuru, com recortes, estruturas e acabamentos inspirados na alfaiataria. Representado por um desenho autoral bordado nas peças, o tsuru reforça a conexão com a cultura japonesa, trazendo simbologias de longevidade, paz, esperança, liberdade e renovação. A assimetria e a imperfeição aparecem de maneira sutil nas construções, valorizando formas orgânicas e uma estética que encontra beleza naquilo que não é perfeitamente regular. Assim, OCEAN propõe uma interpretação da sofisticação por meio do equilíbrio entre estrutura e fluidez, precisão e liberdade criativa.",
  collectionDescription:
    "A coleção OCEAN tem como inspiração a profundidade e o movimento dos oceanos, explorando uma paleta de cores profundas, com destaque no azul. As peças combinam drapeados suaves, que remetem ao movimento das ondas e à delicadeza das asas do tsuru, com recortes, estruturas e acabamentos inspirados na alfaiataria. Representado por um desenho autoral bordado nas peças, o tsuru reforça a conexão com a cultura japonesa, trazendo simbologias de longevidade, paz, esperança, liberdade e renovação. A assimetria e a imperfeição aparecem de maneira sutil nas construções, valorizando formas orgânicas e uma estética que encontra beleza naquilo que não é perfeitamente regular. Assim, OCEAN propõe uma interpretação da sofisticação por meio do equilíbrio entre estrutura e fluidez, precisão e liberdade criativa.",
  image: "/assets/aistudio/ocean_b54b1906.jpg",
  cover: "/assets/aistudio/ocean_b54b1906.jpg",
  imageAlt: "Horizonte azul profundo do oceano com ondas e céu nublado — Coleção Ocean",
  aspectClass: "aspect-[4/3]",
  layoutSpan: "wide",
  motif: "horizon",
  grayscale: false,
  editorialGrayscale: false,
  // Adicione caminhos locais ou URLs conforme os materiais reais estiverem prontos.
  // Seções vazias não são exibidas no modal.
  finalImages: [
    {
      src: "/assets/aistudio/screenshot_20261224_214212-annotated_93a71fcd.png",
      alt: "Detalhe do blazer azul-marinho transpassado com bordado autoral de tsuru — Coleção Ocean",
    },
    {
      src: "/assets/aistudio/screenshot_20261224_214306-annotated_27137bbb.png",
      alt: "Look completo da coleção Ocean — blazer azul-marinho drapeado e calça ampla preta de alfaiataria",
    },
    {
      src: "/assets/aistudio/screenshot_20261224_214328-annotated_eff2329f.png",
      alt: "Vista lateral da peça da coleção Ocean destacando gola estruturada e caimento",
    },
  ],
  finalDescription: `Uma criação autoral que explora o encontro entre a alfaiataria e a desconstrução.
O blazer, confeccionado em tecido New Look, apresenta uma construção assimétrica, com recortes e uma faixa que envolve a cintura, criando novas proporções e explorando a relação entre estrutura e movimento. O tsuru é um bordado que teve origem a partir de um desenho autoral criado por mim o qual destaca-se na composição, trazendo identidade e significado à peça.
Para a calça, a escolha da malha proporciona contraste de textura e uma proposta de caimento diferente, equilibrando a estrutura do blazer com maior fluidez - OCEAN.`,
  colorPaletteImages: [],
  colorPalette: [
    { name: "Black Beauty", hex: "#27272A", pantone: "PANTONE® 19-3911 TCX" },
    { name: "Bright White", hex: "#F4F9FF", pantone: "PANTONE® 11-0601 TCX" },
    { name: "Dark Green", hex: "#324F40", pantone: "PANTONE® 19-5513 TCX" },
    { name: "Pageant Blue", hex: "#1F2C43", pantone: "PANTONE® 19-4111 TCX" },
    { name: "Red Ochre", hex: "#913832", pantone: "PANTONE® 18-1442 TCX" },
  ],
  materialsImages: [
    {
      src: "/assets/aistudio/screenshot_20261224_212420-annotated_4bf9296c.png",
      alt: "Amostra de tecido azul-marinho com textura espinha de peixe da coleção Ocean",
      // Preencha aqui o nome e a composição do tecido (ex: "96% Poliéster · 4% Elastano")
      materialName: "NEWLOOK",
      composition: "96% Poliéster · 4% Elastano",
      // details: "",
    },
    {
      src: "/assets/aistudio/screenshot_20261224_212439-annotated_e5eb820a.png",
      alt: "Amostra de tecido preto de alfaiataria da coleção Ocean",
      // Preencha aqui o nome e a composição do tecido (ex: "96% Poliéster · 4% Elastano")
      materialName: "MALHA",
      composition: "96% Poliéster · 4% Elastano",
      // details: "",
    },
  ],
  sketches: [
    {
      src: "/assets/aistudio/screenshot_20261224_212602-annotated_11947db7.png",
      alt: "Esboço frente e costas — blazer azul-marinho drapeado com bordado de tsuru e calça ampla preta da coleção Ocean",
    },
  ],
  // url: "https://...",
  // urlLabel: "Ver coleção",
};
