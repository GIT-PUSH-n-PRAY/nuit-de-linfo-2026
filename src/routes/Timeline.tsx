import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { exhibits } from "../lib/exhibits";
import { getRoom } from "../lib/rooms";
import type { Exhibit } from "../lib/types";
import { useInView } from "../hooks/useInView";
import { useVisited } from "../hooks/useVisited";
import { ExhibitImage } from "../components/ExhibitImage";
import { RealBadge } from "../components/RealBadge";
import { roomStyle } from "../components/roomStyle";

const FIRST = 2006;
const LAST = 2046;
const CENTRE_BAND =
  typeof window !== "undefined" && window.matchMedia("(min-width: 64rem)").matches
    ? "0px -45% 0px -45%"
    : "-45% 0px -45% 0px";

function TimelineItem({ exhibit, onSeen }: { exhibit: Exhibit; onSeen: (year: number) => void }) {
  const [ref, inView] = useInView<HTMLLIElement>({ threshold: 0.1 });
  // "centred" = the item's middle crosses the middle band of the screen (horizontal timeline on desktop, vertical on mobile)
  const [centreRef, centred] = useInView<HTMLSpanElement>({ threshold: 1, rootMargin: CENTRE_BAND });
  const { isVisited } = useVisited();
  const room = getRoom(exhibit.room);

  useEffect(() => {
    if (centred) onSeen(exhibit.year);
  }, [centred, exhibit.year, onSeen]);

  return (
    <li
      ref={ref}
      className={`reveal ${inView ? "is-in" : ""} group relative pl-10 lg:w-80 lg:shrink-0 lg:pl-0 lg:pt-14`}
      style={roomStyle(exhibit.room)}
    >
      {/* the dot on the line */}
      <span
        aria-hidden="true"
        className="absolute left-[0.4rem] top-2 size-5 rounded-full border-4 border-mur bg-[var(--room)] lg:left-6 lg:top-[0.6rem]"
      />
      <span ref={centreRef} aria-hidden="true" className="absolute left-1/2 top-1/2 h-px w-px" />
      <Link to={`/expo/${exhibit.id}`} viewTransition className="block">
        <span className="block font-display text-4xl font-extrabold text-[var(--room)] tabular-nums">{exhibit.year}</span>
        <span className="mt-2 block overflow-hidden">
          <ExhibitImage exhibit={exhibit} faded={!isVisited(exhibit.id)} className="aspect-[16/10] bg-nuit-2" />
        </span>
        <span className="cartel block p-4">
          <span className="block text-lg font-bold leading-snug group-hover:underline">{exhibit.title}</span>
          <span className="mt-1 block text-sm text-gris">
            {room?.emoji && <span aria-hidden="true">{room.emoji} </span>}
            {room?.name}
          </span>
        </span>
      </Link>
      <div className="mt-2">
        <RealBadge real={exhibit.real} />
      </div>
    </li>
  );
}

export function Timeline() {
  const past = exhibits.filter((e) => e.year <= 2026);
  const future = exhibits.filter((e) => e.year > 2026);
  const list = useRef<HTMLOListElement>(null);
  const [year, setYear] = useState(FIRST);

  // Desktop: the mouse wheel moves along the timeline, until either end is reached
  useEffect(() => {
    const el = list.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      if (el.scrollWidth <= el.clientWidth || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      const atStart = el.scrollLeft <= 0 && e.deltaY < 0;
      const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 1 && e.deltaY > 0;
      if (atStart || atEnd) return;
      e.preventDefault();
      el.scrollBy({ left: e.deltaY * 1.4 });
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  const progress = (year - FIRST) / (LAST - FIRST);
  const future2026 = year > 2026;

  return (
    <div className="py-10">
      <div className="mx-auto max-w-7xl px-4">
        <h1 className="text-4xl font-extrabold sm:text-5xl">La frise, de 2006 à 2046</h1>
        <p className="mt-3 max-w-2xl text-lg text-gris">
          Quarante ans en une ligne : d'abord ce qui a déjà eu lieu, puis, après 2026, ce que j'ai vu en 2046.
          <span className="hidden lg:inline"> Faites défiler avec la molette, ou passez d'une pièce à l'autre avec la touche Tab.</span>
        </p>
      </div>

      {/* where you are in time: decorative, the years are also in each item */}
      <div aria-hidden="true" className="sticky top-0 z-10 mt-6 bg-mur/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center gap-4 px-4 py-3">
          <span className="w-20 font-display text-3xl font-extrabold tabular-nums">{year}</span>
          <span className="relative h-1.5 flex-1 rounded-full bg-nuit/15">
            <span
              className="absolute inset-y-0 left-0 rounded-full bg-nuit transition-[width] duration-500"
              style={{ width: `${progress * 100}%` }}
            />
            <span className="absolute -top-1 h-3.5 w-1 rounded bg-lune ring-2 ring-nuit" style={{ left: `${((2026 - FIRST) / (LAST - FIRST)) * 100}%` }} />
          </span>
          <span className={`hidden w-44 text-sm font-semibold sm:block ${future2026 ? "text-inventions" : "text-gris"}`}>
            {future2026 ? "Souvenir du futur" : "Déjà arrivé"}
          </span>
        </div>
      </div>

      <div className="relative mt-4">
        {/* the line itself */}
        <div aria-hidden="true" className="absolute bottom-0 left-[1.05rem] top-0 w-1 bg-nuit/15 lg:bottom-auto lg:left-0 lg:right-0 lg:top-[1.2rem] lg:h-1 lg:w-auto" />
        <ol ref={list} className="frise relative mx-auto flex max-w-7xl flex-col gap-10 px-4 lg:flex-row lg:gap-8 lg:pb-6">
          {past.map((e) => (
            <TimelineItem key={e.id} exhibit={e} onSeen={setYear} />
          ))}
          <li className="relative pl-10 lg:flex lg:w-56 lg:shrink-0 lg:flex-col lg:justify-center lg:pl-0 lg:pt-14" aria-label="Aujourd'hui, 2026">
            <span aria-hidden="true" className="absolute left-0 top-0 size-9 rounded-full bg-lune ring-4 ring-nuit lg:left-4 lg:top-0" />
            <p className="font-display text-3xl font-extrabold">2026</p>
            <p className="text-gris">Aujourd'hui. Tout ce qui suit est un souvenir du futur.</p>
          </li>
          {future.map((e) => (
            <TimelineItem key={e.id} exhibit={e} onSeen={setYear} />
          ))}
        </ol>
      </div>
    </div>
  );
}
