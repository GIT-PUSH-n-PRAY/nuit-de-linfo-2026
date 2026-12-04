import { lazy, Suspense, useState } from "react";
import { createCoffeeLink } from "../features/coffee/coffeeLink";
import { Link } from "react-router";
import { roomStyle } from "../components/roomStyle";
import { hasWebGL, useView2D } from "../hooks/useReducedMotion";
import { WINGS, wingOf } from "../lib/era";
import { exhibits } from "../lib/exhibits";
import { rooms } from "../lib/rooms";

const MuseumExperience = lazy(() => import("../components/MuseumExperience"));
const CoffeePanel = lazy(() => import("../features/coffee/CoffeePanel"));

/** The rotunda's coffee counter, in the 2D hall: the Litha machine's screen on its own. */
function CafeSection() {
  const [link] = useState(createCoffeeLink);
  return (
    <section aria-labelledby="hall-cafe" className="mt-10">
      <h2 id="hall-cafe" className="text-2xl font-extrabold">
        Le Café Litha <span className="font-mono text-base font-normal text-muted">accueil</span>
      </h2>
      <div className="mt-4 max-w-xl">
        <Suspense fallback={<p className="font-mono text-sm text-muted" role="status">La machine chauffe…</p>}>
          <CoffeePanel link={link} />
        </Suspense>
      </div>
    </section>
  );
}

/** The hall without WebGL: the same pieces, as an editorial list by wing then by universe. */
function HallList() {
  return (
    <div className="mx-auto max-w-7xl px-4 pb-10 pt-24">
      <p className="hud-label">Hall // vue 2D</p>
      <h1 className="mt-2 text-4xl font-extrabold sm:text-5xl">Le hall du musée</h1>
      <p className="mt-3 max-w-2xl text-lg text-muted">
        La vue 2D est activée : le hall est présenté sous forme de liste. Toutes les œuvres sont aussi dans les salles.
      </p>
      {(["archives", "observatoire"] as const).map((wing) => (
        <section key={wing} aria-labelledby={`aile-${wing}`} className="mt-10">
          <h2 id={`aile-${wing}`} className="text-2xl font-extrabold">
            {WINGS[wing].name} <span className="font-mono text-base font-normal text-muted">{WINGS[wing].years}</span>
          </h2>
          <div className="mt-4 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {rooms.map((room) => {
              const list = exhibits.filter((e) => e.room === room.id && wingOf(e.year) === wing);
              if (!list.length) return null;
              return (
                <section key={room.id} aria-labelledby={`hall-${wing}-${room.id}`} className="panel rounded-2xl p-5" style={roomStyle(room.id)}>
                  <h3 id={`hall-${wing}-${room.id}`} className="text-xl font-bold">
                    <span aria-hidden="true">{room.emoji} </span>
                    {room.name}
                  </h3>
                  <ul className="mt-3 space-y-2">
                    {list.map((e) => (
                      <li key={e.id}>
                        <Link to={`/expo/${e.id}`} viewTransition className="underline hover:text-[var(--room)]">
                          {e.year} : {e.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>
        </section>
      ))}
      <CafeSection />
    </div>
  );
}

export function Hall3D() {
  const view2d = useView2D();
  if (view2d || !hasWebGL()) return <HallList />;
  return (
    <Suspense fallback={<p className="grid h-dvh place-items-center font-mono text-sm text-muted" role="status">Le musée se construit…</p>}>
      <MuseumExperience />
    </Suspense>
  );
}

// React Router `lazy` expects a named `Component` export
export { Hall3D as Component };
