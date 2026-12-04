import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { useVisited } from "../hooks/useVisited";

/** Circular gauge of restored memories. Decorative: the text next to it carries the value. */
export function MemoryRing({ fraction, size = 34, stroke = 3 }: { fraction: number; size?: number; stroke?: number }) {
  const f = Math.min(1, Math.max(0, fraction));
  const r = 16 - stroke / 2;
  const c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true" focusable="false" className="-rotate-90">
      <circle cx="16" cy="16" r={r} fill="none" stroke="var(--color-line)" strokeWidth={stroke} />
      <circle
        cx="16"
        cy="16"
        r={r}
        fill="none"
        stroke="var(--color-gold)"
        strokeWidth={stroke}
        strokeLinecap="round"
        strokeDasharray={`${c * f} ${c}`}
        className="transition-[stroke-dasharray] duration-1000 ease-out"
      />
      <circle cx="16" cy="16" r={r * 0.42} fill="var(--color-gold)" opacity={0.15 + f * 0.75} />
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
      className="celebration glass m-auto max-w-lg rounded-3xl p-8 text-center text-ink"
    >
      <div className="mx-auto w-fit">
        <MemoryRing fraction={1} size={120} stroke={2} />
      </div>
      <h2 id="celebration-title" className="mt-6 text-4xl font-extrabold">Tout vous revient.</h2>
      <p className="mt-3 text-lg text-muted">
        Les quinze souvenirs de 2046 sont restaurés. Il ne reste plus qu'à construire cet avenir-là.
        Quel souvenir du futur aimeriez-vous ajouter ?
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link to="/expo-temporaire" viewTransition className="btn-primary" onClick={onClose}>
          Ajouter mon souvenir
        </Link>
        <button type="button" className="btn-ghost" onClick={onClose}>
          Continuer la visite
        </button>
      </div>
    </dialog>
  );
}

/** "Mémoire restaurée : X/15" in the HUD, pulsing each time a memory comes back. */
export function MemoryProgress({ compact = false }: { compact?: boolean }) {
  const { progress, complete } = useVisited();
  const fraction = progress.total ? progress.visited / progress.total : 0;

  // adjusting state while rendering when a value changes, as recommended by React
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

  const count = `${String(progress.visited).padStart(2, "0")}/${progress.total}`;
  return (
    <div className="flex items-center gap-2">
      <span key={pulseKey} className={pulseKey ? "moon-pulse inline-flex" : "inline-flex"}>
        <MemoryRing fraction={fraction} />
      </span>
      <p className="shrink-0 font-mono text-xs leading-tight text-muted" aria-live="polite">
        {/* beside the full navigation row the label leaves its room to the links, until 1824 px */}
        <span className={compact ? "sr-only" : "sr-only sm:not-sr-only sm:block sm:whitespace-nowrap min-[104rem]:max-[114rem]:sr-only"}>Mémoire restaurée</span>
        <span className="block text-sm font-semibold text-ink tabular-nums">
          <span className="sr-only">: </span>
          {count}
        </span>
      </p>
      <Celebration open={celebrate} onClose={() => setCelebrate(false)} />
    </div>
  );
}
