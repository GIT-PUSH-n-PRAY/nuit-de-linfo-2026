import { lazy, Suspense, useEffect, useRef, useState } from "react";
import type { Exhibit } from "../lib/types";
import { hasWebGL, useReducedMotion, useView2D } from "../hooks/useReducedMotion";
import { ExhibitImage } from "./ExhibitImage";

const ReliefViewer = lazy(() => import("./three/ReliefViewer"));
const ModelViewer = lazy(() => import("./three/ModelViewer"));

type Mode = "image" | "relief" | "orbit" | "model";

const frameUrl = (id: string, i: number) => `/media/frames/${id}/frame_${String(i + 1).padStart(3, "0")}.webp`;

/**
 * 360° turntable assembled from the frames of a Dreamina orbit video (scripts/media.mjs).
 * Drag, or use ← → once focused. Turns slowly by itself until touched (not with reduced motion).
 */
function Turntable({ exhibit, count }: { exhibit: Exhibit; count: number }) {
  const [index, setIndex] = useState(0);
  const [touched, setTouched] = useState(false);
  const drag = useRef<{ x: number; start: number } | null>(null);
  const reduced = useReducedMotion();

  useEffect(() => {
    for (let i = 0; i < count; i++) new Image().src = frameUrl(exhibit.id, i);
  }, [exhibit.id, count]);

  useEffect(() => {
    if (touched || reduced) return;
    const t = window.setInterval(() => setIndex((i) => (i + 1) % count), 140);
    return () => window.clearInterval(t);
  }, [touched, reduced, count]);

  const go = (i: number) => setIndex(((i % count) + count) % count);

  return (
    <div
      tabIndex={0}
      role="group"
      aria-roledescription="vue à 360 degrés"
      aria-label={`${exhibit.imageAlt}. Vue sous ${count} angles : flèches gauche et droite pour tourner.`}
      onKeyDown={(e) => {
        if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
        e.preventDefault();
        setTouched(true);
        go(index + (e.key === "ArrowRight" ? 1 : -1));
      }}
      onPointerDown={(e) => {
        setTouched(true);
        drag.current = { x: e.clientX, start: index };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (drag.current) go(drag.current.start + Math.round((e.clientX - drag.current.x) / 10));
      }}
      onPointerUp={() => (drag.current = null)}
      className="absolute inset-0 cursor-grab touch-pan-y bg-void active:cursor-grabbing"
    >
      <img src={frameUrl(exhibit.id, index)} alt="" draggable={false} className="h-full w-full object-cover" />
    </div>
  );
}

const LABELS: Record<Mode, string> = {
  image: "Image",
  relief: "Relief 3D",
  orbit: "Orbite 360°",
  model: "Modèle 3D",
};

/**
 * The exhibit's picture as a hologram you can turn: relief 3D (displacement by luminance),
 * 360° orbit from extracted video frames, or a .glb model. The flat image always stays
 * underneath: it carries the alt text, the shared-element transition and the restoration.
 */
export function HolographicImage3D({ exhibit, restoring }: { exhibit: Exhibit; restoring: boolean }) {
  const reduced = useReducedMotion();
  const view2d = useView2D();
  const gl = !view2d && hasWebGL();
  const modes: Mode[] = [
    ...(exhibit.orbitFrames ? (["orbit"] as const) : []),
    ...(gl ? (["relief"] as const) : []),
    ...(gl && exhibit.model ? (["model"] as const) : []),
    "image",
  ];
  const preferred: Mode = exhibit.orbitFrames ? "orbit" : gl && !reduced ? "relief" : "image";
  const [chosen, setChosen] = useState<Mode | null>(null);
  const mode = chosen && modes.includes(chosen) ? chosen : preferred;
  const [ready, setReady] = useState(false);
  const overlay = mode !== "image";

  return (
    <figure>
      <div className="glass relative aspect-[16/10] overflow-hidden rounded-3xl" style={{ boxShadow: "0 0 60px color-mix(in srgb, var(--room) 25%, transparent)" }}>
        <ExhibitImage
          exhibit={exhibit}
          restoring={restoring}
          eager
          className={`h-full w-full transition-opacity duration-700 ${overlay && (ready || mode === "orbit") ? "opacity-0" : ""}`}
        />
        {mode === "orbit" && exhibit.orbitFrames && <Turntable exhibit={exhibit} count={exhibit.orbitFrames} />}
        {(mode === "relief" || mode === "model") && (
          <Suspense fallback={null}>
            <div className={`absolute inset-0 transition-opacity duration-700 ${ready ? "opacity-100" : "opacity-0"}`}>
              {mode === "relief" ? (
                <ReliefViewer key={exhibit.id} exhibit={exhibit} restoring={restoring} onReady={() => setReady(true)} />
              ) : (
                exhibit.model && <ModelViewer url={exhibit.model} label={exhibit.imageAlt} onReady={() => setReady(true)} />
              )}
            </div>
          </Suspense>
        )}
        {restoring && <span aria-hidden="true" className="restore-wave" />}
        <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-3xl ring-1 ring-inset ring-white/10" />
      </div>

      {modes.length > 1 && (
        <div role="group" aria-label="Mode d'affichage de l'œuvre" className="mt-3 flex flex-wrap items-center gap-2">
          {modes.map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={mode === m}
              onClick={() => {
                setReady(false);
                setChosen(m);
              }}
              className="rounded-full border border-line px-3 py-1.5 font-mono text-xs uppercase tracking-wider text-muted hover:text-ink aria-pressed:border-[var(--room)] aria-pressed:bg-ink/5 aria-pressed:text-ink"
            >
              {LABELS[m]}
            </button>
          ))}
          {mode === "relief" && <span className="text-sm text-muted">Glissez ou utilisez les flèches pour tourner l'image.</span>}
        </div>
      )}
      {restoring && (
        <figcaption className="mt-2 font-semibold text-[var(--room)]">
          <span role="status">Souvenir restauré.</span>
        </figcaption>
      )}
    </figure>
  );
}
