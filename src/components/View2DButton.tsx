import { useA11ySettings } from "../hooks/useA11ySettings";

/** High-contrast switch to the semantic 2D page, readable over any part of a 3D scene. */
export function View2DButton() {
  const { update } = useA11ySettings();
  return (
    <button
      type="button"
      onClick={() => update({ view2d: true })}
      className="inline-flex h-10 items-center gap-2 rounded-full bg-white px-4 text-sm font-bold text-slate-950 shadow-lg ring-2 ring-white hover:bg-amber-100 focus-visible:outline-offset-4"
    >
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.8">
        <rect x="2" y="3" width="12" height="10" rx="1.5" />
        <path d="M2 6.5h12" />
      </svg>
      Vue 2D accessible
    </button>
  );
}
