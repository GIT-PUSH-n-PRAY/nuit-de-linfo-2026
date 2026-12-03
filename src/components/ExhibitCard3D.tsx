import { useRef } from "react";
import { Link } from "react-router";
import type { Exhibit } from "../lib/types";
import { useVisited } from "../hooks/useVisited";
import { useReducedMotion } from "../hooks/useReducedMotion";
import { ExhibitImage } from "./ExhibitImage";
import { RealBadge } from "./RealBadge";
import { eraOf, themeStyle } from "../design/themes";

interface Props {
  exhibit: Exhibit;
  headingLevel?: 2 | 3;
}

/**
 * An exhibit as a holographic card: it tilts towards the mouse and catches a specular highlight.
 * Faded (desaturated, cold) until the visitor has opened it. The whole card is one link; its year
 * morphs into the exhibit page's title through a view transition.
 */
export function ExhibitCard3D({ exhibit, headingLevel = 2 }: Props) {
  const { isVisited } = useVisited();
  const reduced = useReducedMotion();
  const ref = useRef<HTMLElement>(null);
  const faded = !isVisited(exhibit.id);
  const Heading = `h${headingLevel}` as const;

  const onMove = (e: React.PointerEvent) => {
    const el = ref.current;
    if (!el || reduced || e.pointerType !== "mouse") return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    el.classList.add("is-tilting");
    el.style.setProperty("--ry", `${(x - 0.5) * 12}deg`);
    el.style.setProperty("--rx", `${(0.5 - y) * 9}deg`);
    el.style.setProperty("--mx", `${x * 100}%`);
    el.style.setProperty("--my", `${y * 100}%`);
  };
  const onLeave = () => {
    const el = ref.current;
    if (!el) return;
    el.classList.remove("is-tilting");
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
  };

  return (
    <article
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      className="card3d panel group relative flex h-full flex-col rounded-2xl"
      style={themeStyle(exhibit.room, eraOf(exhibit.year))}
      data-era={eraOf(exhibit.year)}
    >
      <ExhibitImage exhibit={exhibit} faded={faded} className="aspect-[16/10] rounded-t-2xl bg-void" />
      <div className="flex flex-1 flex-col gap-1.5 p-4">
        <p
          className="w-fit font-display text-3xl font-extrabold leading-none text-[var(--room)] tabular-nums"
          style={{ viewTransitionName: `expo-year-${exhibit.id}` }}
        >
          {exhibit.year}
        </p>
        <Heading className="text-xl font-bold leading-snug">
          <Link
            to={`/expo/${exhibit.id}`}
            viewTransition
            className="after:absolute after:inset-0 after:rounded-2xl hover:underline focus-visible:underline"
          >
            {exhibit.title}
          </Link>
        </Heading>
        <p className="text-muted">{exhibit.inventor}</p>
        <div className="mt-auto flex flex-wrap items-center gap-2 pt-3">
          <RealBadge real={exhibit.real} />
          {faded && <span className="font-mono text-xs text-muted">Souvenir effacé</span>}
        </div>
      </div>
    </article>
  );
}
