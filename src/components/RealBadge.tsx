/** "Archive authentique" (happened, 2006–2026) or "Souvenir du futur" (imagined, 2027–2046). */
export function RealBadge({ real }: { real: boolean }) {
  return real ? (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-accent/50 bg-accent/10 px-2.5 py-0.5 text-sm font-semibold text-ink">
      <svg aria-hidden="true" width="10" height="10" viewBox="0 0 10 10" className="text-accent">
        <circle cx="5" cy="5" r="4" fill="currentColor" />
      </svg>
      Archive authentique
    </span>
  ) : (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-gold/50 bg-gold/10 px-2.5 py-0.5 text-sm font-semibold text-ink">
      <svg aria-hidden="true" width="11" height="11" viewBox="0 0 10 10" className="text-gold">
        <path d="M5 0l1.2 3.8L10 5 6.2 6.2 5 10 3.8 6.2 0 5l3.8-1.2z" fill="currentColor" />
      </svg>
      Souvenir du futur
    </span>
  );
}
