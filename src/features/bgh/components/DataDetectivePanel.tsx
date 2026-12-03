import { useId, useState } from "react";
import { Link, useLocation } from "react-router";
import type { Exhibit } from "../../../lib/types";
import { decisionStore, useAuditedRecommendations, useAuditState } from "../decisionStore";
import { SCENARIO_META } from "../engine";
import type { AnomalyKind } from "../types";
import { AgentInspectorBox } from "./AgentInspectorBox";

const BASE_SCENARIOS: AnomalyKind[] = ["duplicate", "missing", "inconsistent"];

const QUICK_MOTIFS = [
  "Doublon confirmé dans les métadonnées brutes : dédoublonnage validé.",
  "Incohérence temporelle corrigée d'après l'archive de référence.",
  "À vérifier auprès du conservateur avant modification définitive.",
];

const timeFormat = new Intl.DateTimeFormat("fr-FR", {
  dateStyle: "short",
  timeStyle: "medium",
});

function formatDateSafe(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : timeFormat.format(d);
}

function formatPts(score: number): string {
  return `${score.toFixed(2).replace(".", ",")} pts`;
}

export function RelatedTrustBadge({ exhibit }: { exhibit: Exhibit }) {
  const { activeDecision, report } = useAuditedRecommendations(exhibit);

  if (activeDecision?.status === "accepted") {
    return (
      <Link
        to="#data-detective"
        className="inline-flex items-center gap-2 rounded-full border border-climat px-3 py-1.5 font-mono text-xs font-semibold text-ink hover:border-accent"
      >
        <span aria-hidden="true">✓</span>
        <span>Correction validée ({report.scenarioShortLabel})</span>
      </Link>
    );
  }

  if (activeDecision?.status === "flagged") {
    return (
      <Link
        to="#data-detective"
        className="inline-flex items-center gap-2 rounded-full border border-gold px-3 py-1.5 font-mono text-xs font-semibold text-ink hover:border-accent"
      >
        <span aria-hidden="true">⚠</span>
        <span>Anomalie à vérifier ({report.scenarioShortLabel})</span>
      </Link>
    );
  }

  return (
    <Link
      to="#data-detective"
      className="inline-flex items-center gap-2 rounded-full border border-gold px-3 py-1.5 font-mono text-xs font-semibold text-ink hover:border-accent"
    >
      <span aria-hidden="true">🔍</span>
      <span>Anomalie détectée — Peut-on s'y fier ?</span>
    </Link>
  );
}

interface DataDetectivePanelProps {
  exhibit: Exhibit;
  defaultOpen?: boolean;
  headingLevel?: 2 | 3;
  showConsoleLink?: boolean;
}

