import { GoogleGenAI } from "@google/genai";

const CLARITY_RUBRIC = [
  "Vago: apenas uma ideia solta, sem objetivo, público ou escopo definidos.",
  "Inicial: apresenta um tema ou intenção geral, mas ainda carece de direção visual ou contexto.",
  "Estruturado: define objetivo e público de forma compreensível, com pequenos pontos em aberto.",
  "Bem definido: comunica escopo, tom e direção visual com clareza suficiente para iniciar o projeto.",
  "Pronto para execução: objetivo, direção estética, público e entregáveis descritos com rigor e precisão.",
];

const MAX_RAW_BODY_BYTES = 64 * 1024;

interface ServerlessRequest {
  method?: string;
  body?: unknown;
}

interface ServerlessResponse {
  status: (code: number) => ServerlessResponse;
  setHeader: (name: string, value: string) => void;
  json: (payload: unknown) => void;
}

function getGeminiApiKey(): string | undefined {
  const proc = (globalThis as { process?: { env?: Record<string, string | undefined> } })
    .process;
  const key = proc?.env?.GEMINI_API_KEY;
  return typeof key === "string" && key.trim().length > 0 ? key.trim() : undefined;
}

function parseBody(body: unknown): { ok: true; value: Record<string, unknown> } | { ok: false } {
  if (body && typeof body === "object" && !Array.isArray(body)) {
    return { ok: true, value: body as Record<string, unknown> };
  }

  if (typeof body === "string") {
    if (body.length > MAX_RAW_BODY_BYTES) {
      return { ok: false };
    }
    try {
      const parsed: unknown = JSON.parse(body);
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return { ok: true, value: parsed as Record<string, unknown> };
      }
    } catch {
      return { ok: false };
    }
  }

  return { ok: true, value: {} };
}

export default async function handler(req: ServerlessRequest, res: ServerlessResponse) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    res.status(405).json({ error: "Método não permitido." });
    return;
  }

  const parsed = parseBody(req.body);
  if (!parsed.ok) {
    res.status(400).json({ error: "Corpo da requisição JSON inválido." });
    return;
  }

  const rawBrief = typeof parsed.value.brief === "string" ? parsed.value.brief : "";
  const brief = rawBrief.trim();

  if (!brief) {
    res.status(400).json({
      error: "Descreva brevemente o projeto ou ideia antes de avaliar.",
    });
    return;
  }

  if (brief.length < 10) {
    res.status(400).json({
      error: "Escreva pelo menos 10 caracteres para permitir uma avaliação consistente.",
    });
    return;
  }

  if (brief.length > 3000) {
    res.status(400).json({
      error: "O texto excede o limite de 3.000 caracteres.",
    });
    return;
  }

  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    res.status(503).json({
      error:
        "Chave da API Gemini não configurada no servidor. Configure GEMINI_API_KEY nas variáveis de ambiente da Vercel.",
    });
    return;
  }

  const decisionsAi = new GoogleGenAI({
    apiKey,
    apiVersion: "v1beta",
  });

  try {
    const result = await decisionsAi.decisions.create({
      model: "gemini-decision-2",
      input: [
        {
          type: "text",
          text:
            "Avalie a descrição de projeto de portfólio/briefing a seguir em português:\n" +
            brief,
        },
      ],
      questions: {
        minimalist_fit: {
          type: "noul",
          instructions:
            "O projeto descrito combina com uma abordagem minimalista, editorial e de alto contraste em preto e branco?",
          criteria: {
            true_description:
              "Pede sobriedade, elegância, foco visual, espaço negativo, tipografia expressiva ou estética atemporal.",
            false_description:
              "Pede estética excessivamente colorida, chamativa, infantil, poluída ou incompatível com sobriedade editorial.",
          },
        },
        category: {
          type: "choice",
          instructions:
            "Em qual categoria principal do portfólio este projeto melhor se enquadra?",
          criteria: {
            identidade:
              "Logotipos, sistemas de identidade visual, branding e manuais de marca.",
            editorial:
              "Livros, revistas, catálogos, direção tipográfica e publicações impressas ou digitais.",
            digital:
              "Sites, portfólios, interfaces web, landing pages e experiências digitais interativas.",
            direcao_de_arte:
              "Ensaios fotográficos, campanhas visuais, cenografia ou concepção estética geral.",
            other:
              "Qualquer iniciativa que não se encaixe claramente nas categorias anteriores.",
          },
        },
        clarity_score: {
          type: "score",
          instructions:
            "Qual é o nível de clareza e prontidão deste briefing para iniciar um trabalho criativo?",
          criteria: CLARITY_RUBRIC,
        },
      },
    });

    const answers = result.answers;
    if (!answers) {
      res.status(422).json({
        error: "O modelo não retornou avaliação para este texto. Tente reformular a descrição.",
      });
      return;
    }

    const minimalistFit = answers.minimalist_fit;
    const category = answers.category;
    const clarityScore = answers.clarity_score;

    if (
      minimalistFit?.type !== "noul" ||
      category?.type !== "choice" ||
      clarityScore?.type !== "score"
    ) {
      res.status(502).json({
        error: "Resposta inesperada da API de decisão.",
      });
      return;
    }

    res.status(200).json({
      minimalistFit: {
        probability: minimalistFit.noul,
        confidence: minimalistFit.confidence,
      },
      category: {
        choice: category.choice,
        confidence: category.confidence,
        probabilities: category.probabilities,
      },
      clarity: {
        score: clarityScore.score,
        maxScore: CLARITY_RUBRIC.length - 1,
        confidence: clarityScore.confidence,
        legend: clarityScore.legend,
        probabilities: clarityScore.probabilities,
      },
    });
  } catch (err: unknown) {
    const status =
      typeof err === "object" &&
      err !== null &&
      "status" in err &&
      typeof (err as { status: unknown }).status === "number"
        ? (err as { status: number }).status
        : 500;
    const rawMessage = err instanceof Error ? err.message : "Erro ao avaliar briefing.";

    if (status === 403 || status === 401 || rawMessage.includes("API_KEY_INVALID")) {
      res.status(401).json({
        error:
          "Chave de API inválida ou sem permissão. Verifique GEMINI_API_KEY nas variáveis de ambiente da Vercel.",
      });
      return;
    }

    if (status === 429 || rawMessage.includes("RESOURCE_EXHAUSTED")) {
      res.status(429).json({
        error: "Limite de requisições atingido no momento. Tente novamente em instantes.",
      });
      return;
    }

    if (status === 400) {
      res.status(400).json({
        error: "Não foi possível avaliar este texto. Revise o conteúdo enviado e tente novamente.",
      });
      return;
    }

    console.error("Decision evaluation error:", rawMessage);
    res.status(502).json({
      error: "Serviço de avaliação temporariamente indisponível. Tente novamente.",
    });
  }
}
