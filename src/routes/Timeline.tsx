import { lazy, Suspense, useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { Link } from "react-router";
import { exhibits } from "../lib/exhibits";
import { getRoom } from "../lib/rooms";
import { clampYear, eraOf, FIRST_YEAR, LAST_YEAR, PRESENT, stopNear, timelineStops } from "../lib/timeline";
import type { Exhibit } from "../lib/types";
import { useInView } from "../hooks/useInView";
import { hasWebGL, useView2D } from "../hooks/useReducedMotion";
import { useVisited } from "../hooks/useVisited";
import { useWarp, useWarpLink } from "../hooks/useCosmos";
import { ExhibitImage } from "../components/ExhibitImage";
import { View2DButton } from "../components/View2DButton";
import { RealBadge } from "../components/RealBadge";
import { roomStyle } from "../components/roomStyle";

const Timeline3D = lazy(() => import("../components/three/Timeline3D"));
const pct = (year: number) => ((year - FIRST_YEAR) / (LAST_YEAR - FIRST_YEAR)) * 100;
const YEARS = Array.from({ length: LAST_YEAR - FIRST_YEAR + 1 }, (_, i) => FIRST_YEAR + i);
const DECADES = [2006, 2016, 2026, 2036, 2046];

/* ==================================================================
   The chrono corridor (3D) with the Chrono-Scrubber
   ================================================================== */

function SpaceTimeline() {
  const { isVisited } = useVisited();
  const warp = useWarp();
  const warpLink = useWarpLink();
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
  const activeIndex = stepIndex >= 0 ? stepIndex : near;
  const active = stops.find((s) => s.exhibit.id === hovered) ?? stops[activeIndex];
  const restored = stops.filter((s) => isVisited(s.exhibit.id)).length;

  const travel = useCallback((y: number) => {
    target.current = clampYear(y);
    const rounded = Math.round(target.current);
    setTargetYear((prev) => (prev === rounded ? prev : rounded));
  }, []);

  /** free travel (wheel, drag, slider, decade): the camera looks down the corridor again */
  const roam = useCallback(
    (y: number) => {
      setStepIndex(-1);
      travel(y);
    },
    [travel],
  );

  /** stop at one exhibit: the camera turns to face it */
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
      else roam(dir > 0 ? LAST_YEAR : FIRST_YEAR);
    },
    [stops, stepTo, roam],
  );

  const jumpTo = useCallback(
    (e: Exhibit) => warp(`/expo/${e.id}`, { year: e.year, color: getRoom(e.room)?.nebula[0] }),
    [warp],
  );

  // in the corridor, a first click turns to an exhibit, a second one opens it
  const onOpen = useCallback(
    (id: string) => {
      const i = stops.findIndex((s) => s.exhibit.id === id);
      const s = stops[i];
      if (!s) return;
      if (i === stepIndex) jumpTo(s.exhibit);
      else stepTo(i);
    },
    [jumpTo, stepIndex, stepTo, stops],
  );

  // wheel and touch drag travel through time; ← → / PageUp PageDown / Home End from anywhere on the page
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if ((e.target as Element).closest("[data-hud]")) return;
      e.preventDefault();
      const raw = e.deltaY + e.deltaX;
      const px = e.deltaMode === 1 ? raw * 32 : e.deltaMode === 2 ? raw * 240 : raw;
      roam(target.current + px * 0.01);
    };
    let lastY: number | null = null;
    const onDown = (e: PointerEvent) => {
      if ((e.target as Element).closest("[data-hud]")) return;
      lastY = e.clientY;
    };
    const onMove = (e: PointerEvent) => {
      if (lastY === null || !(e.buttons & 1)) return;
      const dy = lastY - e.clientY;
      if (Math.abs(dy) < 2) return;
      roam(target.current + dy * 0.03);
      lastY = e.clientY;
    };
    const onUp = () => (lastY = null);
    const onKey = (e: KeyboardEvent) => {
      const t = e.target;
      if (t instanceof Element && t.closest("input, textarea, select, [data-own-arrows], [role='dialog'], dialog")) return;
      const k = e.key;
      if (k === "ArrowRight" || k === "PageDown") step(1);
      else if (k === "ArrowLeft" || k === "PageUp") step(-1);
      else if (k === "Home") roam(FIRST_YEAR);
      else if (k === "End") roam(LAST_YEAR);
      else return;
      e.preventDefault();
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    el.addEventListener("pointerdown", onDown);
    // greenskill-ok GS-JS-04: the handler returns at once unless a drag is in progress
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
  }, [step, roam]);

  const room = active ? getRoom(active.exhibit.room) : undefined;
  const tabbable = activeIndex >= 0 ? activeIndex : 0;
  const yearColor = year === PRESENT ? "text-gold" : year > PRESENT ? "text-accent" : "text-[#e9c46a]";

  return (
    <div ref={stage} className="fixed inset-0 touch-none overflow-hidden">
      <Suspense fallback={<p className="grid h-full place-items-center font-mono text-sm text-muted" role="status">Le couloir du temps se construit…</p>}>
        <div className="absolute inset-0">
          <Timeline3D
            stops={stops}
            target={target}
            focusId={stepIndex >= 0 ? (stops[stepIndex]?.exhibit.id ?? null) : null}
            activeId={active?.exhibit.id ?? null}
            isVisited={isVisited}
            onYear={setYear}
            onHover={setHovered}
            onOpen={onOpen}
          />
        </div>
      </Suspense>

      {/* title panel, top left */}
      <div data-hud className="pointer-events-none absolute left-3 top-20 w-[min(24rem,calc(100vw-1.5rem))] sm:left-6 sm:top-24">
        <div className="glass pointer-events-auto rounded-2xl p-4">
          <p className="hud-label">Frise // le couloir du temps</p>
          <h1 className="mt-1 text-3xl font-extrabold leading-tight sm:text-4xl">De 2006 à 2046</h1>
          <p className="mt-2 hidden text-sm text-muted sm:block">
            Un mètre de couloir, c'est quatre mois. Les archives jusqu'à la porte de 2026, l'Observatoire ensuite. Molette, glisser ou flèches{" "}
            <kbd className="font-mono">←</kbd> <kbd className="font-mono">→</kbd>.
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <View2DButton />
            <span className="font-mono text-xs text-muted">
              Mémoire restaurée : {restored}/{stops.length}
            </span>
          </div>
        </div>
      </div>

      {/* monumental year */}
      <div aria-hidden="true" className="pointer-events-none absolute right-4 top-20 text-right sm:right-8 sm:top-24">
        <p className={`font-mono text-[clamp(3rem,9vw,7.5rem)] font-bold leading-none tabular-nums ${yearColor} drop-shadow-[0_2px_24px_rgb(0_0_0_/_0.8)]`}>{year}</p>
        <p className="hud-label mt-1 drop-shadow-[0_1px_8px_rgb(0_0_0_/_0.9)]">{eraOf(year)}</p>
      </div>

      {/* current exhibit */}
      <p className="sr-only" aria-live="polite">
        {active ? `${active.exhibit.year} : ${active.exhibit.title}` : ""}
      </p>
      {active && (
        <div data-hud className="pointer-events-none absolute inset-x-3 bottom-44 sm:inset-x-auto sm:bottom-48 sm:left-6 sm:w-[24rem]" style={roomStyle(active.exhibit.room)}>
          <div className="glass pointer-events-auto rise flex gap-3 rounded-2xl p-3" key={active.exhibit.id}>
            <ExhibitImage exhibit={active.exhibit} faded={!isVisited(active.exhibit.id)} className="hidden aspect-[16/10] w-28 shrink-0 rounded-xl sm:block" />
            <div className="min-w-0">
              <p className="font-mono text-xs text-[var(--room)]">
                {active.exhibit.year} — {room?.name}
              </p>
              <p className="font-display text-lg font-bold leading-tight">{active.exhibit.title}</p>
              <div className="mt-1 flex flex-wrap items-center gap-2">
                <RealBadge real={active.exhibit.real} />
                <Link
                  to={`/expo/${active.exhibit.id}`}
                  onClick={warpLink(`/expo/${active.exhibit.id}`, { year: active.exhibit.year, color: room?.nebula[0] })}
                  className="text-sm font-semibold text-accent underline"
                >
                  Ouvrir la fiche
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Chrono-Scrubber */}
      <div data-hud className="pointer-events-none absolute inset-x-2 bottom-3 sm:inset-x-6 sm:bottom-5">
        <div className="glass pointer-events-auto mx-auto max-w-5xl rounded-2xl px-3 pb-3 pt-2 sm:px-5">
          <div className="flex items-center gap-2 sm:gap-4">
            <button type="button" onClick={() => step(-1)} className="btn-ghost shrink-0 px-3" aria-label="Œuvre précédente">
              ←
            </button>
            <div className="relative min-w-0 flex-1">
              {/* one node per exhibit, lit once its memory is restored; arrows move between them */}
              <ul className="relative h-8" aria-label="Œuvres de la frise" data-own-arrows>
                {stops.map((s, i) => {
                  const lit = isVisited(s.exhibit.id);
                  return (
                    <li
                      key={s.exhibit.id}
                      className={`absolute top-0 -translate-x-1/2 ${i === activeIndex ? "z-20" : "hover:z-20"}`}
                      style={{ left: `${pct(Math.min(LAST_YEAR, s.at))}%` }}
                    >
                      <button
                        ref={(el) => {
                          dots.current[i] = el;
                        }}
                        type="button"
                        tabIndex={i === tabbable ? 0 : -1}
                        aria-label={`${s.exhibit.year} : ${s.exhibit.title}${lit ? "" : " (souvenir effacé)"}`}
                        aria-current={i === activeIndex ? "true" : undefined}
                        onClick={() => (i === stepIndex ? jumpTo(s.exhibit) : stepTo(i))}
                        onFocus={() => stepTo(i)}
                        onKeyDown={(e) => {
                          const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
                          if (!d) return;
                          e.preventDefault();
                          dots.current[Math.max(0, Math.min(stops.length - 1, i + d))]?.focus();
                        }}
                        className="grid size-8 place-items-center rounded-full"
                        style={roomStyle(s.exhibit.room)}
                      >
                        <span
                          className={`block rounded-full transition-transform ${i === activeIndex ? "size-4 ring-2 ring-white" : "size-2.5"} ${
                            lit ? "bg-[var(--room)] shadow-[0_0_10px_var(--room)]" : "border-2 border-[var(--room)] bg-transparent opacity-70"
                          }`}
                        />
                      </button>
                    </li>
                  );
                })}
              </ul>
              {/* every year, as a ruler; longer on the decades */}
              <div aria-hidden="true" className="relative h-2">
                {YEARS.map((y) => (
                  <span
                    key={y}
                    className={`absolute bottom-0 w-px -translate-x-1/2 ${y === PRESENT ? "h-2 bg-gold" : y % 10 === 6 ? "h-2 bg-ink/60" : y % 5 === 1 ? "h-1.5 bg-ink/40" : "h-1 bg-ink/25"} ${
                      y === targetYear ? "!bg-white" : ""
                    }`}
                    style={{ left: `${pct(y)}%` }}
                  />
                ))}
              </div>
              <label htmlFor={sliderId} className="sr-only">
                Année
              </label>
              <input
                id={sliderId}
                type="range"
                min={FIRST_YEAR}
                max={LAST_YEAR}
                step={1}
                value={targetYear}
                aria-valuetext={`${targetYear}, ${eraOf(targetYear).toLowerCase()}`}
                onChange={(e) => roam(Number(e.target.value))}
                className="w-full accent-[var(--color-gold)]"
              />
              {/* decade jumps */}
              <div className="relative mt-0.5 h-6">
                {DECADES.map((y) => (
                  <button
                    key={y}
                    type="button"
                    onClick={() => roam(y)}
                    aria-label={`Aller en ${y}`}
                    className={`absolute rounded-md px-1.5 py-0.5 font-mono text-xs hover:bg-ink/10 ${y === PRESENT ? "font-bold text-gold" : "text-muted"} ${
                      y === DECADES[0] ? "" : y === DECADES[DECADES.length - 1] ? "-translate-x-full" : "-translate-x-1/2"
                    }`}
                    style={{ left: `${pct(y)}%` }}
                  >
                    {y}
                  </button>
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