export function DataDetectivePanel({
  exhibit,
  defaultOpen = false,
  headingLevel = 3,
  showConsoleLink = true,
}: DataDetectivePanelProps) {
  const location = useLocation();
  const state = useAuditState();
  const { scenarioId, customPerturbation, report, activeDecision } =
    useAuditedRecommendations(exhibit);

  const [open, setOpen] = useState(
    () => defaultOpen || location.hash === "#data-detective",
  );
  const [prevLocationKey, setPrevLocationKey] = useState(location.key);
  if (location.key !== prevLocationKey) {
    setPrevLocationKey(location.key);
    if (location.hash === "#data-detective") {
      setOpen(true);
    }
  }

  const [motif, setMotif] = useState("");
  const [error, setError] = useState("");
  const [feedback, setFeedback] = useState("");

  const motifInputId = useId();
  const panelBodyId = useId();

  const HeadingTag = headingLevel === 2 ? "h2" : "h3";
  const SubHeadingTag = headingLevel === 2 ? "h3" : "h4";

  const availableScenarios: AnomalyKind[] = customPerturbation
    ? [...BASE_SCENARIOS, "ai_custom"]
    : BASE_SCENARIOS;

  const exhibitHistory = state.history.filter((d) => d.exhibitId === exhibit.id);

  const handleScenarioChange = (nextScenario: AnomalyKind) => {
    decisionStore.setScenario(exhibit.id, nextScenario);
    setError("");
    setFeedback(`Scénario « ${SCENARIO_META[nextScenario].shortLabel} » chargé.`);
  };

  const handleDecision = (status: "accepted" | "flagged") => {
    const res = decisionStore.submitDecision({
      exhibitId: exhibit.id,
      scenarioId,
      status,
      motif,
    });
    if (!res.ok) {
      setError(res.error);
      setFeedback("");
      return;
    }
    setError("");
    setMotif("");
    setFeedback(
      status === "accepted"
        ? "Correction acceptée : le classement « Dans la même veine » a été mis à jour."
        : "Anomalie laissée à vérifier : votre réserve et son motif sont enregistrés.",
    );
  };

  const handleReplay = () => {
    decisionStore.replay(exhibit.id, scenarioId);
    setError("");
    setFeedback("Cas rejoué : le résultat initial (flux brut) est rétabli pour comparaison.");
  };

  return (
    <section
      id="data-detective"
      aria-label="Contrôle de cohérence Data Detective"
      className="glass rounded-3xl p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-1.5">
          <p className="hud-label">
            BGH Data Detective // Contrôle qualité & Agent Inspecteur IA
          </p>
          <HeadingTag className="text-2xl font-bold">
            Peut-on faire confiance à « Dans la même veine » ?
          </HeadingTag>
          <p className="max-w-2xl text-sm text-muted">
            {activeDecision?.status === "accepted"
              ? `Correction appliquée (${report.scenarioShortLabel}) — Motif enregistré : « ${activeDecision.motif} »`
              : activeDecision?.status === "flagged"
                ? `Anomalie laissée à vérifier (${report.scenarioShortLabel}) — Motif enregistré : « ${activeDecision.motif} »`
                : `Une incohérence dans le flux 2046 → 2026 modifie le classement affiché ci-dessous (${report.scenarioShortLabel}).`}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-expanded={open}
            aria-controls={panelBodyId}
            onClick={() => setOpen((prev) => !prev)}
            className="btn-primary text-sm"
          >
            {open ? "Masquer le contrôle" : "Contrôler la fiabilité"}
          </button>
          {showConsoleLink && (
            <Link to="/data-detective" viewTransition className="btn-ghost text-sm">
              Registre d'audit ({state.history.length})
            </Link>
          )}
        </div>
      </div>

      {open && (
        <div id={panelBodyId} className="mt-6 space-y-6 border-t border-line pt-6">
          {/* Scenario switcher + Replay */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div
              className="flex flex-wrap gap-2"
              role="group"
              aria-label="Choisir un cas d'anomalie à rejouer"
            >
              {availableScenarios.map((kind) => {
                const active = scenarioId === kind;
                return (
                  <button
                    key={kind}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleScenarioChange(kind)}
                    className={`rounded-full border px-3.5 py-1.5 font-mono text-xs font-semibold transition-colors ${
                      active
                        ? "border-accent bg-accent text-on-accent"
                        : "border-line text-ink hover:border-accent"
                    }`}
                  >
                    {SCENARIO_META[kind].shortLabel}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleReplay}
              className="btn-ghost text-xs font-mono"
            >
              ↻ Rejouer le cas
            </button>
          </div>

          {/* Groq Tool-Calling Agent Inspector */}
          <AgentInspectorBox
            exhibit={exhibit}
            scenarioId={scenarioId}
            customPerturbation={customPerturbation}
            history={state.history}
            headingLevel={headingLevel === 2 ? 3 : 4}
            onApplyMotif={(suggested) => {
              setMotif(suggested);
              setError("");
              setFeedback("Motif pré-rempli par l'Agent BGH : vérifiez-le puis validez votre décision.");
            }}
          />

          {/* 1. Source Data & Calculation Rule */}
          <div className="panel rounded-2xl p-4 sm:p-5 space-y-4">
            <SubHeadingTag className="text-lg font-bold">
              1. Règle de calcul et preuve dans les données sources
            </SubHeadingTag>
            <p className="rounded-xl border border-line bg-void/60 px-3.5 py-2.5 font-mono text-xs text-ink">
              {report.ruleFormula}
            </p>
            <p className="text-sm text-muted">{report.anomalySummary}</p>

            <dl className="grid gap-3 sm:grid-cols-2 text-xs font-mono">
              <div className="rounded-xl border border-gold p-3">
                <dt className="text-muted">
                  Donnée brute reçue ({report.affectedExhibitTitle} · {report.fieldLabel})
                </dt>
                <dd className="mt-1 break-words font-semibold text-ink">
                  {report.rawValueLabel}
                </dd>
              </div>
              <div className="rounded-xl border border-climat p-3">
                <dt className="text-muted">
                  Donnée attendue après contrôle ({report.fieldLabel})
                </dt>
                <dd className="mt-1 break-words font-semibold text-ink">
                  {report.cleanValueLabel}
                </dd>
              </div>
            </dl>

            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <caption className="sr-only">
                  Décomposition des scores pour les œuvres comparées à {exhibit.title}
                </caption>
                <thead>
                  <tr className="border-b border-line font-mono text-muted">
                    <th scope="col" className="py-2 pr-3">Œuvre candidate</th>
                    <th scope="col" className="py-2 pr-3">Bonus salle</th>
                    <th scope="col" className="py-2 pr-3">Tags communs (×3)</th>
                    <th scope="col" className="py-2 pr-3">Pénalité âge</th>
                    <th scope="col" className="py-2 pr-3">Score brut</th>
                    <th scope="col" className="py-2">Score corrigé</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {report.correctedAll.slice(0, 4).map((cleanRow) => {
                    const rawRow =
                      report.initialAll.find((r) => r.id === cleanRow.id) ?? cleanRow;
                    return (
                      <tr
                        key={cleanRow.id}
                        className={rawRow.hasAnomaly ? "bg-ink/5 font-semibold" : ""}
                      >
                        <td className="py-2 pr-3">
                          {cleanRow.title}{" "}
                          {rawRow.hasAnomaly && (
                            <span className="ml-1 inline-block rounded border border-gold px-1.5 py-0.5 font-mono text-[11px] text-ink">
                              Anomalie
                            </span>
                          )}
                        </td>
                        <td className="py-2 pr-3 font-mono">
                          +{rawRow.roomBonus} → +{cleanRow.roomBonus}
                        </td>
                        <td className="py-2 pr-3 font-mono">
                          +{rawRow.tagBonus} ({rawRow.matchedRawTags.length}) → +{cleanRow.tagBonus} ({cleanRow.matchedCleanTags.length})
                        </td>
                        <td className="py-2 pr-3 font-mono">
                          −{rawRow.yearPenalty.toFixed(2).replace(".", ",")} → −{cleanRow.yearPenalty.toFixed(2).replace(".", ",")}
                        </td>
                        <td className="py-2 pr-3 font-mono">
                          {formatPts(rawRow.score)} (#{rawRow.rank})
                        </td>
                        <td className="py-2 font-mono">
                          {formatPts(cleanRow.score)} (#{cleanRow.rank})
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* 2. Side-by-side comparison Initial vs Corrected */}
          <div className="panel rounded-2xl p-4 sm:p-5 space-y-4">
            <SubHeadingTag className="text-lg font-bold">
              2. Comparaison : résultat initial vs résultat estimé après correction
            </SubHeadingTag>
            <p className="text-sm text-muted">{report.impactExplanation}</p>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-line p-4">
                <p className="hud-label">Résultat initial (flux brut)</p>
                <ol className="mt-3 space-y-2 text-sm">
                  {report.initialRanking.map((item, idx) => (
                    <li
                      key={item.id}
                      className="flex items-center justify-between gap-2 rounded-lg border border-line px-3 py-2"
                    >
                      <span>
                        <strong className="font-mono">#{idx + 1}</strong> {item.title}
                        {item.hasAnomaly && (
                          <span className="ml-2 font-mono text-xs text-muted">
                            (biaisé)
                          </span>
                        )}
                      </span>
                      <span className="font-mono text-xs font-semibold">
                        {formatPts(item.score)}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="rounded-xl border border-accent p-4">
                <p className="hud-label">Résultat estimé après correction</p>
                <ol className="mt-3 space-y-2 text-sm">
                  {report.correctedRanking.map((item, idx) => {
                    const initialPos = report.initialRanking.findIndex(
                      (r) => r.id === item.id,
                    );
                    const deltaLabel =
                      initialPos === -1
                        ? "Entrée Top 3"
                        : initialPos === idx
                          ? "="
                          : initialPos > idx
                            ? `↑ +${initialPos - idx}`
                            : `↓ −${idx - initialPos}`;
                    return (
                      <li
                        key={item.id}
                        className="flex items-center justify-between gap-2 rounded-lg border border-line px-3 py-2"
                      >
                        <span>
                          <strong className="font-mono">#{idx + 1}</strong> {item.title}{" "}
                          <span className="ml-1 font-mono text-xs text-muted">
                            ({deltaLabel})
                          </span>
                        </span>
                        <span className="font-mono text-xs font-semibold">
                          {formatPts(item.score)}
                        </span>
                      </li>
                    );
                  })}
                </ol>
              </div>
            </div>
          </div>

          {/* 3. User Decision & Traceability */}
          <div className="panel rounded-2xl p-4 sm:p-5 space-y-4">
            <SubHeadingTag className="text-lg font-bold">
              3. Votre décision et traçabilité du motif
            </SubHeadingTag>

            {activeDecision && (
              <div className="rounded-xl border border-accent p-3.5 text-sm">
                <p className="font-semibold">
                  Décision active :{" "}
                  {activeDecision.status === "accepted"
                    ? "Correction acceptée et appliquée"
                    : "Anomalie laissée à vérifier"}
                </p>
                <p className="mt-1 text-muted">
                  Motif : « {activeDecision.motif} » ·{" "}
                  {formatDateSafe(activeDecision.createdAt)}
                </p>
              </div>
            )}

            <div>
              <p className="text-xs font-mono text-muted">Suggestions rapides de motif :</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {QUICK_MOTIFS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setMotif(preset);
                      setError("");
                    }}
                    className="rounded-full border border-line px-3 py-1 text-left text-xs text-muted hover:border-accent hover:text-ink"
                  >
                    + {preset}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label htmlFor={motifInputId} className="block text-sm font-semibold">
                Motif de votre décision (obligatoire, conservé dans le journal d'audit)
              </label>
              <textarea
                id={motifInputId}
                rows={2}
                maxLength={280}
                value={motif}
                onChange={(e) => {
                  setMotif(e.target.value);
                  if (error) setError("");
                }}
                placeholder="Expliquez pourquoi vous acceptez la correction ou laissez l'anomalie à vérifier…"
                className="mt-1.5 w-full rounded-xl border border-line bg-ink/5 px-3 py-2 text-sm text-ink"
              />
            </div>

            {error && (
              <p role="alert" className="rounded-lg border border-gold px-3 py-2 text-sm font-semibold text-ink">
                {error}
              </p>
            )}

            {feedback && !error && (
              <p role="status" aria-live="polite" className="text-sm font-semibold text-ink">
                {feedback}
              </p>
            )}

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => handleDecision("accepted")}
                className="btn-primary text-sm"
              >
                Accepter la correction proposée
              </button>
              <button
                type="button"
                onClick={() => handleDecision("flagged")}
                className="btn-ghost text-sm"
              >
                Laisser l'anomalie à vérifier
              </button>
            </div>

            {exhibitHistory.length > 0 && (
              <div className="mt-4 border-t border-line pt-4">
                <p className="hud-label">
                  Historique des décisions pour cette œuvre ({exhibitHistory.length})
                </p>
                <ul className="mt-3 space-y-2 text-xs">
                  {exhibitHistory.map((entry) => (
                    <li
                      key={entry.id}
                      className="rounded-xl border border-line p-3 space-y-1"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2 font-mono">
                        <span className="font-semibold text-ink">
                          {entry.status === "accepted"
                            ? "✓ Correction acceptée"
                            : "⚠ Anomalie à vérifier"}{" "}
                          — {entry.scenarioTitle}
                        </span>
                        <span className="text-muted">
                          {formatDateSafe(entry.createdAt)}
                        </span>
                      </div>
                      <p className="text-sm text-ink">Motif : « {entry.motif} »</p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
