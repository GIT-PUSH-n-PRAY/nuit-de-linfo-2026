// The Litha machine's screen, over the museum while the visitor stands at the coffee counter: the
// espresso project's playground without its text. A row of drinks, and the machine making the one
// chosen (its clip, from the project). When the clip ends the drink is served: it stays on the 3D
// machine's drip tray (CoffeeMachine reads the same CoffeeLink).
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import type { CoffeeLink } from "./coffeeLink";
import { clipUrl, DRINKS, drinkById, type Drink, type DrinkId } from "./drinks";

export interface CoffeePanelProps {
  link: CoffeeLink;
  /** leave the counter (the museum's "Revenir", like Échap); none in the 2D hall */
  onBack?: () => void;
}

function CupIcon() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 9h12v5a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5z" />
      <path d="M16 11h1.5a2.5 2.5 0 0 1 0 5H16" />
      <path d="M8 3c0 1.2 1 1.4 1 2.6M12 3c0 1.2 1 1.4 1 2.6" />
    </svg>
  );
}

const two = (n: number) => String(n).padStart(2, "0");

export default function CoffeePanel({ link, onBack }: CoffeePanelProps) {
  const reduced = useReducedMotion();
  const state = useSyncExternalStore(link.subscribe, link.get, link.get);
  const drink: Drink | null = state.drink ? drinkById(state.drink) : null;
  // a new clip element for every order, so the same drink twice plays again from the start
  const [run, setRun] = useState(0);
  const video = useRef<HTMLVideoElement>(null);
  const [broken, setBroken] = useState(false);

  const order = useCallback(
    (id: DrinkId) => {
      setBroken(false);
      setRun((r) => r + 1);
      link.brew(id);
      // reduced motion: no clip, the drink is served at once (its still is shown)
      if (reduced) link.serve();
    },
    [link, reduced],
  );

  // 1 to 5 order a drink, like the playground's keys
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || !/^Digit[1-5]$/.test(e.code)) return;
      if (e.target instanceof Element && e.target.closest("input, textarea, select, [contenteditable], dialog")) return;
      const d = DRINKS[Number(e.code.slice(5)) - 1];
      if (!d) return;
      e.preventDefault();
      order(d.id);
    };
    window.addEventListener("keydown", down);
    return () => window.removeEventListener("keydown", down);
  }, [order]);

  // while the clip plays: its progress to the 3D machine, and the drink served at its end (or cap)
  const brewing = state.phase === "brewing" && !reduced && !broken;
  useEffect(() => {
    if (!brewing || !drink) return;
    const v = video.current;
    if (!v) return;
    let raf = 0;
    const end = () => {
      v.pause();
      link.serve();
    };
    const tick = () => {
      const length = (Number.isFinite(v.duration) && v.duration > 0 ? v.duration : 6) * drink.cap;
      link.advance(v.currentTime / length);
      if (v.currentTime >= length - 0.02 || v.ended) return end();
      raf = requestAnimationFrame(tick);
    };
    v.currentTime = 0;
    void v.play().catch(() => setBroken(true));
    raf = requestAnimationFrame(tick);
    v.addEventListener("ended", end);
    return () => {
      cancelAnimationFrame(raf);
      v.removeEventListener("ended", end);
    };
  }, [brewing, drink, run, link]);
  // no clip (it failed to load or play): the drink is served, its still shown
  useEffect(() => {
    if (broken && state.phase === "brewing") link.serve();
  }, [broken, state.phase, link]);

  const status = !drink ? "PRÊTE" : state.phase === "brewing" ? `${drink.cap < 1 ? "COURT" : "EXTRACTION"} · 9 BAR` : "SERVI";
  const still = !drink ? clipUrl(DRINKS[0] as Drink, "webp") : reduced || broken ? drink.served : null;

  return (
    <section aria-label="Machine à café Litha" className="litha-screen rise pointer-events-auto flex max-h-full min-h-0 flex-col gap-3 rounded-[1.4rem] border border-white/10 bg-[#121110]/95 p-3 text-[#efe9df] shadow-2xl">
      <div className="flex items-center justify-between gap-2 px-1">
        <p className="font-mono text-xs text-[#b9b2a6]">Machine Litha</p>
        {onBack && (
          <button type="button" className="h-8 rounded-full border border-white/15 px-3 text-xs font-semibold hover:bg-white/10" onClick={onBack}>
            Revenir <kbd className="ml-1 font-mono text-[0.65rem] text-[#b9b2a6]">Échap</kbd>
          </button>
        )}
      </div>

      <ul className="grid grid-cols-5 gap-1.5 sm:gap-2" aria-label="Boissons">
        {DRINKS.map((d, i) => {
          const on = drink?.id === d.id;
          return (
            <li key={d.id} className="min-w-0">
              <button
                type="button"
                aria-pressed={on}
                aria-keyshortcuts={String(i + 1)}
                onClick={() => order(d.id)}
                className={`flex h-full w-full flex-col gap-1.5 rounded-xl border p-2 text-left transition-colors sm:p-2.5 ${
                  on ? "border-[#4f9d63] bg-[#1d2f23]" : "border-white/10 bg-[#1c1b19] hover:border-white/25"
                }`}
              >
                <span className="flex items-center justify-between gap-1 font-mono text-[0.65rem] text-[#e0a458]">
                  <span className="flex items-center gap-1">
                    <CupIcon />
                    <span className="hidden sm:inline">{two(i + 1)}</span>
                  </span>
                  <kbd className="hidden rounded border border-white/20 px-1 text-[0.6rem] text-[#b9b2a6] sm:inline">{i + 1}</kbd>
                </span>
                <span className="text-[0.7rem] font-semibold leading-tight sm:text-sm">{d.name}</span>
              </button>
            </li>
          );
        })}
      </ul>

      <div className="flex min-h-0 flex-1 flex-col rounded-2xl border border-white/10 bg-[#1a1917] p-2.5">
        <div className="flex items-center justify-end pb-2">
          <span className={`rounded-full border px-2.5 py-0.5 font-mono text-[0.65rem] ${state.phase === "brewing" ? "border-[#4f9d63] bg-[#1d2f23] text-[#9fe0b0]" : "border-white/15 text-[#b9b2a6]"}`}>{status}</span>
        </div>
        <div className="relative mx-auto aspect-[3/4] max-h-[min(56vh,32rem)] min-h-0 w-full flex-1 overflow-hidden rounded-xl bg-[#202020]">
          {still ? (
            <img src={still} alt="" className="absolute inset-0 size-full object-cover" />
          ) : (
            drink && (
              <video
                key={run}
                ref={video}
                muted
                playsInline
                preload="auto"
                poster={clipUrl(drink, "webp")}
                onError={() => setBroken(true)}
                className="absolute inset-0 size-full object-cover"
                data-testid="litha-clip"
              >
                <source src={clipUrl(drink, "webm")} type="video/webm" />
                <source src={clipUrl(drink, "mp4")} type="video/mp4" onError={() => setBroken(true)} />
              </video>
            )
          )}
          <div className="absolute inset-x-2 bottom-2 flex items-center justify-between rounded-lg border border-white/10 bg-black/60 px-3 py-1.5 font-mono text-[0.65rem] uppercase tracking-wide backdrop-blur">
            <span>{drink?.name ?? "Litha"}</span>
            <span className="text-[#b9b2a6]">9 bar</span>
          </div>
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {!drink ? "Choisissez une boisson, touches 1 à 5." : state.phase === "brewing" ? `Préparation : ${drink.name}.` : `Votre ${drink.name.toLowerCase()} est servi.`}
      </p>
    </section>
  );
}
