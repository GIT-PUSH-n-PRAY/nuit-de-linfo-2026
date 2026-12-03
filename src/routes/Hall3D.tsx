import { Suspense, useEffect, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { Link, useNavigate } from "react-router";
import { ExhibitImage } from "../components/ExhibitImage";
import { RealBadge } from "../components/RealBadge";
import { roomStyle } from "../components/roomStyle";
import HallScene3D from "../components/three/HallScene3D";
import { hallExhibits, MODEL_URL, proceduralSlots, type Slot } from "../three/hallLayout";
import { hasWebGL, useView2D } from "../hooks/useReducedMotion";
import { useVisited } from "../hooks/useVisited";
import { getRoom, rooms } from "../lib/rooms";

/** The hall without WebGL: the same pieces, as an editorial list by universe. */
function HallList() {
  return (
    <div className="mx-auto max-w-7xl px-4 pb-10 pt-24">
      <p className="hud-label">Hall // vue 2D</p>
      <h1 className="mt-2 text-4xl font-extrabold sm:text-5xl">Le hall de l'observatoire</h1>
      <p className="mt-3 max-w-2xl text-lg text-muted">
        La vue 2D est activée : le hall est présenté sous forme de liste. Toutes les œuvres sont aussi dans les salles.
      </p>
      <div className="mt-8 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {rooms.map((room) => (
          <section key={room.id} aria-labelledby={`hall-${room.id}`} className="panel rounded-2xl p-5" style={roomStyle(room.id)}>
            <h2 id={`hall-${room.id}`} className="text-xl font-bold">
              <span aria-hidden="true">{room.emoji} </span>
              {room.name}
            </h2>
            <ul className="mt-3 space-y-2">
              {hallExhibits
                .filter((e) => e.room === room.id)
                .map((e) => (
                  <li key={e.id}>
                    <Link to={`/expo/${e.id}`} viewTransition className="underline hover:text-[var(--room)]">
                      {e.year} : {e.title}
                    </Link>
                  </li>
                ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}

export function Hall3D() {
  const navigate = useNavigate();
  const { isVisited } = useVisited();
  const view2d = useView2D();
  const [mode, setMode] = useState<"checking" | "glb" | "procedural">("checking");
  const [glbSlots, setGlbSlots] = useState<Slot[] | null>(null);
  const [focusedId, setFocusedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [drawer, setDrawer] = useState(true);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  // Use the Blender model only if it really exists (a missing file comes back as the HTML page).
  useEffect(() => {
    let alive = true;
    fetch(MODEL_URL, { method: "HEAD" })
      .then((r) => {
        const type = r.headers.get("content-type") ?? "";
        if (alive) setMode(r.ok && !type.includes("text/html") ? "glb" : "procedural");
      })
      .catch(() => alive && setMode("procedural"));
    return () => {
      alive = false;
    };
  }, []);

  const procedural = useMemo(() => proceduralSlots(), []);
  const slots = mode === "glb" && glbSlots?.length ? glbSlots : procedural;
  const open = (id: string) => navigate(`/expo/${id}`, { viewTransition: true });

  if (view2d || !hasWebGL()) return <HallList />;

  const onListKey = (e: KeyboardEvent<HTMLUListElement>) => {
    const i = buttons.current.findIndex((b) => b === document.activeElement);
    if (i < 0) return;
    const delta = e.key === "ArrowDown" || e.key === "ArrowRight" ? 1 : e.key === "ArrowUp" || e.key === "ArrowLeft" ? -1 : 0;
    if (!delta) return;
    e.preventDefault();
    buttons.current[(i + delta + slots.length) % slots.length]?.focus();
  };

  const shown = slots.find((s) => s.exhibit.id === (hoveredId ?? focusedId))?.exhibit;
  const shownRoom = shown ? getRoom(shown.room) : undefined;

  return (
    <div className="fixed inset-0 overflow-hidden">
      {mode !== "checking" && (
        <Suspense fallback={<p className="grid h-full place-items-center font-mono text-sm text-muted" role="status">Le hall se charge…</p>}>
          <div className="absolute inset-0">
            <HallScene3D
              mode={mode}
              slots={slots}
              focusedId={focusedId}
              hoveredId={hoveredId}
              isVisited={isVisited}
              onGlbSlots={setGlbSlots}
              onOpen={open}
              onHover={setHoveredId}
            />
          </div>
        </Suspense>
      )}

      <div className="pointer-events-none absolute left-3 top-20 max-w-sm sm:left-6 sm:top-24">
        <div className="pointer-events-auto">
          <p className="hud-label">Hall // observatoire</p>
          <h1 className="mt-2 text-4xl font-extrabold sm:text-5xl">Le hall</h1>
          <p className="mt-2 hidden text-muted sm:block">
            Glissez pour regarder autour de vous, cliquez sur un hologramme pour l'ouvrir. Au clavier, parcourez la liste
            des pièces : la caméra vous suit.
          </p>
        </div>
      </div>

      {/* floating label of the exhibit being looked at */}
      {shown && (
        <div className="pointer-events-none absolute inset-x-3 bottom-4 sm:inset-x-auto sm:bottom-6 sm:left-6 sm:w-[24rem]" style={roomStyle(shown.room)}>
          <div key={shown.id} className="glass rise pointer-events-auto flex gap-3 rounded-2xl p-3">
            <ExhibitImage exhibit={shown} faded={!isVisited(shown.id)} className="hidden aspect-[16/10] w-28 shrink-0 rounded-xl sm:block" />
            <div className="min-w-0">
              <p className="font-mono text-xs text-[var(--room)]">
                {shown.year} — {shownRoom?.name}
              </p>
              <p className="font-display text-lg font-bold leading-tight">{shown.title}</p>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <RealBadge real={shown.real} />
                <Link to={`/expo/${shown.id}`} viewTransition className="text-sm font-semibold text-accent underline">
                  Ouvrir la fiche
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* retractable drawer: the keyboard route through the hall */}
      <nav aria-label="Pièces du hall" className="pointer-events-none absolute bottom-28 right-3 top-20 flex w-[min(19rem,calc(100vw-1.5rem))] flex-col items-end sm:bottom-6 sm:right-6 sm:top-24">
        <button
          type="button"
          aria-expanded={drawer}
          aria-controls="hall-drawer"
          onClick={() => setDrawer((d) => !d)}
          className="glass pointer-events-auto flex h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold"
        >
          {drawer ? "Masquer les pièces" : `Pièces exposées (${slots.length})`}
        </button>
        <div id="hall-drawer" hidden={!drawer} className="glass pointer-events-auto mt-2 flex min-h-0 w-full flex-col rounded-2xl p-2">
          <ul className="scroll-dark flex min-h-0 flex-col gap-0.5 overflow-y-auto" onKeyDown={onListKey}>
            {slots.map((s, i) => (
              <li key={s.exhibit.id} style={roomStyle(s.exhibit.room)}>
                <button
                  ref={(el) => {
                    buttons.current[i] = el;
                  }}
                  type="button"
                  onFocus={() => setFocusedId(s.exhibit.id)}
                  onMouseEnter={() => setFocusedId(s.exhibit.id)}
                  onClick={() => open(s.exhibit.id)}
                  className={`flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left hover:bg-ink/5 ${focusedId === s.exhibit.id ? "bg-ink/10" : ""}`}
                >
                  <span aria-hidden="true" className={`size-2 shrink-0 rounded-full bg-[var(--room)] ${isVisited(s.exhibit.id) ? "" : "opacity-40"}`} />
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{s.exhibit.title}</span>
                    <span className="block font-mono text-xs text-muted">
                      {s.exhibit.year}
                      {!isVisited(s.exhibit.id) && " · souvenir effacé"}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          <button type="button" onClick={() => setFocusedId(null)} className="mt-1 rounded-xl px-3 py-2 text-left text-sm font-semibold text-accent hover:bg-ink/5">
            Revenir à la vue d'ensemble
          </button>
        </div>
      </nav>
    </div>
  );
}

// React Router `lazy` expects a named `Component` export
export { Hall3D as Component };
