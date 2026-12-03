import { isRouteErrorResponse, useRouteError } from "react-router";
import { NotFound } from "./NotFound";

/** Router errorElement: shown when a page throws. Rendered outside the layout, so it stays self-contained. */
export function CrashPage() {
  const error = useRouteError();
  if (isRouteErrorResponse(error) && error.status === 404) {
    return (
      <main id="contenu">
        <NotFound />
      </main>
    );
  }
  if (import.meta.env.DEV) console.error(error);

  return (
    <main id="contenu" className="mx-auto max-w-3xl px-4 pb-20 pt-32 text-center">
      <h1 className="font-display text-4xl font-extrabold">Une salle du musée ne s'est pas ouverte</h1>
      <p className="mt-4 text-lg">
        Une erreur a empêché cette page de s'afficher. Rechargez la page, ou revenez à l'entrée du musée.
      </p>
      <p className="mt-8">
        <a href="/" className="btn-primary">Revenir à l'entrée</a>
      </p>
    </main>
  );
}
