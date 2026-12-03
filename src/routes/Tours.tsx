import { Link } from "react-router";
import { tours } from "../lib/tours";
import { getExhibit } from "../lib/exhibits";
import { getRoom } from "../lib/rooms";

export function Tours() {
  return (
    <div className="mx-auto max-w-7xl px-4 pb-10 pt-24">
      <h1 className="text-4xl font-extrabold sm:text-5xl">Visites guidées</h1>
      <p className="mt-3 max-w-2xl text-lg text-muted">
        Laissez-vous guider d'une pièce à l'autre. Vous pouvez quitter une visite à tout moment.
      </p>

      <ul className="mt-8 grid gap-6 md:grid-cols-2">
        {tours.map((tour) => (
          <li key={tour.id} className="panel rounded-2xl flex flex-col gap-4 p-6">
            <h2 className="text-2xl font-bold">{tour.name}</h2>
            <p className="text-lg">{tour.description}</p>
            <ol className="list-decimal space-y-1 pl-6 text-muted">
              {tour.exhibits.map((id) => {
                const e = getExhibit(id);
                return e ? (
                  <li key={id}>
                    {e.title} <span className="whitespace-nowrap">({e.year}, {getRoom(e.room)?.name})</span>
                  </li>
                ) : null;
              })}
            </ol>
            <p className="mt-auto pt-2">
              <Link to={`/visite/${tour.id}`} viewTransition className="btn-primary">
                Commencer : {tour.name}
              </Link>
            </p>
          </li>
        ))}
      </ul>
    </div>
  );
}
