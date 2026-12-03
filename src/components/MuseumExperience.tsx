import { lazy, Suspense, useCallback, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Link } from "react-router";
import { useA11ySettings } from "../hooks/useA11ySettings";
import { useWarp, useWarpLink } from "../hooks/useCosmos";
import { useVisited } from "../hooks/useVisited";
import { WINGS, type Wing } from "../lib/era";
import { getRoom } from "../lib/rooms";
import type { Exhibit } from "../lib/types";
import { ENTRY_Z, museumLayout, OVERVIEW_Z } from "../three/museumLayout";
import { ExhibitImage } from "./ExhibitImage";
import { RealBadge } from "./RealBadge";
import { roomStyle } from "./roomStyle";

const MuseumScene = lazy(() => import("./three/museum/MuseumScene"));

/** High-contrast switch to the semantic 2D page, readable over any part of the 3D scene. */
export function View2DButton() {
  const { update } = useA11ySettings();
  return (
    <button
      type="button"
      onClick={() => update({ view2d: true })}
      className="inline-flex h-10 items-center gap-2 rounded-full bg-white px-4 text-sm font-bold text-slate-950 shadow-lg ring-2 ring-white hover:bg-amber-100 focus-visible:outline-offset-4"
    >
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8">
        <rect x="2" y="3" width="12" height="10" rx="1.5" />
        <path d="M2 6.5h12" />
      </svg>
      Vue 2D accessible
    </button>
  );
}

interface Props {
  exhibits: Exhibit[];
  label: string;
  title: ReactNode;
  intro: string;
  /** colour of the observatory's lit edges (the room's, or the museum's cyan) */
  accent: string;
  /** extra HUD under the title (room selector…) */
  children?: ReactNode;
}

/**
 * A full-screen walk through a gallery: the 3D museum fills the viewport, the interface floats over
 * it in glass. The drawer is the keyboard route: focusing an exhibit brings the camera to it.
 */
