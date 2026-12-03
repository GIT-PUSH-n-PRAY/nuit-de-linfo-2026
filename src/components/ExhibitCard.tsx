import { Link } from "react-router";
import type { Exhibit } from "../lib/types";
import { useVisited } from "../hooks/useVisited";
import { ExhibitImage } from "./ExhibitImage";
import { RealBadge } from "./RealBadge";
import { roomStyle } from "./roomStyle";

interface Props {
  exhibit: Exhibit;
  headingLevel?: 2 | 3;
}

/** An exhibit as a museum wall label (cartel). Faded until the visitor has opened it. */
export function ExhibitCard({ exhibit, headingLevel = 2 }: Props) {
  const { isVisited } = useVisited();
  const faded = !isVisited(exhibit.id);
  const Heading = `h${headingLevel}` as const;

  return (
    <article className="group relative flex h-full flex-col" style={roomStyle(exhibit.room)}>
      <ExhibitImage exhibit={exhibit} faded={faded} className="aspect-[16/10] bg-nuit-2" />
      <div className="cartel flex flex-1 flex-col gap-2 p-4">
        <p
          className="w-fit font-display text-3xl font-bold leading-none text-[var(--room)] tabular-nums"
          style={{ viewTransitionName: `expo-year-${exhibit.id}` }}
        >
          {exhibit.year}
        </p>
        <Heading className="text-xl font-bold">
          <Link
            to={`/expo/${exhibit.id}`}
            viewTransition
            className="after:absolute after:inset-0 hover:underline focus-visible:underline"
          >
            {exhibit.title}
          </Link>
        </Heading>
        <p className="text-gris">{exhibit.inventor}</p>
        <div className="mt-auto flex flex-wrap items-center gap-2 pt-2">
          <RealBadge real={exhibit.real} />
          {faded && <span className="text-sm text-gris">Souvenir effacé</span>}
        </div>
      </div>
    </article>
  );
}
