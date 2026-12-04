import { useId, useState } from "react";
import { Link } from "react-router";
import { exhibits, getExhibit } from "../../../lib/exhibits";
import { generateAgentAuditMemo } from "../agentClient";
import { DataDetectivePanel } from "../components/DataDetectivePanel";
import { decisionStore, useAuditState } from "../decisionStore";
import type { AgentMemoResponse } from "../types";

const dateTimeFormat = new Intl.DateTimeFormat("fr-FR", {
  dateStyle: "short",
  timeStyle: "medium",
});

function formatDateSafe(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : dateTimeFormat.format(d);
}

export function DataDetectivePage() {
  const { history } = useAuditState();
  const [selectedExhibitId, setSelectedExhibitId] = useState("crispr-2012");
  const [resetNotice, setResetNotice] = useState("");
  const [memoBusy, setMemoBusy] = useState(false);
  const [memoError, setMemoError] = useState("");
  const [memo, setMemo] = useState<AgentMemoResponse | null>(null);
  const [copiedMemo, setCopiedMemo] = useState(false);
  const selectId = useId();

  const selectedExhibit = getExhibit(selectedExhibitId) ?? exhibits[0];
  if (!selectedExhibit) return null;

  const acceptedCount = history.filter((h) => h.status === "accepted").length;
  const flaggedCount = history.filter((h) => h.status === "flagged").length;

  const handleReset = () => {
    decisionStore.resetAll();
    setMemo(null);
    setResetNotice(
      "Démo réinitialisée : le registre d'audit a été vidé et les cas sont prêts à être rejoués.",
    );
  };

  const handleGenerateMemo = async () => {
    setMemoBusy(true);
    setMemoError("");
    setCopiedMemo(false);
    try {
      const res = await generateAgentAuditMemo({ history });
      setMemo(res);
    } catch (err) {
      setMemoError(
        err instanceof Error
          ? err.message
          : "Impossible de générer le Procès-Verbal d'Audit IA.",
      );
    } finally {
      setMemoBusy(false);
    }
  };

  const handleCopyMemo = async () => {
    if (!memo?.markdownReport || !navigator.clipboard) return;
    try {
      await navigator.clipboard.writeText(memo.markdownReport);
      setCopiedMemo(true);
    } catch {
      setCopiedMemo(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 pt-24 sm:px-6">
      <header className="max-w-3xl space-y-3">
        <p className="hud-label">
          Défi BGH Experts & Conseils // Qualité des données, Agent IA & Traçabilité
        </p>
        <h1 className="text-4xl font-extrabold sm:text-5xl">
          Data Detective : peut-on faire confiance à ce résultat ?
        </h1>
        <p className="text-lg text-muted">
          Lors du retour temporel 2046 → 2026, certaines fiches d'œuvres comportent des doublons,
          des champs manquants ou des dates incohérentes qui faussent le classement{" "}
          <strong className="text-ink">« Dans la même veine »</strong> affiché sur chaque œuvre du musée.
          L'<strong className="text-ink">Agent Inspecteur BGH (Groq)</strong> combine outils mathématiques exacts et analyse narrative pour auditer ces résultats avec vous.
        </p>
      </header>

      {/* Jury Quickstart Banner */}
      <section
        aria-labelledby="guide-jury"
        className="glass mt-8 rounded-3xl p-6 sm:p-8"
      >
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl space-y-2">
            <h2 id="guide-jury" className="text-2xl font-bold">
              Parcours de vérification en 3 étapes (+ Agent Inspecteur IA)
            </h2>
            <ol className="list-decimal space-y-1 pl-5 text-sm text-muted">
              <li>
                <strong className="text-ink">Consulter la preuve ou lancer l'Agent BGH :</strong> examinez la formule, la donnée brute biaisée et la trace des outils appelés par l'Agent Groq.
              </li>
              <li>
                <strong className="text-ink">Rejouer et challenger :</strong> testez <em>Doublon</em>, <em>Donnée manquante</em>, <em>Donnée incohérente</em> ou cliquez sur <em>Générer un cas piège IA</em> pour créer une anomalie inédite.
              </li>
              <li>
                <strong className="text-ink">Décider, motiver et certifier :</strong> acceptez la correction ou laissez l'anomalie à vérifier avec votre motif, puis éditez le Procès-Verbal d'Audit IA ci-dessous.
              </li>
            </ol>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              to="/expo/crispr-2012#data-detective"
              viewTransition
              className="btn-primary text-sm"
            >
              Voir en situation sur CRISPR-Cas9 →
            </Link>
            <button
              type="button"
              onClick={handleReset}
              className="btn-ghost text-sm"
            >
              Réinitialiser la démo
            </button>
          </div>
        </div>

        {resetNotice && history.length === 0 && (
          <p role="status" aria-live="polite" className="mt-4 text-sm font-semibold text-ink">
            {resetNotice}
          </p>
        )}
      </section>

      {/* Interactive Simulator */}
      <section aria-labelledby="simulateur-direct" className="mt-10 space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 id="simulateur-direct" className="text-2xl font-bold">
              Contrôle interactif d'une œuvre
            </h2>
            <p className="mt-1 text-sm text-muted">
              Les décisions prises ici ou directement sur la page de l'œuvre sont synchronisées en temps réel.
            </p>
          </div>

          <div>
            <label htmlFor={selectId} className="block font-mono text-xs text-muted">
              Œuvre inspectée
            </label>
            <select
              id={selectId}
              value={selectedExhibit.id}
              onChange={(e) => {
                setSelectedExhibitId(e.target.value);
                setResetNotice("");
              }}
              className="mt-1 rounded-xl border border-line bg-panel-solid px-3.5 py-2 text-sm font-semibold text-ink"
            >
              {exhibits.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.year} — {ex.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        <DataDetectivePanel
          key={selectedExhibit.id}
          exhibit={selectedExhibit}
          defaultOpen
          headingLevel={2}
          showConsoleLink={false}
        />
      </section>

      {/* Global Audit Trail Ledger + AI Executive Memo */}
      <section aria-labelledby="registre-tracabilite" className="mt-12 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 id="registre-tracabilite" className="text-2xl font-bold">
              Registre de traçabilité des décisions ({history.length})
            </h2>
            <p className="mt-1 text-sm text-muted">
              Journal persistant conservé localement : choix retenu, motif saisi, horodatage et empreinte avant/après.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-full border border-climat px-3 py-1 font-mono text-xs">
              Corrections acceptées : {acceptedCount}
            </span>
            <span className="rounded-full border border-gold px-3 py-1 font-mono text-xs">
              À vérifier : {flaggedCount}
            </span>
            <button
              type="button"
              disabled={memoBusy}
              onClick={() => void handleGenerateMemo()}
              className="btn-primary text-xs"
            >
              {memoBusy
                ? "Synthèse IA…"
                : "📄 Générer le Procès-Verbal d'Audit IA"}
            </button>
          </div>
        </div>

        {memoError && (
          <p role="alert" className="rounded-xl border border-gold px-3 py-2 text-sm font-semibold text-ink">
            {memoError}
          </p>
        )}

        {memo && (
          <div className="glass rounded-3xl border border-accent p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-xs">
              <span className="rounded-full border border-accent px-3 py-1 font-semibold text-ink">
                {memo.provider === "groq"
                  ? `⚡ Synthèse Groq (${memo.model})`
                  : "🛡️ Synthèse déterministe"}
              </span>
              <button
                type="button"
                onClick={() => void handleCopyMemo()}
                className="btn-ghost text-xs"
              >
                {copiedMemo ? "✓ Rapport copié" : "Copier le Markdown"}
              </button>
            </div>
            <h3 className="text-xl font-bold">{memo.title}</h3>
            <p className="text-sm text-muted">{memo.executiveSummary}</p>
            <ul className="list-disc space-y-1 pl-5 text-sm">
              {memo.keyFindings.map((finding) => (
                <li key={finding}>{finding}</li>
              ))}
            </ul>
            <p className="rounded-xl border border-line p-3 text-sm">
              <strong>Recommandation de gouvernance :</strong>{" "}
              {memo.governanceRecommendation}
            </p>
          </div>
        )}

        {history.length === 0 ? (
          <div className="panel rounded-2xl p-6 text-sm text-muted">
            Aucune décision enregistrée pour le moment. Utilisez le panneau ci-dessus ou ouvrez{" "}
            <Link to="/expo/crispr-2012#data-detective" className="font-semibold text-ink underline">
              la fiche CRISPR-Cas9
            </Link>{" "}
            pour enregistrer un premier arbitrage.
          </div>
        ) : (
          <ul className="space-y-4">
            {history.map((record) => (
              <li key={record.id} className="panel rounded-2xl p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`rounded-full border px-3 py-1 font-mono text-xs font-semibold ${
                        record.status === "accepted" ? "border-climat" : "border-gold"
                      }`}
                    >
                      {record.status === "accepted"
                        ? "✓ Correction acceptée"
                        : "⚠ Anomalie laissée à vérifier"}
                    </span>
                    <Link
                      to={`/expo/${record.exhibitId}#data-detective`}
                      className="font-semibold underline"
                    >
                      {record.exhibitTitle}
                    </Link>
                    <span className="font-mono text-xs text-muted">
                      · {record.scenarioTitle}
                    </span>
                  </div>
                  <span className="font-mono text-xs text-muted">
                    {formatDateSafe(record.createdAt)}
                  </span>
                </div>

                <p className="text-base">
                  <strong className="font-semibold">Motif enregistré :</strong> « {record.motif} »
                </p>

                <dl className="grid gap-2 pt-1 font-mono text-xs text-muted md:grid-cols-2">
                  <div className="rounded-lg border border-line p-2.5">
                    <dt className="font-semibold text-ink">Classement initial (avant)</dt>
                    <dd className="mt-1">{record.initialSummary}</dd>
                  </div>
                  <div className="rounded-lg border border-line p-2.5">
                    <dt className="font-semibold text-ink">Classement estimé (après)</dt>
                    <dd className="mt-1">{record.correctedSummary}</dd>
                  </div>
                </dl>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
