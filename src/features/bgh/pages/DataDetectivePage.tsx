import { useId, useState } from "react";
import { Link } from "react-router";
import { exhibits, getExhibit } from "../../../lib/exhibits";
import { DataDetectivePanel } from "../components/DataDetectivePanel";
import { decisionStore, useAuditState } from "../decisionStore";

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
  const selectId = useId();

  const selectedExhibit = getExhibit(selectedExhibitId) ?? exhibits[0];
  if (!selectedExhibit) return null;
  const acceptedCount = history.filter((h) => h.status === "accepted").length;
  const flaggedCount = history.filter((h) => h.status === "flagged").length;

  const handleReset = () => {
    decisionStore.resetAll();
    setResetNotice("Démo réinitialisée : le registre d'audit a été vidé et les cas sont prêts à être rejoués.");
  };

  return (
    <div className="mx-auto max-w-7xl px-4 pb-16 pt-24 sm:px-6">
      <header className="max-w-3xl space-y-3">
        <p className="hud-label">
          Défi BGH Experts & Conseils // Qualité des données & Traçabilité
        </p>
        <h1 className="text-4xl font-extrabold sm:text-5xl">
          Data Detective : peut-on faire confiance à ce résultat ?
        </h1>
        <p className="text-lg text-muted">
          Lors du retour temporel 2046 → 2026, certaines fiches d'œuvres comportent des doublons,
          des champs manquants ou des dates incohérentes qui faussent le classement{" "}
          <strong className="text-ink">« Dans la même veine »</strong> affiché sur chaque œuvre du musée.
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
              Parcours de vérification en 3 étapes
            </h2>
            <ol className="list-decimal space-y-1 pl-5 text-sm text-muted">
              <li>
                <strong className="text-ink">Consulter la preuve :</strong> examinez la formule de score et la donnée brute biaisée (ex. tag « biologie » indexé 3 fois sur l'enzyme plastique).
              </li>
              <li>
                <strong className="text-ink">Rejouer et comparer :</strong> basculez entre <em>Doublon</em>, <em>Donnée manquante</em> et <em>Donnée incohérente</em> pour observer l'écart entre le résultat initial et le résultat corrigé.
              </li>
              <li>
                <strong className="text-ink">Décider et tracer :</strong> acceptez la correction (met à jour les cartes recommandées en direct) ou laissez l'anomalie à vérifier avec votre motif horodaté.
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

        {resetNotice && (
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

      {/* Global Audit Trail Ledger */}
      <section aria-labelledby="registre-tracabilite" className="mt-12 space-y-6">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <div>
            <h2 id="registre-tracabilite" className="text-2xl font-bold">
              Registre de traçabilité des décisions ({history.length})
            </h2>
            <p className="mt-1 text-sm text-muted">
              Journal persistant conservé localement : choix retenu, motif saisi, horodatage et empreinte avant/après.
            </p>
          </div>

          <div className="flex flex-wrap gap-3 font-mono text-xs">
            <span className="rounded-full border border-climat px-3 py-1">
              Corrections acceptées : {acceptedCount}
            </span>
            <span className="rounded-full border border-gold px-3 py-1">
              À vérifier : {flaggedCount}
            </span>
          </div>
        </div>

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
