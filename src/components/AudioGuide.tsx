import { useState } from "react";
import type { Exhibit } from "../lib/types";
import { useSpeech } from "../hooks/useAudioGuide";

/**
 * Audio guide: plays the pre-generated mp3 (exhibit.audio, or /audio/<id>.mp3 by convention).
 * If the file is missing or fails, falls back to the browser's speech synthesis.
 * Never autoplays.
 */
export function AudioGuide({ exhibit, prominent = false }: { exhibit: Exhibit; prominent?: boolean }) {
  const src = exhibit.audio ?? `/audio/${exhibit.id}.mp3`;
  const [mp3Failed, setMp3Failed] = useState(false);
  const text = `${exhibit.title}. ${exhibit.year}. ${exhibit.story}`;
  const speech = useSpeech(text);

  const box = `rounded-lg border-2 border-nuit/15 bg-cartel p-4 ${prominent ? "text-lg" : ""}`;

  if (!mp3Failed) {
    return (
      <section aria-labelledby={`audio-${exhibit.id}`} className={box}>
        <h2 id={`audio-${exhibit.id}`} className="mb-2 text-lg font-bold">Audioguide</h2>
        <audio
          key={src}
          controls
          preload="none"
          src={src}
          onError={() => setMp3Failed(true)}
          className="w-full"
        >
          L'audioguide n'est pas disponible dans ce navigateur.
        </audio>
      </section>
    );
  }

  return (
    <section aria-labelledby={`audio-${exhibit.id}`} className={box}>
      <h2 id={`audio-${exhibit.id}`} className="mb-2 text-lg font-bold">Audioguide</h2>
      {speech.supported ? (
        <div className="flex flex-wrap gap-2">
          {speech.status === "playing" ? (
            <button type="button" onClick={speech.pause} className="btn-primary">
              Mettre en pause
            </button>
          ) : (
            <button type="button" onClick={speech.play} className="btn-primary">
              {speech.status === "paused" ? "Reprendre l'écoute" : "Écouter l'histoire"}
            </button>
          )}
          <button type="button" onClick={speech.stop} disabled={speech.status === "idle"} className="btn-secondary">
            Arrêter
          </button>
          <p className="sr-only" aria-live="polite">
            {speech.status === "playing" ? "Lecture en cours" : speech.status === "paused" ? "En pause" : ""}
          </p>
        </div>
      ) : (
        <p className="text-gris">Votre navigateur ne peut pas lire le texte à voix haute. L'histoire complète est juste en dessous.</p>
      )}
    </section>
  );
}
