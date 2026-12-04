import { useState } from "react";
import { Link, NavLink, useLocation } from "react-router";
import { DefiNavSlot } from "../defis";
import { useA11ySettings } from "../hooks/useA11ySettings";
import { A11yToolbar } from "./A11yToolbar";
import { MemoryProgress } from "./MemoryProgress";

const NAV = [
  { to: "/portail", label: "Le portail" },
  { to: "/salles", label: "Les salles" },
  { to: "/frise", label: "La frise" },
  { to: "/", label: "Hall 3D" },
  { to: "/visites", label: "Visites guidées" },
  { to: "/recherche", label: "Rechercher" },
  { to: "/expo-temporaire", label: "Expo temporaire" },
  { to: "/a-propos", label: "À propos" },
];

function Logo() {
  return (
    <svg aria-hidden="true" width="30" height="30" viewBox="0 0 32 32" className="shrink-0">
      <circle cx="16" cy="16" r="7" fill="var(--color-gold)" />
      <ellipse cx="16" cy="16" rx="14" ry="5" fill="none" stroke="var(--color-accent)" strokeWidth="1.6" transform="rotate(-24 16 16)" />
      <circle cx="27" cy="9.5" r="1.6" fill="var(--color-accent)" />
    </svg>
  );
}

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `block whitespace-nowrap rounded-full px-2.5 py-2 text-sm font-semibold transition-colors ${
    isActive ? "bg-ink/10 text-ink shadow-[inset_0_0_0_1px_var(--color-line)]" : "text-muted hover:text-ink"
  }`;

/** One thin translucent bar floating over the scene: navigation, memory gauge, display settings. */
export function FloatingHud() {
  const { pathname } = useLocation();
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const menuOpen = menuFor === pathname; // closes itself on navigation
  const { settings, update } = useA11ySettings();

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-50 px-2 pt-2 sm:px-4 sm:pt-3">
      <div className="glass pointer-events-auto mx-auto flex h-14 max-w-[112rem] items-center gap-2 rounded-2xl pl-3 pr-2 sm:gap-3">
        <Link to="/" viewTransition className="flex shrink-0 items-center gap-2 whitespace-nowrap rounded-lg pr-1 font-display text-lg font-extrabold tracking-tight">
          <Logo />
          <span className="hidden min-[400px]:inline">Musée du Futur</span>
          <span className="sr-only min-[400px]:hidden">Musée du Futur, accueil</span>
        </Link>

        {/* the full row from 1664 px, where its ten links fit beside the gauge and settings; the Menu below */}
        <nav aria-label="Navigation principale" className="hidden min-w-0 min-[104rem]:block">
          <ul className="flex items-center gap-0.5">
            {NAV.map((item) => (
              <li key={item.to}>
                <NavLink to={item.to} viewTransition className={linkClass}>
                  {item.label}
                </NavLink>
              </li>
            ))}
            <DefiNavSlot />
          </ul>
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-1.5 sm:gap-2">
          <MemoryProgress />
          <button
            type="button"
            aria-pressed={settings.view2d}
            onClick={() => update({ view2d: !settings.view2d })}
            className="hidden h-10 items-center gap-1.5 whitespace-nowrap rounded-full border border-line px-3 text-sm font-semibold text-ink hover:border-accent aria-pressed:border-accent aria-pressed:bg-accent/15 md:flex"
          >
            <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6">
              <rect x="2" y="3" width="12" height="10" rx="1.5" />
              <path d="M2 6.5h12" />
            </svg>
            Vue 2D
          </button>
          <A11yToolbar />
          <button
            type="button"
            className="flex h-10 items-center gap-2 rounded-full border border-line px-3 text-sm font-semibold hover:border-accent min-[104rem]:hidden"
            aria-expanded={menuOpen}
            aria-controls="menu-principal"
            onClick={() => setMenuFor(menuOpen ? null : pathname)}
          >
            <svg aria-hidden="true" width="18" height="18" viewBox="0 0 20 20" fill="currentColor">
              <rect y="3" width="20" height="2" rx="1" />
              <rect y="9" width="20" height="2" rx="1" />
              <rect y="15" width="20" height="2" rx="1" />
            </svg>
            Menu
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav id="menu-principal" aria-label="Navigation principale" className="glass pointer-events-auto mx-auto mt-2 max-w-[112rem] rounded-2xl p-2 min-[104rem]:hidden">
          <ul className="grid gap-1 sm:grid-cols-2">
            {NAV.map((item) => (
              <li key={item.to}>
                <NavLink to={item.to} viewTransition className={({ isActive }) => `${linkClass({ isActive })} text-base`}>
                  {item.label}
                </NavLink>
              </li>
            ))}
            <li className="md:hidden">
              <button
                type="button"
                aria-pressed={settings.view2d}
                onClick={() => update({ view2d: !settings.view2d })}
                className="w-full rounded-full px-3 py-2 text-left text-base font-semibold text-muted hover:text-ink aria-pressed:text-ink"
              >
                Vue 2D {settings.view2d ? "(activée)" : ""}
              </button>
            </li>
            <DefiNavSlot />
          </ul>
        </nav>
      )}
    </header>
  );
}
