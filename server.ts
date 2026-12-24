import "dotenv/config";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === "production";

function createDecisionsClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    apiVersion: "v1beta",
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

const CLARITY_RUBRIC = [
  "Vago: apenas uma ideia solta, sem objetivo, público ou escopo definidos.",
  "Inicial: apresenta um tema ou intenção geral, mas ainda carece de direção visual ou contexto.",
  "Estruturado: define objetivo e público de forma compreensível, com pequenos pontos em aberto.",
  "Bem definido: comunica escopo, tom e direção visual com clareza suficiente para iniciar o projeto.",
  "Pronto para execução: objetivo, direção estética, público e entregáveis descritos com rigor e precisão.",
];

const app = express();
app.disable("x-powered-by");
app.use(express.json({ limit: "64kb" }));

app.post("/api/decisions/evaluate-brief", async (req, res) => {
  const rawBrief = req.body && typeof req.body.brief === "string" ? req.body.brief : "";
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

  const decisionsAi = createDecisionsClient();
  if (!decisionsAi) {
    res.status(503).json({
      error:
        "Chave da API Gemini não configurada no servidor. Verifique Settings > Secrets.",
    });
    return;
  }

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

    res.json({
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
          "Chave de API inválida ou sem permissão. Verifique a configuração em Settings > Secrets.",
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
});

// Malformed JSON error handler
app.use(
  (
    err: unknown,
    _req: express.Request,
    res: express.Response,
    next: express.NextFunction
  ) => {
    if (err instanceof SyntaxError && "body" in err) {
      res.status(400).json({ error: "Corpo da requisição JSON inválido." });
      return;
    }
    next(err);
  }
);

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.use((_req, res) => {
        res.sendFile(path.join(distPath, "index.html"));
      });
    }
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Larissa portfolio server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
