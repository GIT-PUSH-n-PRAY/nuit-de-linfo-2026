import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { useVisited } from "../hooks/useVisited";

/**
 * The museum's memory as a moon that fills phase by phase, echoing the Nuit de l'Info's moon.
 * The text label carries the information; the moon is decoration.
 */
export function MoonPhase({ fraction, size = 36 }: { fraction: number; size?: number }) {
  const f = Math.min(1, Math.max(0, fraction));
  const r = 16;
  // lit part: right half-disc plus an ellipse whose width sweeps from -r to +r
  const rx = Math.abs(1 - 2 * f) * r;
  const sweepInner = f < 0.5 ? 0 : 1;
  const d = f === 0 ? "" : `M 18 2 A ${r} ${r} 0 0 1 18 34 A ${rx} ${r} 0 0 ${sweepInner} 18 2 Z`;

  return (
    <svg width={size} height={size} viewBox="0 0 36 36" aria-hidden="true" focusable="false">
      <circle cx="18" cy="18" r={r} fill="var(--color-nuit-2)" stroke="var(--color-lune)" strokeWidth="1.5" />
      {f >= 1 ? (
        <circle cx="18" cy="18" r={r} fill="var(--color-lune)" />
      ) : (
        d && <path className="moon-lit" d={d} fill="var(--color-lune)" />
      )}
    </svg>
  );
}

/** Shown once, at the moment the last memory comes back. */
function Celebration({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      aria-labelledby="celebration-title"
      className="celebration m-auto max-w-lg rounded-2xl bg-nuit p-8 text-center text-cartel shadow-2xl on-dark"
    >
      <div className="mx-auto w-fit">
        <MoonPhase fraction={1} size={120} />
      </div>
      <h2 id="celebration-title" className="mt-6 text-3xl font-extrabold">Tout vous revient.</h2>
      <p className="mt-3 text-lg text-mur">
        Les quinze souvenirs de 2046 sont restaurés. Il ne reste plus qu'à construire cet avenir-là.
        Quel souvenir du futur aimeriez-vous ajouter ?
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to="/expo-temporaire" viewTransition className="btn-moon" onClick={onClose}>
          Ajouter mon souvenir
        </Link>
        <button type="button" className="btn-secondary border-lune text-lune hover:bg-nuit-2" onClick={onClose}>
          Continuer la visite
        </button>
      </div>
    </dialog>
  );
}

export function MemoryProgress() {
  const { progress, complete } = useVisited();
  const fraction = progress.total ? progress.visited / progress.total : 0;

  // glow when the count goes up; celebrate only when completion happens during this visit
  // (adjusting state while rendering when a value changes, as recommended by React)
  const [previous, setPrevious] = useState(progress.visited);
  const [pulseKey, setPulseKey] = useState(0);
  const [celebrate, setCelebrate] = useState(false);
  if (progress.visited !== previous) {
    if (progress.visited > previous) {
      setPulseKey((k) => k + 1);
      if (complete) setCelebrate(true);
    }
    setPrevious(progress.visited);
  }

  return (
    <div className="flex items-center gap-2.5">
      <span key={pulseKey} className={pulseKey ? "moon-pulse inline-flex" : "inline-flex"}>
        <MoonPhase fraction={fraction} />
      </span>
      <p className="text-sm leading-tight text-mur" aria-live="polite">
        <span className="block font-semibold text-cartel">
          Mémoire restaurée : {progress.visited}/{progress.total}
        </span>
        {complete && <span className="block text-lune">Tout vous revient !</span>}
      </p>
      <Celebration open={celebrate} onClose={() => setCelebrate(false)} />
    </div>
  );
}
