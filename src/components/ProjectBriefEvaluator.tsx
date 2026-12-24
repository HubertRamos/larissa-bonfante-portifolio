import { useEffect, useRef, useState, type FormEvent } from "react";
import { X } from "lucide-react";
import {
  formatCategoryChoice,
  formatProbabilityPercent,
  getSortedCategoryProbabilities,
  getTopScoredLevel,
  type BriefEvaluationResponse,
} from "../utils/portfolio";

interface ProjectBriefEvaluatorProps {
  open: boolean;
  onClose: () => void;
}

export function ProjectBriefEvaluator({
  open,
  onClose,
}: ProjectBriefEvaluatorProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [brief, setBrief] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<BriefEvaluationResponse | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setRequestError(null);
    const trimmed = brief.trim();

    if (!trimmed) {
      setValidationError("Escreva uma breve descrição do projeto para avaliar.");
      return;
    }

    if (trimmed.length < 10) {
      setValidationError("Inclua pelo menos 10 caracteres para obter uma leitura útil.");
      return;
    }

    setValidationError(null);
    setIsLoading(true);
    setResult(null);

    try {
      const response = await fetch("/api/decisions/evaluate-brief", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ brief: trimmed }),
      });

      const data = await response.json();
      if (!response.ok) {
        setRequestError(
          typeof data?.error === "string"
            ? data.error
            : "Não foi possível avaliar o briefing no momento."
        );
        return;
      }

      setResult(data as BriefEvaluationResponse);
    } catch {
      setRequestError("Falha de conexão ao enviar o briefing. Tente novamente.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleReset = () => {
    setBrief("");
    setValidationError(null);
    setRequestError(null);
    setResult(null);
  };

  const sortedCategories = result
    ? getSortedCategoryProbabilities(result.category.probabilities)
    : [];
  const topClarityLevel = result
    ? getTopScoredLevel(result.clarity.probabilities, result.clarity.legend)
    : null;

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      aria-labelledby="evaluator-title"
      className="m-auto w-[min(92vw,680px)] border border-white/18 bg-[#0A0A0A] p-0 text-[#FAFAFA] shadow-2xl"
    >
      <div className="flex items-start justify-between gap-6 border-b border-white/12 px-6 py-5 md:px-8">
        <div>
          <h3
            id="evaluator-title"
            className="font-display text-3xl font-normal tracking-[-0.01em] text-[#FAFAFA]"
          >
            Classificar brief
          </h3>
          <p className="mt-1 text-xs text-[#A3A3A3]">
            Avalie aderência minimalista, categoria do portfólio e clareza da descrição.
          </p>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar classificador de brief"
          className="inline-flex h-10 w-10 items-center justify-center border border-white/16 text-[#FAFAFA] transition-colors duration-200 hover:bg-[#FAFAFA] hover:text-[#050505] shrink-0"
        >
          <X className="h-4 w-4" strokeWidth={1.5} />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6 px-6 py-6 md:px-8 md:py-7">
        <div>
          <div className="flex items-baseline justify-between gap-4">
            <label
              htmlFor="brief-input"
              className="text-xs font-medium tracking-[0.08em] text-[#A3A3A3] uppercase"
            >
              Descrição do projeto ou ideia
            </label>
            <span className="text-[11px] tabular-nums text-[#737373]">
              {brief.length} / 3000
            </span>
          </div>

          <textarea
            id="brief-input"
            value={brief}
            onChange={(event) => {
              setBrief(event.target.value);
              if (validationError) setValidationError(null);
            }}
            rows={4}
            maxLength={3000}
            placeholder="Ex.: Site editorial minimalista em preto e branco para exposição de fotografia arquitetônica, com foco em espaço negativo e tipografia serifada."
            className="mt-3 w-full resize-y border border-white/18 bg-[#050505] px-4 py-3 text-sm leading-relaxed text-[#FAFAFA] placeholder:text-[#525252] focus:border-white/50 focus:outline-none"
          />

          {validationError && (
            <p role="alert" className="mt-2 text-xs text-[#E5E5E5]">
              {validationError}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={isLoading}
            className="inline-flex min-h-[42px] items-center justify-center border border-[#FAFAFA] bg-[#FAFAFA] px-6 py-2.5 text-xs font-semibold tracking-[0.08em] text-[#050505] uppercase transition-colors duration-200 hover:bg-transparent hover:text-[#FAFAFA] disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isLoading ? "Avaliando..." : "Avaliar brief"}
          </button>

          {(brief || result || requestError) && (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex min-h-[42px] items-center justify-center border border-white/18 px-5 py-2.5 text-xs font-medium tracking-[0.06em] text-[#A3A3A3] transition-colors duration-200 hover:border-white/40 hover:text-[#FAFAFA]"
            >
              Limpar
            </button>
          )}
        </div>

        {requestError && (
          <div
            role="alert"
            className="border-t border-white/14 pt-5 text-sm leading-relaxed text-[#D4D4D4]"
          >
            {requestError}
          </div>
        )}

        {result && (
          <div className="space-y-6 border-t border-white/14 pt-6">
            {/* Primary metrics */}
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-3">
              <div>
                <p className="text-[11px] tracking-[0.12em] text-[#737373] uppercase">
                  Aderência P&amp;B
                </p>
                <p className="mt-1.5 font-display text-4xl font-normal tabular-nums text-[#FAFAFA]">
                  {formatProbabilityPercent(result.minimalistFit.probability)}
                </p>
                <p className="mt-1 text-xs text-[#737373] tabular-nums">
                  Confiança {formatProbabilityPercent(result.minimalistFit.confidence)}
                </p>
              </div>

              <div>
                <p className="text-[11px] tracking-[0.12em] text-[#737373] uppercase">
                  Categoria
                </p>
                <p className="mt-1.5 font-display text-3xl font-normal text-[#FAFAFA]">
                  {formatCategoryChoice(result.category.choice)}
                </p>
                <p className="mt-1 text-xs text-[#737373] tabular-nums">
                  Confiança {formatProbabilityPercent(result.category.confidence)}
                </p>
              </div>

              <div>
                <p className="text-[11px] tracking-[0.12em] text-[#737373] uppercase">
                  Clareza
                </p>
                <p className="mt-1.5 font-display text-4xl font-normal tabular-nums text-[#FAFAFA]">
                  {result.clarity.score.toFixed(1)}
                  <span className="text-xl text-[#737373]">
                    {" "}
                    / {result.clarity.maxScore}
                  </span>
                </p>
                <p className="mt-1 text-xs text-[#737373] tabular-nums">
                  Confiança {formatProbabilityPercent(result.clarity.confidence)}
                </p>
              </div>
            </div>

            {topClarityLevel && (
              <div className="border-t border-white/10 pt-4">
                <p className="text-[11px] tracking-[0.12em] text-[#737373] uppercase">
                  Leitura predominante da clareza
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-[#D4D4D4]">
                  {topClarityLevel.label}
                </p>
              </div>
            )}

            {/* Category probability distribution */}
            <div className="space-y-3 border-t border-white/10 pt-4">
              <p className="text-[11px] tracking-[0.12em] text-[#737373] uppercase">
                Distribuição por categoria
              </p>
              <div className="space-y-2.5">
                {sortedCategories.map((entry) => (
                  <div key={entry.key} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span
                        className={
                          entry.key === result.category.choice
                            ? "font-medium text-[#FAFAFA]"
                            : "text-[#A3A3A3]"
                        }
                      >
                        {entry.label}
                      </span>
                      <span className="tabular-nums text-[#737373]">
                        {formatProbabilityPercent(entry.probability)}
                      </span>
                    </div>
                    <div className="h-[2px] w-full bg-white/10">
                      <div
                        className={`h-full transition-transform duration-500 origin-left ${
                          entry.key === result.category.choice
                            ? "bg-[#FAFAFA]"
                            : "bg-white/35"
                        }`}
                        style={{
                          transform: `scaleX(${Math.max(0.01, Math.min(1, entry.probability))})`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </form>
    </dialog>
  );
}
