import { lazy, Suspense, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { Link, useNavigate } from "react-router";
import { exhibits } from "../lib/exhibits";
import { getRoom } from "../lib/rooms";
import { clampYear, eraOf, FIRST_YEAR, LAST_YEAR, PRESENT, stopNear, timelineStops } from "../lib/timeline";
import type { Exhibit } from "../lib/types";
import { useInView } from "../hooks/useInView";
import { hasWebGL, useView2D } from "../hooks/useReducedMotion";
import { useVisited } from "../hooks/useVisited";
import { ExhibitImage } from "../components/ExhibitImage";
import { RealBadge } from "../components/RealBadge";
import { roomStyle } from "../components/roomStyle";

const Timeline3D = lazy(() => import("../components/three/Timeline3D"));
const pct = (year: number) => ((year - FIRST_YEAR) / (LAST_YEAR - FIRST_YEAR)) * 100;

/* ==================================================================
   Space-time timeline (3D) with the Chrono-Scrubber
   ================================================================== */

function SpaceTimeline() {
  const navigate = useNavigate();
  const { isVisited } = useVisited();
  const stops = useMemo(() => timelineStops(), []);
  const target = useRef<number>(FIRST_YEAR);
  const [targetYear, setTargetYear] = useState(FIRST_YEAR);
  const [year, setYear] = useState(FIRST_YEAR);
  const [hovered, setHovered] = useState<string | null>(null);
  const [stepIndex, setStepIndex] = useState(-1);
  const sliderId = useId();
  const dots = useRef<(HTMLButtonElement | null)[]>([]);
  const stage = useRef<HTMLDivElement>(null);

  const near = stopNear(stops, year, 1.2);
  const activeIndex = stepIndex >= 0 && Math.abs((stops[stepIndex]?.at ?? 0) - year) <= 1.2 ? stepIndex : near;
  const active = stops.find((s) => s.exhibit.id === hovered) ?? stops[activeIndex];

  const travel = useCallback((y: number) => {
    target.current = clampYear(y);
    setTargetYear(Math.round(target.current));
  }, []);

  const stepTo = useCallback(
    (i: number) => {
      const s = stops[Math.max(0, Math.min(stops.length - 1, i))];
      if (!s) return;
      setStepIndex(stops.indexOf(s));
      travel(s.at);
    },
    [stops, travel],
  );

  const step = useCallback(
    (dir: 1 | -1) => {
      // from where the camera is heading, the next exhibit forward or backward in time
      const from = target.current;
      const list = dir > 0 ? stops.findIndex((s) => s.at > from + 0.01) : stops.findLastIndex((s) => s.at < from - 0.01);
      if (list >= 0) stepTo(list);
      else travel(dir > 0 ? LAST_YEAR : FIRST_YEAR);
    },
    [stops, stepTo, travel],
  );

  // wheel and touch drag travel through time; ← → / PageUp PageDown / Home End from anywhere on the page
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      setStepIndex(-1);
      travel(target.current + (e.deltaY + e.deltaX) * 0.012);
    };
    let lastY: number | null = null;
    const onDown = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") lastY = e.clientY;
    };
    const onMove = (e: PointerEvent) => {
      if (lastY === null) return;
      travel(target.current + (lastY - e.clientY) * 0.05);
      lastY = e.clientY;
    };
    const onUp = () => (lastY = null);
    const onKey = (e: KeyboardEvent) => {
      const t = e.target;
      if (t instanceof Element && t.closest("input, textarea, select, [data-own-arrows], [role='dialog'], dialog")) return;
      const k = e.key;
      if (k === "ArrowRight" || k === "PageDown") step(1);
      else if (k === "ArrowLeft" || k === "PageUp") step(-1);
      else if (k === "Home") travel(FIRST_YEAR);
      else if (k === "End") travel(LAST_YEAR);
      else return;
      e.preventDefault();
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
    window.addEventListener("keydown", onKey);
    return () => {
      el.removeEventListener("wheel", onWheel);
      el.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      window.removeEventListener("keydown", onKey);
    };
  }, [step, travel]);

  const open = useCallback((id: string) => navigate(`/expo/${id}`, { viewTransition: true }), [navigate]);
  const room = active ? getRoom(active.exhibit.room) : undefined;
  const tabbable = activeIndex >= 0 ? activeIndex : 0;

  return (
    <div ref={stage} className="fixed inset-0 touch-none overflow-hidden">
      <Suspense fallback={<p className="grid h-full place-items-center font-mono text-sm text-muted" role="status">Ouverture du tunnel temporel…</p>}>
        <div className="absolute inset-0">
          <Timeline3D
            stops={stops}
            target={target}
            activeId={active?.exhibit.id ?? null}
            isVisited={isVisited}
            onYear={setYear}
            onHover={setHovered}
            onOpen={open}
          />
        </div>
      </Suspense>

      {/* title */}
      <div className="pointer-events-none absolute left-3 right-3 top-20 sm:left-6 sm:top-24">
        <div className="pointer-events-auto max-w-sm">
          <p className="hud-label">Frise spatio-temporelle</p>
          <h1 className="mt-2 text-4xl font-extrabold sm:text-5xl">De 2006 à 2046</h1>
          <p className="mt-2 hidden text-muted sm:block">
            Molette, glisser ou flèches <kbd className="font-mono">←</kbd> <kbd className="font-mono">→</kbd> pour voyager d'une œuvre à l'autre.
          </p>
        </div>
      </div>

      {/* monumental year */}
      <div aria-hidden="true" className="pointer-events-none absolute right-4 top-48 text-right sm:right-8 sm:top-24">
        <p className={`font-display text-[clamp(3.5rem,11vw,9rem)] font-extrabold leading-none tabular-nums ${year === PRESENT ? "text-gold" : year > PRESENT ? "text-[#c4b5fd]" : "text-accent"} drop-shadow-[0_0_40px_rgb(56_189_248_/_0.35)]`}>
          {year}
        </p>
        <p className="hud-label mt-1">{eraOf(year)}</p>
      </div>

      {/* current exhibit */}
      <p className="sr-only" aria-live="polite">
        {active ? `${active.exhibit.year} : ${active.exhibit.title}` : ""}
      </p>
      {active && (
        <div className="pointer-events-none absolute inset-x-3 bottom-40 sm:inset-x-auto sm:bottom-44 sm:left-6 sm:w-[22rem]" style={roomStyle(active.exhibit.room)}>
          <div className="glass pointer-events-auto rise flex gap-3 rounded-2xl p-3" key={active.exhibit.id}>
            <ExhibitImage exhibit={active.exhibit} faded={!isVisited(active.exhibit.id)} className="hidden aspect-[16/10] w-28 shrink-0 rounded-xl sm:block" />
            <div className="min-w-0">
              <p className="font-mono text-xs text-[var(--room)]">
                {active.exhibit.year} — {room?.name}
              </p>
              <p className="font-display text-lg font-bold leading-tight">{active.exhibit.title}</p>
              <Link to={`/expo/${active.exhibit.id}`} viewTransition className="mt-1 inline-block text-sm font-semibold text-accent underline">
                Ouvrir la fiche
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* Chrono-Scrubber */}
      <div className="pointer-events-none absolute inset-x-2 bottom-3 sm:inset-x-6 sm:bottom-5">
        <div className="glass pointer-events-auto mx-auto max-w-5xl rounded-2xl px-3 pb-3 pt-2 sm:px-5">
          <div className="flex items-center gap-2 sm:gap-4">
            <button type="button" onClick={() => step(-1)} className="btn-ghost shrink-0 px-3" aria-label="Œuvre précédente">
              ←
            </button>
            <div className="relative min-w-0 flex-1">
              {/* one dot per exhibit: a roving set of buttons, arrows move between them */}
              <ul className="relative h-7" aria-label="Œuvres de la frise" data-own-arrows>
                {stops.map((s, i) => (
                  <li key={s.exhibit.id} className="absolute top-0 -translate-x-1/2" style={{ left: `${pct(Math.min(LAST_YEAR, s.at))}%` }}>
                    <button
                      ref={(el) => {
                        dots.current[i] = el;
                      }}
                      type="button"
                      tabIndex={i === tabbable ? 0 : -1}
                      aria-label={`${s.exhibit.year} : ${s.exhibit.title}`}
                      aria-current={i === activeIndex ? "true" : undefined}
                      onClick={() => stepTo(i)}
                      onFocus={() => stepTo(i)}
                      onKeyDown={(e) => {
                        const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
                        if (!d) return;
                        e.preventDefault();
                        dots.current[Math.max(0, Math.min(stops.length - 1, i + d))]?.focus();
                      }}
                      className="grid size-7 place-items-center rounded-full"
                      style={roomStyle(s.exhibit.room)}
                    >
                      <span
                        className={`block rounded-full bg-[var(--room)] transition-transform ${i === activeIndex ? "size-3.5 ring-2 ring-white" : "size-2"} ${isVisited(s.exhibit.id) ? "" : "opacity-50"}`}
                      />
                    </button>
                  </li>
                ))}
              </ul>
              <label htmlFor={sliderId} className="sr-only">Année</label>
              <input
                id={sliderId}
                type="range"
                min={FIRST_YEAR}
                max={LAST_YEAR}
                step={1}
                value={targetYear}
                aria-valuetext={`${targetYear}, ${eraOf(targetYear).toLowerCase()}`}
                onChange={(e) => {
                  setStepIndex(-1);
                  travel(Number(e.target.value));
                }}
                className="w-full accent-[var(--color-gold)]"
              />
              <div aria-hidden="true" className="relative mt-0.5 h-4 font-mono text-[0.7rem] text-muted">
                {[2006, 2016, 2026, 2036, 2046].map((y) => (
                  <span key={y} className={`absolute -translate-x-1/2 ${y === PRESENT ? "text-gold" : ""}`} style={{ left: `${pct(y)}%` }}>
                    {y}
                  </span>
                ))}
              </div>
            </div>
            <button type="button" onClick={() => step(1)} className="btn-ghost shrink-0 px-3" aria-label="Œuvre suivante">
              →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ==================================================================
   Editorial 2D timeline (2D view, or no WebGL)
   ================================================================== */

function TimelineItem({ exhibit }: { exhibit: Exhibit }) {
  const [ref, inView] = useInView<HTMLLIElement>({ threshold: 0.1 });
  const { isVisited } = useVisited();
  const room = getRoom(exhibit.room);
  return (
    <li ref={ref} className={`group relative pl-10 transition-opacity duration-700 lg:w-80 lg:shrink-0 lg:pl-0 lg:pt-14 ${inView ? "" : "opacity-40"}`} style={roomStyle(exhibit.room)}>
      <span aria-hidden="true" className="absolute left-[0.4rem] top-2 size-5 rounded-full border-4 border-void bg-[var(--room)] lg:left-6 lg:top-[0.6rem]" />
      <Link to={`/expo/${exhibit.id}`} viewTransition className="block">
        <span className="block font-display text-4xl font-extrabold text-[var(--room)] tabular-nums">{exhibit.year}</span>
        <span className="panel mt-2 block overflow-hidden rounded-2xl">
          <ExhibitImage exhibit={exhibit} faded={!isVisited(exhibit.id)} className="aspect-[16/10]" />
          <span className="block p-4">
            <span className="block text-lg font-bold leading-snug group-hover:underline">{exhibit.title}</span>
            <span className="mt-1 block text-sm text-muted">
              {room?.emoji && <span aria-hidden="true">{room.emoji} </span>}
              {room?.name}
            </span>
          </span>
        </span>
      </Link>
      <div className="mt-2">
        <RealBadge real={exhibit.real} />
      </div>
    </li>
  );
}

function Timeline2D() {
  const past = exhibits.filter((e) => e.year <= PRESENT);
  const future = exhibits.filter((e) => e.year > PRESENT);
  return (
    <div className="pb-10 pt-24">
      <div className="mx-auto max-w-7xl px-4">
        <p className="hud-label">Frise // vue 2D</p>
        <h1 className="mt-2 text-4xl font-extrabold sm:text-5xl">La frise, de 2006 à 2046</h1>
        <p className="mt-3 max-w-2xl text-lg text-muted">
          D'abord ce qui a déjà eu lieu, puis, après 2026, ce que j'ai vu en 2046. Passez d'une œuvre à l'autre avec la touche Tab.
        </p>
      </div>
      <div className="relative mt-8">
        <div aria-hidden="true" className="absolute bottom-0 left-[1.05rem] top-0 w-1 bg-line lg:bottom-auto lg:left-0 lg:right-0 lg:top-[1.2rem] lg:h-1 lg:w-auto" />
        <ol className="frise relative mx-auto flex max-w-7xl flex-col gap-10 px-4 lg:flex-row lg:gap-8 lg:pb-6">
          {past.map((e) => (
            <TimelineItem key={e.id} exhibit={e} />
          ))}
          <li className="relative pl-10 lg:flex lg:w-56 lg:shrink-0 lg:flex-col lg:justify-center lg:pl-0 lg:pt-14" aria-label="Aujourd'hui, 2026">
            <span aria-hidden="true" className="absolute left-0 top-0 size-9 rounded-full bg-gold ring-4 ring-void lg:left-4" />
            <p className="font-display text-3xl font-extrabold">2026</p>
            <p className="text-muted">Aujourd'hui. Tout ce qui suit est un souvenir du futur.</p>
          </li>
          {future.map((e) => (
            <TimelineItem key={e.id} exhibit={e} />
          ))}
        </ol>
      </div>
    </div>
  );
}

export function Timeline() {
  const view2d = useView2D();
  return view2d || !hasWebGL() ? <Timeline2D /> : <SpaceTimeline />;
}
