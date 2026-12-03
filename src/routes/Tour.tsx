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

  const nav = (
    <nav aria-label="Étapes de la visite" className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-4">
      {prevId ? (
        <Link to={stepLink(step - 1)} viewTransition className="btn-secondary">
          Pièce précédente
        </Link>
      ) : (
        <Link to="/visites" viewTransition className="btn-secondary">Toutes les visites</Link>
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
    <div className={tour.accessible ? "tour-accessible" : ""}>
      <div className="border-b border-nuit/10 bg-cartel">{nav}</div>
      <ExhibitDetail
        key={exhibit.id}
        exhibit={exhibit}
        showRelated={false}
        audioFirst={tour.accessible}
        context={<p className="mb-2 font-semibold text-gris">{tour.name}</p>}
      />
      <div className="border-t border-nuit/10 bg-cartel">{nav}</div>
    </div>
  );
}
