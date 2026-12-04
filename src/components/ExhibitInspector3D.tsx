import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import type { Exhibit } from "../lib/types";
import { getRoom } from "../lib/rooms";
import { hasWebGL, useReducedMotion, useView2D } from "../hooks/useReducedMotion";
import { useOnScreen } from "../hooks/useOnScreen";
import { ExhibitImage } from "./ExhibitImage";

const HolographicImage3D = lazy(() => import("./three/HolographicImage3D"));
const ModelInspector = lazy(() => import("./three/ModelInspector"));

type Mode = "model" | "orbit" | "relief" | "image";

const LABELS: Record<Mode, string> = {
  model: "Modèle 3D",
  orbit: "Vue 360°",
  relief: "Relief holographique",
  image: "Image",
};

const HINTS: Record<Mode, string> = {
  model: "Glissez pour tourner, molette ou pincement pour zoomer.",
  orbit: "Glissez ou utilisez les flèches pour faire le tour de l'objet.",
  relief: "Glissez ou utilisez les flèches pour faire pivoter le relief.",
  image: "",
};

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
  const [view, onScreen] = useOnScreen<HTMLDivElement>();

  useEffect(() => {
    for (let i = 0; i < count; i++) new Image().src = frameUrl(exhibit.id, i);
  }, [exhibit.id, count]);

  useEffect(() => {
    // GreenSkill GS-JS-03: the turntable turns by itself only while it can be seen
    if (touched || reduced || !onScreen) return;
    // greenskill-ok GS-JS-03: a 7 frames/s turntable, stopped when touched, off screen or with reduced motion
    const t = window.setInterval(() => setIndex((i) => (i + 1) % count), 140);
    return () => window.clearInterval(t);
  }, [touched, reduced, onScreen, count]);

  const go = (i: number) => setIndex(((i % count) + count) % count);

  return (
    <div
      ref={view}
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
      {/* greenskill-ok GS-JS-07: on screen at once, sized by its container (no shift); lazy loading would delay it */}
      <img src={frameUrl(exhibit.id, index)} alt="" draggable={false} className="h-full w-full object-cover" />
    </div>
  );
}

/**
 * The exhibit as an object you can inspect: its real 3D model when it has one, a 360° orbit from
 * Dreamina frames, or its picture in holographic relief. The flat image always stays underneath:
 * it carries the alt text, the shared-element transition and the restoration.
 */
export function ExhibitInspector3D({ exhibit, restoring }: { exhibit: Exhibit; restoring: boolean }) {
  const reduced = useReducedMotion();
  const view2d = useView2D();
  const gl = !view2d && hasWebGL();
  const accent = getRoom(exhibit.room)?.nebula[0] ?? "#38BDF8";
  const modes: Mode[] = [
    ...(gl && exhibit.model3d ? (["model"] as const) : []),
    ...(exhibit.orbitFrames ? (["orbit"] as const) : []),
    ...(gl ? (["relief"] as const) : []),
    "image",
  ];
  const preferred: Mode = gl && exhibit.model3d ? "model" : exhibit.orbitFrames ? "orbit" : gl && !reduced ? "relief" : "image";
  const [chosen, setChosen] = useState<Mode | null>(null);
  const mode = chosen && modes.includes(chosen) ? chosen : preferred;
  const [ready, setReady] = useState(false);
  const onReady = useCallback(() => setReady(true), []);
  const [hotspot, setHotspot] = useState<number | null>(null);
  const overlay = mode !== "image";
  const hotspots = mode === "model" ? (exhibit.hotspots ?? []) : [];
  const current = hotspot === null ? undefined : hotspots[hotspot];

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
                <HolographicImage3D key={exhibit.id} exhibit={exhibit} restoring={restoring} rimColor={accent} onReady={onReady} />
              ) : (
                <div role="img" aria-label={`Modèle en trois dimensions : ${exhibit.imageAlt}`} className="absolute inset-0">
                  <ModelInspector exhibit={exhibit} active={hotspot} accent={accent} onHotspot={(i) => setHotspot(i < 0 ? null : i)} onReady={onReady} />
                </div>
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
                setHotspot(null);
                setChosen(m);
              }}
              className="rounded-full border border-line px-3 py-1.5 font-mono text-xs uppercase tracking-wider text-muted hover:text-ink aria-pressed:border-[var(--room)] aria-pressed:bg-ink/5 aria-pressed:text-ink"
            >
              {LABELS[m]}
            </button>
          ))}
          {HINTS[mode] && <span className="text-sm text-muted">{HINTS[mode]}</span>}
        </div>
      )}

      {hotspots.length > 0 && (
        <div className="panel mt-3 rounded-2xl p-4">
          <p className="hud-label">Points d'intérêt</p>
          <ol className="mt-2 flex flex-wrap gap-2">
            {hotspots.map((h, i) => (
              <li key={h.label}>
                <button
                  type="button"
                  aria-pressed={hotspot === i}
                  onClick={() => setHotspot(hotspot === i ? null : i)}
                  className="flex items-center gap-2 rounded-full border border-line px-3 py-1.5 text-sm font-semibold hover:border-[var(--room)] aria-pressed:border-gold aria-pressed:bg-gold/15"
                >
                  <span aria-hidden="true" className="grid size-5 place-items-center rounded-full bg-[var(--room)] font-mono text-xs text-void">
                    {i + 1}
                  </span>
                  {h.label}
                </button>
              </li>
            ))}
          </ol>
          <p aria-live="polite" className="mt-3 min-h-6 text-muted">
            {current ? current.text : "Choisissez un point, sur le modèle ou dans cette liste, pour l'examiner de près."}
          </p>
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
