import { useId, useState } from "react";
import type { Exhibit } from "../../../lib/types";
import {
  askAgentInspector,
  generateAgentStressCase,
  investigateWithAgent,
} from "../agentClient";
import { decisionStore } from "../decisionStore";
import type {
  AgentAskResponse,
  AgentInvestigation,
  AgentStressCaseResponse,
  AnomalyKind,
  CustomPerturbation,
  DecisionRecord,
} from "../types";

const QUICK_QUESTIONS = [
  "Quelle est la marge de sécurité entre le 2e et le 3e rang après correction ?",
  "Le récit historique confirme-t-il l'année et la salle officielles ?",
  "Quel risque si je laisse cette anomalie à vérifier sans corriger ?",
];

interface AgentInspectorBoxProps {
  exhibit: Exhibit;
  scenarioId: AnomalyKind;
  customPerturbation?: CustomPerturbation;
  history: DecisionRecord[];
  headingLevel: 3 | 4;
  onApplyMotif: (motif: string) => void;
}

export function AgentInspectorBox({
  exhibit,
  scenarioId,
  customPerturbation,
  history,
  headingLevel,
  onApplyMotif,
}: AgentInspectorBoxProps) {
  const [busyAction, setBusyAction] = useState<
    "investigate" | "stress" | "ask" | null
  >(null);
  const [agentError, setAgentError] = useState("");
  const [investigation, setInvestigation] = useState<AgentInvestigation | null>(
    null,
  );
  const [stressResult, setStressResult] =
    useState<AgentStressCaseResponse | null>(null);
  const [question, setQuestion] = useState("");
  const [askResult, setAskResult] = useState<AgentAskResponse | null>(null);

  const askInputId = useId();
  const HeadingTag = headingLevel === 3 ? "h3" : "h4";

  const runInvestigation = async () => {
    setBusyAction("investigate");
    setAgentError("");
    try {
      const res = await investigateWithAgent({
        exhibitId: exhibit.id,
        scenarioId,
        customPerturbation,
        history,
      });
      setInvestigation(res);
    } catch (err) {
      setAgentError(
        err instanceof Error
          ? err.message
          : "Impossible de joindre l'Agent Inspecteur BGH.",
      );
    } finally {
      setBusyAction(null);
    }
  };

  const runStressGenerator = async () => {
    setBusyAction("stress");
    setAgentError("");
    try {
      const res = await generateAgentStressCase({
        exhibitId: exhibit.id,
        history,
      });
      setStressResult(res);
      setInvestigation(null);
      decisionStore.setCustomPerturbation(exhibit.id, res.perturbation);
    } catch (err) {
      setAgentError(
        err instanceof Error
          ? err.message
          : "Impossible de générer un cas piège IA.",
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleAskSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) {
      setAgentError("Saisissez une question avant d'interroger l'Agent.");
      return;
    }
    setBusyAction("ask");
    setAgentError("");
    try {
      const res = await askAgentInspector({
        exhibitId: exhibit.id,
        scenarioId,
        customPerturbation,
        question,
        history,
      });
      setAskResult(res);
    } catch (err) {
      setAgentError(
        err instanceof Error
          ? err.message
          : "Impossible d'obtenir une réponse de l'Agent.",
      );
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <div className="panel rounded-2xl border-accent/40 p-4 sm:p-5 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="hud-label">
            Copilote Neuro-Symbolique // Groq Tool-Calling + Moteur exact
          </p>
          <HeadingTag className="text-lg font-bold">
            Agent Inspecteur BGH : enquête outillée et stress-test IA
          </HeadingTag>
          <p className="max-w-2xl text-sm text-muted">
            L'Agent appelle des outils déterministes sur le catalogue avant de rédiger son diagnostic,
            génère des anomalies inédites à rejouer et assiste votre motif d'arbitrage sans jamais décider à votre place.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => void runInvestigation()}
            className="btn-primary text-xs"
          >
            {busyAction === "investigate"
              ? "Enquête en cours…"
              : "⚡ Lancer l'enquête de l'Agent BGH"}
          </button>
          <button
            type="button"
            disabled={busyAction !== null}
            onClick={() => void runStressGenerator()}
            className="btn-ghost text-xs"
          >
            {busyAction === "stress"
              ? "Création du piège…"
              : "🧪 Générer un cas piège IA"}
          </button>
        </div>
      </div>

      {agentError && (
        <p
          role="alert"
          className="rounded-xl border border-gold px-3 py-2 text-sm font-semibold text-ink"
        >
          {agentError}
        </p>
      )}

      {/* AI Stress-Test Banner */}
      {stressResult && (
        <div className="rounded-2xl border border-gold p-4 space-y-2 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
            <span className="font-semibold text-ink">
              🧪 Cas piège IA actif : {stressResult.perturbation.title}
            </span>
            <span className="text-muted">
              {stressResult.provider === "groq"
                ? `Groq · ${stressResult.model}`
                : "Vérificateur local"}
            </span>
          </div>
          <p className="text-muted">{stressResult.rationale}</p>
        </div>
      )}

      {/* Autonomous Investigation Result */}
      {investigation && (
        <div className="rounded-2xl border border-accent p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
            <span className="rounded-full border border-accent px-2.5 py-1 font-semibold text-ink">
              {investigation.provider === "groq"
                ? `⚡ Agent Groq (${investigation.model})`
                : "🛡️ Mode déterministe de secours"}
            </span>
            <span className="text-muted">
              Confiance : <strong className="text-ink">{investigation.confidence} %</strong> ·
              Sévérité : <strong className="text-ink">{investigation.severity}</strong> ·
              Avis :{" "}
              <strong className="text-ink">
                {investigation.recommendedAction === "accepted"
                  ? "Correction recommandée"
                  : "Vérification humaine requise"}
              </strong>
            </span>
          </div>

          <div className="space-y-2 text-sm">
            <p className="text-base font-bold text-ink">{investigation.headline}</p>
            <p className="text-muted">{investigation.diagnostic}</p>
            <p className="text-muted">
              <strong className="text-ink">Contrôle croisé récit ↔ JSON :</strong>{" "}
              {investigation.narrativeCrossCheck}
            </p>
            <p className="text-muted">
              <strong className="text-ink">Robustesse mathématique :</strong>{" "}
              {investigation.stabilityMarginNote}
            </p>
          </div>

          {investigation.toolTrace.length > 0 && (
            <div className="rounded-xl border border-line bg-void/50 p-3 space-y-2">
              <p className="hud-label">
                Trace d'exécution des outils de l'Agent ({investigation.toolTrace.length})
              </p>
              <ul className="space-y-1.5 font-mono text-xs">
                {investigation.toolTrace.map((step, i) => (
                  <li key={`${step.tool}-${i}`} className="text-muted">
                    <strong className="text-ink">🔧 {step.tool}</strong> ({step.inputSummary}) →{" "}
                    {step.finding}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line p-3 text-xs">
            <p className="text-ink">
              <strong className="font-mono text-muted">Motif proposé : </strong>«{" "}
              {investigation.suggestedMotif} »
            </p>
            <button
              type="button"
              onClick={() => onApplyMotif(investigation.suggestedMotif)}
              className="btn-ghost text-xs"
            >
              Utiliser ce motif d'audit
            </button>
          </div>
        </div>
      )}

      {/* Interactive Auditor Q&A */}
      <form onSubmit={(e) => void handleAskSubmit(e)} className="space-y-3 border-t border-line pt-4">
        <div className="flex flex-wrap gap-1.5">
          {QUICK_QUESTIONS.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => {
                setQuestion(q);
                setAgentError("");
              }}
              className="rounded-full border border-line px-2.5 py-1 text-left text-xs text-muted hover:border-accent hover:text-ink"
            >
              ? {q}
            </button>
          ))}
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label htmlFor={askInputId} className="block text-xs font-semibold text-ink">
              Interroger l'Agent Inspecteur BGH sur ce résultat
            </label>
            <input
              id={askInputId}
              type="text"
              maxLength={220}
              value={question}
              onChange={(e) => {
                setQuestion(e.target.value);
                if (agentError) setAgentError("");
              }}
              placeholder="Ex. : Pourquoi ce doublon inverse-t-il les rangs #2 et #3 ?"
              className="mt-1 w-full rounded-xl border border-line bg-ink/5 px-3 py-2 text-sm text-ink"
            />
          </div>
          <button
            type="submit"
            disabled={busyAction !== null}
            className="btn-ghost text-xs"
          >
            {busyAction === "ask" ? "Analyse…" : "Poser la question"}
          </button>
        </div>

        {askResult && (
          <div className="rounded-xl border border-line p-3.5 space-y-2 text-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs text-muted">
              <span>
                Réponse de l'Inspecteur (
                {askResult.provider === "groq" ? askResult.model : "vérificateur local"})
              </span>
            </div>
            <p className="text-ink">{askResult.answer}</p>
            {askResult.citedFigures.length > 0 && (
              <ul className="flex flex-wrap gap-2 pt-1 font-mono text-xs">
                {askResult.citedFigures.map((fig) => (
                  <li
                    key={fig}
                    className="rounded-full border border-line px-2.5 py-0.5 text-muted"
                  >
                    {fig}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </form>
    </div>
  );
}
