import { Link, useParams, useSearchParams } from "react-router";
import { ExhibitDetail } from "../components/ExhibitDetail";
import { getExhibit } from "../lib/exhibits";
import { getTour, next, prev } from "../lib/tours";
import { NotFound } from "./NotFound";

export function Tour() {
  const { tourId } = useParams();
  const [params] = useSearchParams();
  const tour = getTour(tourId);
  if (!tour) return <NotFound />;

  const step = Math.min(Math.max(Number(params.get("etape")) || 1, 1), tour.exhibits.length);
  const exhibit = getExhibit(tour.exhibits[step - 1]);
  if (!exhibit) return <NotFound />;

  const prevId = prev(tour.id, exhibit.id);
  const nextId = next(tour.id, exhibit.id);
  const stepLink = (n: number) => `/visite/${tour.id}?etape=${n}`;

  const nav = (where: "haut" | "bas") => (
    <nav aria-label={where === "haut" ? "Étapes de la visite" : "Étapes de la visite, bas de page"} className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4">
      {prevId ? (
        <Link to={stepLink(step - 1)} viewTransition className="btn-ghost">
          Pièce précédente
        </Link>
      ) : (
        <Link to="/visites" viewTransition className="btn-ghost">Toutes les visites</Link>
      )}
      <p className="font-semibold" aria-current="step">
        Étape {step} / {tour.exhibits.length}
      </p>
      {nextId ? (
        <Link to={stepLink(step + 1)} viewTransition className="btn-primary">
          Pièce suivante
        </Link>
      ) : (
        <Link to="/salles" viewTransition className="btn-primary">Fin de la visite : explorer les salles</Link>
      )}
    </nav>
  );

  return (
    <div className={`pt-20 ${tour.accessible ? "tour-accessible" : ""}`}>
      <div className="px-4 sm:px-6"><div className="glass mx-auto max-w-7xl rounded-2xl">{nav("haut")}</div></div>
      <ExhibitDetail
        key={exhibit.id}
        exhibit={exhibit}
        showRelated={false}
        audioFirst={tour.accessible}
        context={<p className="hud-label mb-3">Visite guidée // {tour.name}</p>}
      />
      <div className="px-4 pb-6 sm:px-6"><div className="glass mx-auto max-w-7xl rounded-2xl">{nav("bas")}</div></div>
    </div>
  );
}
