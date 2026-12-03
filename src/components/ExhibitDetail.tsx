import { useEffect, useState } from "react";
import { Link } from "react-router";
import type { Exhibit } from "../lib/types";
import { getRoom } from "../lib/rooms";
import { relatedExhibits } from "../lib/exhibits";
import { useVisited } from "../hooks/useVisited";
import { DefiExhibitSlot } from "../defis";
import { AudioGuide } from "./AudioGuide";
import { ExhibitCard } from "./ExhibitCard";
import { ExhibitImage } from "./ExhibitImage";
import { RealBadge } from "./RealBadge";
import { VideoPlayer } from "./VideoPlayer";
import { roomStyle } from "./roomStyle";

interface Props {
  exhibit: Exhibit;
  /** Shown above the title, e.g. the tour step. */
  context?: React.ReactNode;
  showRelated?: boolean;
  audioFirst?: boolean;
}

/** Full exhibit view, shared by the exhibit page and guided tours. Restores the memory on mount. */
export function ExhibitDetail({ exhibit, context, showRelated = true, audioFirst = false }: Props) {
  const { isVisited, markVisited } = useVisited();
  // remember whether this memory was faded when the visitor arrived, to play the restoration once
  const [wasFaded] = useState(() => !isVisited(exhibit.id));
  const room = getRoom(exhibit.room);

  useEffect(() => {
    markVisited(exhibit.id);
  }, [exhibit.id, markVisited]);

  const audio = <AudioGuide exhibit={exhibit} prominent={audioFirst} />;

  return (
    <article style={roomStyle(exhibit.room)}>
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-8 lg:grid-cols-[1.25fr_1fr] lg:py-12">
        <div>
          <ExhibitImage
            exhibit={exhibit}
            restoring={wasFaded}
            eager
            className="aspect-[16/10] bg-nuit-2 shadow-xl"
          />
          {wasFaded && (
            <p className="mt-3 font-semibold text-[var(--room)]" role="status">
              Souvenir restauré.
            </p>
          )}
          {exhibit.video && exhibit.captions && (
            <div className="mt-6">
              <VideoPlayer
                src={exhibit.video}
                captions={exhibit.captions}
                label={`Vidéo : ${exhibit.title}`}
                className="aspect-video"
              />
            </div>
          )}
        </div>

        <div className="cartel self-start p-6">
          {context}
          {room && (
            <p>
              <Link to={`/salle/${room.id}`} viewTransition className="font-semibold text-[var(--room)] underline">
                <span aria-hidden="true">{room.emoji} </span>Salle {room.name}
              </Link>
            </p>
          )}
          <p
            className="mt-4 w-fit font-display text-6xl font-extrabold leading-none text-[var(--room)] tabular-nums"
            style={{ viewTransitionName: `expo-year-${exhibit.id}` }}
          >
            {exhibit.year}
          </p>
          <h1 className="mt-2 text-3xl font-extrabold sm:text-4xl">{exhibit.title}</h1>
          <p className="mt-2 text-lg text-gris">{exhibit.inventor}</p>
          <div className="mt-3">
            <RealBadge real={exhibit.real} />
          </div>
          <p className="mt-5 text-xl leading-relaxed">{exhibit.summary}</p>
          {audioFirst && <div className="mt-6">{audio}</div>}
        </div>
      </div>

      <div className="mx-auto grid max-w-7xl gap-10 px-4 pb-14 lg:grid-cols-[1.25fr_1fr]">
        <section aria-labelledby="histoire">
          <h2 id="histoire" className="text-2xl font-bold">L'histoire</h2>
          <p className="mt-3 max-w-[65ch] text-lg leading-relaxed">{exhibit.story}</p>
          {exhibit.tags.length > 0 && (
            <ul className="mt-6 flex flex-wrap gap-2" aria-label="Thèmes">
              {exhibit.tags.map((tag) => (
                <li key={tag}>
                  <Link
                    to={`/recherche?q=${encodeURIComponent(tag)}`}
                    className="inline-block rounded-full border border-nuit/25 bg-cartel px-3 py-1 text-sm hover:border-nuit"
                  >
                    {tag}
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-8">
            <DefiExhibitSlot exhibit={exhibit} />
          </div>
        </section>
        {!audioFirst && <div>{audio}</div>}
      </div>

      {showRelated && (
        <section aria-labelledby="voir-aussi" className="border-t border-nuit/10 bg-cartel/50">
          <div className="mx-auto max-w-7xl px-4 py-12">
            <h2 id="voir-aussi" className="text-2xl font-bold">Dans la même veine</h2>
            <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {relatedExhibits(exhibit).map((e) => (
                <li key={e.id}>
                  <ExhibitCard exhibit={e} headingLevel={3} />
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </article>
  );
}
