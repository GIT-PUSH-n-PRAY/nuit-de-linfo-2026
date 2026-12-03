import { Link } from "react-router";

export function NotFound() {
  return (
    <div className="mx-auto max-w-3xl px-4 pb-20 pt-32 text-center">
      <div aria-hidden="true" className="memory is-faded mx-auto mb-8 grid size-32 place-items-center rounded-full bg-void">
        <span className="memory-fallback text-6xl">🌘</span>
      </div>
      <h1 className="text-4xl font-extrabold sm:text-5xl">Ce souvenir s'est effacé…</h1>
      <p className="mt-4 text-lg text-muted">
        Cette page n'existe pas, ou plus. L'adresse est peut-être mal recopiée.
      </p>
      <p className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to="/salles" className="btn-primary">Voir le plan du musée</Link>
        <Link to="/recherche" className="btn-ghost">Rechercher une pièce</Link>
      </p>
    </div>
  );
}
