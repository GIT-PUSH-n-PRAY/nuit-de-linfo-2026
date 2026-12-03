import { useState } from "react";
import { Link, NavLink, Outlet, ScrollRestoration, useLocation } from "react-router";
import { A11yToolbar } from "../components/A11yToolbar";
import { MemoryProgress } from "../components/MemoryProgress";
import { DefiNavSlot } from "../defis";
import { useRouteFocus } from "../hooks/useRouteFocus";

const NAV = [
  { to: "/salles", label: "Les salles" },
  { to: "/frise", label: "La frise" },
  { to: "/visites", label: "Visites guidées" },
  { to: "/recherche", label: "Rechercher" },
  { to: "/hall-3d", label: "Hall 3D" },
  { to: "/expo-temporaire", label: "Expo temporaire" },
  { to: "/a-propos", label: "À propos" },
];

export function Layout() {
  useRouteFocus();
  const { pathname } = useLocation();
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const menuOpen = menuFor === pathname; // closes itself on navigation

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#contenu"
        className="sr-only-focusable fixed left-2 top-2 z-[100] rounded bg-lune px-4 py-2 font-bold text-nuit"
      >
        Aller au contenu
      </a>

      <header className="on-dark bg-nuit text-cartel">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-3">
          <Link to="/" viewTransition className="flex items-center gap-2 font-display text-xl font-extrabold tracking-tight">
            <svg aria-hidden="true" width="28" height="28" viewBox="0 0 32 32">
              <path d="M20 4a12 12 0 1 0 8 21A14 14 0 0 1 20 4z" fill="var(--color-lune)" />
            </svg>
            Le Musée du Futur
          </Link>
          <div className="flex items-center gap-4">
            <MemoryProgress />
            <A11yToolbar />
          </div>
        </div>

        <nav aria-label="Navigation principale" className="border-t border-white/10">
          <div className="mx-auto max-w-7xl px-4">
            <button
              type="button"
              className="my-2 flex items-center gap-2 rounded px-2 py-1 font-semibold text-lune md:hidden"
              aria-expanded={menuOpen}
              aria-controls="menu-principal"
              onClick={() => setMenuFor(menuOpen ? null : pathname)}
            >
              <svg aria-hidden="true" width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
                <rect y="3" width="20" height="2" rx="1" /><rect y="9" width="20" height="2" rx="1" /><rect y="15" width="20" height="2" rx="1" />
              </svg>
              Menu
            </button>
            <ul
              id="menu-principal"
              className={`${menuOpen ? "flex" : "hidden"} flex-col gap-1 pb-3 md:flex md:flex-row md:flex-wrap md:gap-1 md:pb-0`}
            >
              {NAV.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    viewTransition
                    className={({ isActive }) =>
                      `block border-b-[3px] px-3 py-2.5 font-semibold ${
                        isActive ? "border-lune text-lune" : "border-transparent text-mur hover:text-cartel"
                      }`
                    }
                  >
                    {item.label}
                  </NavLink>
                </li>
              ))}
              <DefiNavSlot />
            </ul>
          </div>
        </nav>
      </header>

      <main id="contenu" className="flex-1">
        <Outlet />
      </main>

      <footer className="on-dark bg-nuit text-mur">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-4 py-6 text-sm md:flex-row md:justify-between">
          <p>Un musée imaginé pendant la Nuit de l'Info 2026, la 20ᵉ édition.</p>
          <p>
            <Link to="/a-propos" className="underline hover:text-lune">Accessibilité et crédits</Link>
          </p>
        </div>
      </footer>
      {/* key by path: a fresh page load must not inherit another page's saved position */}
      <ScrollRestoration getKey={(loc) => loc.pathname + loc.search} />
    </div>
  );
}