export function MuseumExperience({ exhibits, label, title, intro, accent, children }: Props) {
  const { isVisited } = useVisited();
  const warp = useWarp();
  const warpLink = useWarpLink();
  const layout = useMemo(() => museumLayout(exhibits), [exhibits]);
  const stations = layout.stations;
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [drawer, setDrawer] = useState(true);
  const [wing, setWing] = useState<Wing>(stations[0]?.wing ?? "archives");
  const walk = useRef(OVERVIEW_Z);
  const drag = useRef<{ y: number; walk: number; moved: boolean } | null>(null);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  const jumpTo = useCallback(
    (e: Exhibit) => warp(`/expo/${e.id}`, { year: e.year, color: getRoom(e.room)?.nebula[0] }),
    [warp],
  );
  const clampWalk = (z: number) => Math.min(OVERVIEW_Z, Math.max(layout.endZ + 7, z));
  const leaveFocus = () => {
    const s = stations.find((x) => x.exhibit.id === focusedId);
    if (s) walk.current = clampWalk(s.z + 3);
    setFocusedId(null);
  };

  // first click on an exhibit brings it closer, a second click opens it
  const onSelect = (id: string) => {
    if (drag.current?.moved) return;
    const e = exhibits.find((x) => x.id === id);
    if (!e) return;
    if (focusedId === id) jumpTo(e);
    else setFocusedId(id);
  };

  const onListKey = (e: KeyboardEvent<HTMLUListElement>) => {
    const i = buttons.current.findIndex((b) => b === document.activeElement);
    if (i < 0) return;
    const delta = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0;
    if (!delta) return;
    e.preventDefault();
    buttons.current[(i + delta + stations.length) % stations.length]?.focus();
  };

  const shown = exhibits.find((x) => x.id === (hoveredId ?? focusedId));
  const shownRoom = shown ? getRoom(shown.room) : undefined;
  const depth = Math.round(ENTRY_Z - layout.endZ);

  return (
    <div
      className="fixed inset-0 touch-none overflow-hidden"
      onWheel={(e) => {
        if (focusedId) leaveFocus();
        walk.current = clampWalk(walk.current - e.deltaY * 0.012);
      }}
      onPointerDown={(e) => {
        if ((e.target as Element).closest("a, button, input, nav, [data-hud]")) return;
        drag.current = { y: e.clientY, walk: walk.current, moved: false };
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d || !(e.buttons & 1)) return;
        const dy = e.clientY - d.y;
        if (Math.abs(dy) > 6) {
          if (!d.moved && focusedId) leaveFocus();
          d.moved = true;
          walk.current = clampWalk(d.walk + dy * 0.04);
        }
      }}
      onPointerUp={() => {
        // let the click that ends a drag be ignored, then forget the drag
        window.setTimeout(() => (drag.current = null), 0);
      }}
    >
      <Suspense fallback={<p className="grid h-full place-items-center font-mono text-sm text-muted" role="status">Le musée se construit…</p>}>
        <div className="absolute inset-0">
          <MuseumScene
            layout={layout}
            focusedId={focusedId}
            hoveredId={hoveredId}
            accent={accent}
            walk={walk}
            isVisited={isVisited}
            withWhale={exhibits.some((e) => e.room === "espace")}
            onHover={setHoveredId}
            onSelect={onSelect}
            onWing={setWing}
          />
        </div>
      </Suspense>

      {/* title panel, top left: the only text in this corner */}
      <div data-hud className="pointer-events-none absolute left-3 top-20 w-[min(26rem,calc(100vw-1.5rem))] sm:left-6 sm:top-24">
        <div className="glass pointer-events-auto rounded-2xl p-4">
          <p className="hud-label">{label}</p>
          <h1 className="mt-1 text-3xl font-extrabold leading-tight sm:text-4xl">{title}</h1>
          <p className="mt-2 hidden text-sm text-muted sm:block">{intro}</p>
          <p className="mt-3 flex flex-wrap items-center gap-2 text-sm">
            <span className={`inline-block size-2 rounded-full ${wing === "archives" ? "bg-gold" : "bg-accent"}`} aria-hidden="true" />
            <span>
              {WINGS[wing].name} <span className="font-mono text-xs text-muted">{WINGS[wing].years}</span>
            </span>
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <View2DButton />
            <span className="hidden font-mono text-xs text-muted sm:inline">molette ou glisser : avancer · {depth} m</span>
          </div>
          {children}
        </div>
      </div>

      {/* the exhibit being looked at */}
      {shown && (
        <div data-hud className="pointer-events-none absolute inset-x-3 bottom-4 sm:inset-x-auto sm:bottom-6 sm:left-6 sm:w-[26rem]" style={roomStyle(shown.room)}>
          <div key={shown.id} className="glass rise pointer-events-auto flex gap-3 rounded-2xl p-3">
            <ExhibitImage exhibit={shown} faded={!isVisited(shown.id)} className="hidden aspect-[16/10] w-28 shrink-0 rounded-xl sm:block" />
            <div className="min-w-0">
              <p className="font-mono text-xs text-[var(--room)]">
                {shown.year} — {shownRoom?.name}
              </p>
              <p className="font-display text-lg font-bold leading-tight">{shown.title}</p>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <RealBadge real={shown.real} />
                <Link
                  to={`/expo/${shown.id}`}
                  onClick={warpLink(`/expo/${shown.id}`, { year: shown.year, color: shownRoom?.nebula[0] })}
                  className="text-sm font-semibold text-accent underline"
                >
                  Ouvrir la fiche
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* retractable drawer: the keyboard route through the gallery */}
      <nav
        data-hud
        aria-label="Pièces exposées"
        className="pointer-events-none absolute bottom-32 right-3 top-20 flex w-[min(19rem,calc(100vw-1.5rem))] flex-col items-end sm:bottom-6 sm:right-6 sm:top-24"
      >
        <button
          type="button"
          aria-expanded={drawer}
          aria-controls="museum-drawer"
          onClick={() => setDrawer((d) => !d)}
          className="glass pointer-events-auto flex h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold"
        >
          {drawer ? "Masquer les pièces" : `Pièces exposées (${stations.length})`}
        </button>
        <div id="museum-drawer" hidden={!drawer} className="glass pointer-events-auto mt-2 flex min-h-0 w-full flex-col rounded-2xl p-2">
          <ul className="scroll-dark flex min-h-0 flex-col gap-0.5 overflow-y-auto" onKeyDown={onListKey}>
            {stations.map((s, i) => {
              const e = s.exhibit;
              const newWing = i === 0 || stations[i - 1]?.wing !== s.wing;
              return (
                <li key={e.id} style={roomStyle(e.room)}>
                  {newWing && (
                    <p className="px-3 pb-1 pt-2 font-mono text-[0.7rem] uppercase tracking-widest text-muted">
                      {WINGS[s.wing].name}
                    </p>
                  )}
                  <button
                    ref={(el) => {
                      buttons.current[i] = el;
                    }}
                    type="button"
                    onFocus={() => setFocusedId(e.id)}
                    onMouseEnter={() => setFocusedId(e.id)}
                    onClick={() => jumpTo(e)}
                    className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left hover:bg-ink/5 ${focusedId === e.id ? "bg-ink/10" : ""}`}
                  >
                    <span aria-hidden="true" className={`size-2 shrink-0 rounded-full bg-[var(--room)] ${isVisited(e.id) ? "" : "opacity-40"}`} />
                    <span className="min-w-0">
                      <span className="block truncate font-semibold">{e.title}</span>
                      <span className="block font-mono text-xs text-muted">
                        {e.year}
                        {e.model3d && " · objet 3D"}
                        {!isVisited(e.id) && " · souvenir effacé"}
                      </span>
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <button
            type="button"
            onClick={() => {
              walk.current = OVERVIEW_Z;
              setFocusedId(null);
            }}
            className="mt-1 rounded-xl px-3 py-2 text-left text-sm font-semibold text-accent hover:bg-ink/5"
          >
            Revenir à l'entrée
          </button>
        </div>
      </nav>
    </div>
  );
}

