import { useEffect, useState } from "react";
import { Link } from "react-router";
import type { Exhibit } from "../lib/types";
import { getRoom, rooms } from "../lib/rooms";
import { useVisited } from "../hooks/useVisited";
import { DefiExhibitSlot } from "../defis";
import { RelatedTrustBadge } from "../features/bgh/components/DataDetectivePanel";
import { useAuditedRecommendations } from "../features/bgh/decisionStore";
import { AudioGuide } from "./AudioGuide";
import { ExhibitCard3D } from "./ExhibitCard3D";
import { ExhibitInspector3D } from "./ExhibitInspector3D";
import { RealBadge } from "./RealBadge";
import { VideoPlayer } from "./VideoPlayer";
import { eraOf, themeStyle } from "../design/themes";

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
  const roomIndex = room ? rooms.indexOf(room) : -1;
  const { items: relatedItems, displayedCandidates } = useAuditedRecommendations(exhibit);

  useEffect(() => {
    markVisited(exhibit.id);
  }, [exhibit.id, markVisited]);

  const audio = <AudioGuide exhibit={exhibit} prominent={audioFirst} />;

  return (
    <article style={themeStyle(exhibit.room, eraOf(exhibit.year))} data-era={eraOf(exhibit.year)} className="px-4 sm:px-6">
      <div className="mx-auto grid max-w-7xl gap-8 py-6 lg:grid-cols-[1.35fr_1fr] lg:py-8">
        <div>
          <ExhibitInspector3D exhibit={exhibit} restoring={wasFaded} />
          {exhibit.video && exhibit.captions && (
            <div className="mt-6">
              <VideoPlayer
                src={exhibit.video}
                captions={exhibit.captions}
                label={`Vidéo : ${exhibit.title}`}
                className="aspect-video rounded-3xl"
              />
            </div>
          )}
        </div>

        <div className="glass self-start rounded-3xl p-6 sm:p-8">
          {context}
          {room && (
            <p>
              <Link to={`/salle/${room.id}`} viewTransition className="hud-label hover:text-ink">
                Univers // {String(roomIndex + 1).padStart(2, "0")} — <span aria-hidden="true">{room.emoji} </span>
                {room.name}
              </Link>
            </p>
          )}
          <p
            className="mt-5 w-fit font-display text-7xl font-extrabold leading-none text-[var(--room)] tabular-nums drop-shadow-[0_0_24px_color-mix(in_srgb,var(--room)_45%,transparent)]"
            style={{ viewTransitionName: `expo-year-${exhibit.id}` }}
          >
            {exhibit.year}
          </p>
          <h1 className="mt-3 text-3xl font-extrabold sm:text-4xl">{exhibit.title}</h1>
          <p className="mt-2 text-lg text-muted">{exhibit.inventor}</p>
          <div className="mt-4">
            <RealBadge real={exhibit.real} />
          </div>
          <p className="mt-5 text-xl leading-relaxed">{exhibit.summary}</p>
          {audioFirst && <div className="mt-6">{audio}</div>}
        </div>
      </div>

      <div className="mx-auto grid max-w-7xl gap-8 pb-14 lg:grid-cols-[1.35fr_1fr]">
        <section aria-labelledby="histoire" className="panel rounded-3xl p-6 sm:p-8">
          <h2 id="histoire" className="text-3xl font-bold">L'histoire</h2>
          <p className="mt-4 max-w-[65ch] text-lg leading-relaxed">{exhibit.story}</p>
          {exhibit.tags.length > 0 && (
            <ul className="mt-6 flex flex-wrap gap-2" aria-label="Thèmes">
              {exhibit.tags.map((tag) => (
                <li key={tag}>
                  <Link
                    to={`/recherche?q=${encodeURIComponent(tag)}`}
                    className="inline-block rounded-full border border-line px-3 py-1 font-mono text-xs text-muted hover:border-[var(--room)] hover:text-ink"
                  >
                    #{tag}
                  </Link>
                </li>
              ))}
            </ul>
          )}
          <div className="mt-8 empty:hidden">
            <DefiExhibitSlot exhibit={exhibit} />
          </div>
        </section>
        {!audioFirst && <div className="self-start">{audio}</div>}
      </div>

      {showRelated && (
        <section aria-labelledby="voir-aussi" className="mx-auto max-w-7xl pb-10">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 id="voir-aussi" className="text-3xl font-bold">Dans la même veine</h2>
            <RelatedTrustBadge exhibit={exhibit} />
          </div>
          <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {relatedItems.map((e, index) => (
              <li key={e.id} className="space-y-2">
                <div className="flex items-center justify-between px-1 font-mono text-xs text-muted">
                  <span>Rang #{index + 1}</span>
                  <span>{displayedCandidates[index]?.score.toFixed(2).replace(".", ",")} pts</span>
                </div>
                <ExhibitCard3D exhibit={e} headingLevel={3} />
              </li>
            ))}
          </ul>
        </section>
      )}
    </article>
  );
}
