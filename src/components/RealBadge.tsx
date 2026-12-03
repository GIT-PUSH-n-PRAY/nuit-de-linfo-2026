export function RealBadge({ real }: { real: boolean }) {
  return real ? (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-encre/25 bg-cartel px-2.5 py-0.5 text-sm font-semibold text-encre">
      <svg aria-hidden="true" width="10" height="10" viewBox="0 0 10 10"><circle cx="5" cy="5" r="4" fill="currentColor" /></svg>
      Authentique
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-nuit px-2.5 py-0.5 text-sm font-semibold text-lune">
      <svg aria-hidden="true" width="10" height="10" viewBox="0 0 10 10"><path d="M6.5 1a4 4 0 1 0 2.5 7A5 5 0 0 1 6.5 1z" fill="currentColor" /></svg>
      Souvenir du futur
    </span>
  );
}
