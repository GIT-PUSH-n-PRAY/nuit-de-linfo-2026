import { useId } from "react";
import { useSearchParams } from "react-router";
import { searchExhibits } from "../lib/search";
import { ExhibitCard3D } from "../components/ExhibitCard3D";

export function Search() {
  const [params, setParams] = useSearchParams();
  const query = params.get("q") ?? "";
  const results = searchExhibits(query);
  const inputId = useId();

  const status = !query.trim()
    ? ""
    : results.length === 0
      ? `Aucune pièce ne correspond à « ${query} ». Essayez un autre mot, par exemple un nom ou un thème.`
      : `${results.length} pièce${results.length > 1 ? "s" : ""} trouvée${results.length > 1 ? "s" : ""}`;

  return (
    <div className="mx-auto max-w-7xl px-4 pb-10 pt-24">
      <h1 className="text-4xl font-extrabold sm:text-5xl">Rechercher dans le musée</h1>

      <form role="search" className="mt-6 max-w-2xl" onSubmit={(e) => e.preventDefault()}>
        <label htmlFor={inputId} className="block text-lg font-semibold">
          Un titre, une personne, un thème
        </label>
        <input
          id={inputId}
          type="search"
          value={query}
          onChange={(e) => setParams(e.target.value ? { q: e.target.value } : {}, { replace: true })}
          placeholder="ex. : Mars, vaccin, Charpentier, recyclage"
          autoComplete="off"
          className="mt-2 w-full rounded-lg border-2 border-line bg-ink/5 px-4 py-3 text-lg focus-visible:border-accent"
        />
      </form>

      <p className="mt-4 min-h-7 text-lg font-semibold" aria-live="polite" role="status">
        {status}
      </p>

      {results.length > 0 && (
        <ul className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {results.map((e) => (
            <li key={e.id}>
              <ExhibitCard3D exhibit={e} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
