import { useState } from "react";
import type { Exhibit } from "../lib/types";
import { getRoom } from "../lib/rooms";
import { roomVar } from "./roomStyle";

interface Props {
  exhibit: Exhibit;
  faded?: boolean;
  restoring?: boolean;
  className?: string;
  sizes?: string;
  eager?: boolean;
}

/**
 * Exhibit picture with the fading-memory effect. If the image file is missing
 * (content not generated yet), a room-coloured placeholder keeps the alt text.
 */
export function ExhibitImage({ exhibit, faded, restoring, className = "", eager }: Props) {
  const [failed, setFailed] = useState(false);
  const room = getRoom(exhibit.room);
  const state = faded ? "is-faded" : restoring ? "is-restoring" : "";

  return (
    // same view-transition-name on the card and the exhibit page: the picture "travels" between them
    <div className={`memory ${state} ${className}`} style={{ viewTransitionName: `expo-img-${exhibit.id}` }}>
      {failed ? (
        <div
          role="img"
          aria-label={exhibit.imageAlt}
          className="memory-fallback grid h-full w-full place-items-center"
          style={{
            background: `radial-gradient(circle at 30% 25%, color-mix(in srgb, ${roomVar(exhibit.room)} 55%, white), ${roomVar(exhibit.room)})`,
          }}
        >
          <span aria-hidden="true" className="text-6xl drop-shadow">{room?.emoji ?? "✨"}</span>
        </div>
      ) : (
        <img
          src={exhibit.image}
          alt={exhibit.imageAlt}
          loading={eager ? "eager" : "lazy"}
          decoding="async"
          width={1600}
          height={900}
          onError={() => setFailed(true)}
          className="h-full w-full object-cover"
        />
      )}
    </div>
  );
}
