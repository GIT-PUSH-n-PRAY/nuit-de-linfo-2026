import { useEffect, useId, useRef, useState } from "react";
import { useA11ySettings, type A11ySettings } from "../hooks/useA11ySettings";

const SIZES: { value: A11ySettings["textSize"]; label: string }[] = [
  { value: 0, label: "Normal" },
  { value: 1, label: "Grand" },
  { value: 2, label: "Très grand" },
  { value: 3, label: "Immense" },
];

type Toggle = "view2d" | "easyReading" | "highContrast" | "reduceMotion";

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

  const toggle = (key: Toggle, label: string, hint: string) => (
    <label className="flex cursor-pointer items-start gap-3 rounded-xl px-2 py-2 hover:bg-ink/5">
      <input
        type="checkbox"
        checked={settings[key]}
        onChange={(e) => update({ [key]: e.target.checked })}
        className="mt-1 size-5 shrink-0 accent-[var(--color-accent)]"
      />
      <span>
        <span className="block font-semibold">{label}</span>
        <span className="block text-sm text-muted">{hint}</span>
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
        className="flex h-10 items-center gap-2 whitespace-nowrap rounded-full border border-line px-3 text-sm font-semibold text-ink hover:border-accent"
      >
        <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
          <circle cx="12" cy="4" r="2" />
          <path d="M4 8l8 2 8-2M12 10v5m0 0l-3 6m3-6l3 6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        <span className="hidden sm:inline">Affichage</span>
        <span className="sr-only sm:hidden">Affichage</span>
      </button>

      <div
        ref={panelRef}
        id={panelId}
        hidden={!open}
        className="glass scroll-dark absolute right-0 z-50 mt-3 max-h-[calc(100dvh-6rem)] w-[min(23rem,calc(100vw-1.5rem))] overflow-y-auto rounded-2xl p-4 text-ink"
      >
        <h2 className="mb-1 text-xl font-bold">Le musée à votre façon</h2>
        <p className="mb-3 text-sm text-muted">Ces réglages restent enregistrés pour votre prochaine visite.</p>

        {toggle("view2d", "Vue 2D éditoriale", "Sans 3D ni effets de lumière, fond clair : plus calme et plus léger.")}

        <fieldset className="my-2 px-2">
          <legend className="font-semibold">Taille du texte</legend>
          <div className="mt-2 grid grid-cols-2 gap-2">
            {SIZES.map((s) => (
              <label
                key={s.value}
                className="flex cursor-pointer items-center gap-2 rounded-lg border border-line px-2 py-1.5 has-[:checked]:border-accent has-[:checked]:bg-accent/15"
              >
                <input
                  type="radio"
                  name="text-size"
                  checked={settings.textSize === s.value}
                  onChange={() => update({ textSize: s.value })}
                  className="accent-[var(--color-accent)]"
                />
                {s.label}
              </label>
            ))}
          </div>
        </fieldset>

        {toggle("easyReading", "Lecture facilitée", "Police très lisible, lettres et lignes plus espacées : utile en cas de dyslexie.")}
        {toggle("highContrast", "Contraste élevé", "Blanc et jaune sur noir, liens soulignés.")}
        {toggle("reduceMotion", "Réduire les animations", "Plus de saut dans l'hyperespace, de brouillage ni de mouvement de caméra.")}

        <button type="button" onClick={reset} className="mt-2 px-2 text-sm font-semibold text-accent underline">
          Rétablir l'affichage par défaut
        </button>
      </div>
    </div>
  );
}
