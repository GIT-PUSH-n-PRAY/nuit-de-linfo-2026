import { useEffect, useId, useRef, useState } from "react";
import { useA11ySettings, type A11ySettings } from "../hooks/useA11ySettings";

const SIZES: { value: A11ySettings["textSize"]; label: string }[] = [
  { value: 0, label: "Normal" },
  { value: 1, label: "Grand" },
  { value: 2, label: "Très grand" },
  { value: 3, label: "Immense" },
];

/** Display settings, presented as one of the museum's services rather than a hidden checkbox. */
export function A11yToolbar() {
  const { settings, update, reset } = useA11ySettings();
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    const onClick = (e: MouseEvent) => {
      if (!panelRef.current?.contains(e.target as Node) && !buttonRef.current?.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  const toggle = (key: "easyReading" | "highContrast" | "reduceMotion", label: string, hint: string) => (
    <label className="flex cursor-pointer items-start gap-3 py-2">
      <input
        type="checkbox"
        checked={settings[key]}
        onChange={(e) => update({ [key]: e.target.checked })}
        className="mt-1 size-5 accent-nuit"
      />
      <span>
        <span className="block font-semibold">{label}</span>
        <span className="block text-sm text-gris">{hint}</span>
      </span>
    </label>
  );

  return (
    <div className="relative">
      <button
        ref={buttonRef}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-2 rounded-full border border-lune/60 px-3 py-1.5 text-sm font-semibold text-lune hover:bg-nuit-2"
      >
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="4" r="2" />
          <path d="M4 8l8 2 8-2M12 10v5m0 0l-3 6m3-6l3 6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        Affichage
      </button>

      <div
        ref={panelRef}
        id={panelId}
        hidden={!open}
        className="absolute right-0 z-50 mt-2 w-[min(22rem,calc(100vw-2rem))] rounded-lg bg-cartel p-4 text-encre shadow-2xl ring-1 ring-nuit/20"
      >
        <h2 className="mb-1 text-lg font-bold">Le musée à votre façon</h2>
        <p className="mb-3 text-sm text-gris">Ces réglages restent enregistrés pour votre prochaine visite.</p>

        <fieldset className="mb-2">
          <legend className="font-semibold">Taille du texte</legend>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {SIZES.map((s) => (
              <label
                key={s.value}
                className="flex cursor-pointer items-center gap-2 rounded border border-nuit/20 px-2 py-1.5 has-[:checked]:border-nuit has-[:checked]:bg-lune-pale"
              >
                <input
                  type="radio"
                  name="text-size"
                  checked={settings.textSize === s.value}
                  onChange={() => update({ textSize: s.value })}
                  className="accent-nuit"
                />
                {s.label}
              </label>
            ))}
          </div>
        </fieldset>

        {toggle("easyReading", "Lecture facilitée", "Espacement plus large, une seule police, utile en cas de dyslexie.")}
        {toggle("highContrast", "Contraste élevé", "Noir sur blanc, liens soulignés.")}
        {toggle("reduceMotion", "Réduire les animations", "Plus d'effet de brouillage ni de mouvement.")}

        <button type="button" onClick={reset} className="mt-2 text-sm font-semibold underline">
          Rétablir l'affichage par défaut
        </button>
      </div>
    </div>
  );
}
