import type { ReactNode } from "react";
import { Link, NavLink } from "react-router";
import type { Exhibit } from "../lib/types";

/** "Casino du Temps" in the museum's main navigation (desktop bar and mobile menu). */
export function DefiNavSlot(): ReactNode {
  return (
    <li>
      <NavLink
        to="/casino"
        viewTransition
        className={({ isActive }) =>
          `block whitespace-nowrap rounded-full px-2.5 py-2 text-sm font-semibold transition-colors ${
            isActive ? "bg-ink/10 text-ink shadow-[inset_0_0_0_1px_var(--color-line)]" : "text-gold hover:text-ink"
          }`
        }
      >
        Casino du Temps
      </NavLink>
    </li>
  );
}

/** Under every exhibit: play this exhibit's year at MNÉMO's table. */
export function DefiExhibitSlot({ exhibit }: { exhibit: Exhibit }): ReactNode {
  return (
    <p className="text-muted">
      Vrai souvenir ou invention de l'IA&nbsp;?{" "}
      <Link to={`/casino?annee=${exhibit.year}`} viewTransition className="font-semibold text-gold underline underline-offset-4 hover:text-ink">
        Défier MNÉMO à la roulette du temps
        <span className="sr-only"> (depuis {exhibit.year})</span> →
      </Link>
    </p>
  );
}
