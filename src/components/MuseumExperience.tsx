// The museum, walkable: the 3D building fills the screen and the interface floats over it.
// Every way of moving has a keyboard equivalent, an on-screen button and a pointer gesture:
//   walk      ↑ ↓ / W S        pad ↑ ↓          click on the floor, wheel
//   turn      ← → / A D        pad ↺ ↻          drag
//   sidestep  Q E
//   rooms     1–5, 0 rotunda   room buttons     the coloured lines on the rotunda floor
//   exhibits  Enter inspects   the list         click: walk up to it, click again: inspect
//   back      Échap            "Revenir"
//   tour      the kiosk in the rotunda ("Voulez-vous un guide ?"), or the list; Échap leaves it
import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from "react";
import { Link } from "react-router";
import { THEMES, themeStyle } from "../design/themes";
import { useWarpLink } from "../hooks/useCosmos";
import { useReducedMotion } from "../hooks/useReducedMotion";
import { useVisited } from "../hooks/useVisited";
import { exhibits } from "../lib/exhibits";
import { getRoom, rooms } from "../lib/rooms";
import type { Exhibit, RoomId } from "../lib/types";
import { COFFEE_STATION, GUIDE_STATION, MNEMO_STATION, museumPlan, SPAWN, wingEntrance, type Zone } from "../three/museumPlan";
import { createTableLink } from "../features/mnemo/museum/tableLink";
import { createCoffeeLink } from "../features/coffee/coffeeLink";
import { createNav, useNav, type InspectMode, type Nav } from "./three/museum/nav";
import { createGuide, isGuiding, useGuideSelect, type Guide } from "../features/guide/store";
import { buildStops } from "../features/guide/tour";
import { primeVoice } from "../features/guide/player";
import { RealBadge } from "./RealBadge";
import { View2DButton } from "./View2DButton";

const GalleryScene = lazy(() => import("./three/museum/GalleryScene"));
/* Défi CGI: MNÉMO's roulette table in the rotunda, and its game panel. Neither is in the first download. */
const MnemoStation = lazy(() => import("../features/mnemo/museum/RouletteTable"));
const MnemoPanel = lazy(() => import("../features/mnemo/museum/MnemoPanel"));
const MNEMO = MNEMO_STATION.id;
/* The guided tour: its kiosk and Nova in the canvas, its bar and subtitles over it. Nova and the
   commentary are only downloaded when a visitor starts the tour. */
const GuideLayer = lazy(() => import("../features/guide/GuideLayer"));
const GuideHud = lazy(() => import("../features/guide/GuideHud").then((m) => ({ default: m.GuideHud })));
const GUIDE = GUIDE_STATION.id;
const NOVA_HINT_KEY = "musee-futur:nova-hint";
/* The Litha coffee machine (the team's espresso project) on the rotunda's counter, and its screen. */
const CoffeeStation = lazy(() => import("../features/coffee/CoffeeMachine"));
const CoffeePanel = lazy(() => import("../features/coffee/CoffeePanel"));
const CAFE = COFFEE_STATION.id;

const PLAN = museumPlan(
  rooms.map((r) => r.id),
  exhibits,
);
const STOPS = buildStops(PLAN);

const KEYS: Record<string, string> = {
  ArrowUp: "forward",
  KeyW: "forward",
  ArrowDown: "back",
  KeyS: "back",
  ArrowLeft: "left",
  KeyA: "left",
  ArrowRight: "right",
  KeyD: "right",
  KeyQ: "strafeL",
  KeyE: "strafeR",
  ShiftLeft: "fast",
  ShiftRight: "fast",
};

const ERA_NAME = { archives: "Archives, 2006 → 2026", future: "Souvenirs du futur, 2027 → 2046" } as const;

function zoneName(z: Zone) {
  if (z.kind === "rotunda") return { title: "La rotonde", sub: "Cinq salles, une par thème. Suivez une ligne de couleur." };
  if (z.kind === "entrance")
    return z.part === "outside"
      ? { title: "Le parvis", sub: "Entrez : la visite commence au hall d'accueil." }
      : { title: "Le hall d'accueil", sub: "Tout droit, la rotonde et ses cinq salles." };
  const w = PLAN.wings[z.wing];
  return { title: getRoom(w?.room)?.name ?? "", sub: ERA_NAME[z.era] };
}

const defaultMode = (e: Exhibit): InspectMode => (e.model3d ? "model" : "image");
const byId = new Map(exhibits.map((e) => [e.id, e]));

/* ------------------------------------------------------------------ pieces of the interface */

function PadButton({ nav, k, label, discrete, children }: { nav: Nav; k: string; label: string; discrete: () => void; children: React.ReactNode }) {
  const release = () => nav.keys.delete(k);
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className="grid size-11 place-items-center rounded-xl text-lg font-bold hover:bg-ink/10 active:bg-ink/20"
      onPointerDown={(e) => {
        nav.keys.add(k);
        e.currentTarget.setPointerCapture?.(e.pointerId);
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
      onClick={(e) => {
        if (e.detail === 0) discrete(); // keyboard activation: one step, one turn
      }}
    >
      <span aria-hidden="true">{children}</span>
    </button>
  );
}

function Pad({ nav }: { nav: Nav }) {
  return (
    <div data-hud role="group" aria-label="Se déplacer" className="glass pointer-events-auto grid grid-cols-3 gap-0.5 rounded-2xl p-1">
      <span />
      <PadButton nav={nav} k="forward" label="Avancer" discrete={() => nav.step(1.5)}>↑</PadButton>
      <span />
      <PadButton nav={nav} k="left" label="Tourner à gauche" discrete={() => nav.turn(Math.PI / 6)}>↺</PadButton>
      <PadButton nav={nav} k="back" label="Reculer" discrete={() => nav.step(-1.5)}>↓</PadButton>
      <PadButton nav={nav} k="right" label="Tourner à droite" discrete={() => nav.turn(-Math.PI / 6)}>↻</PadButton>
    </div>
  );
}

const SHORTCUTS: [string, string][] = [
  ["↑ ↓ ou W S (Z S en AZERTY)", "avancer, reculer"],
  ["← → ou A D (Q D en AZERTY)", "tourner à gauche, à droite"],
  ["Q E (A E en AZERTY)", "pas de côté"],
  ["Maj", "marcher plus vite"],
  ["1 à 5", "aller dans une salle"],
  ["0 ou Origine", "revenir à la rotonde"],
  ["Fin", "ressortir sur le parvis, devant l'entrée"],
  ["Entrée", "inspecter l'œuvre devant vous, jouer, commander un café"],
  ["1 à 5 devant la machine à café", "choisir une boisson"],
  ["Échap", "revenir en arrière, quitter la visite guidée"],
  ["En inspection : ← → ↑ ↓, + −", "tourner l'objet, zoomer"],
  ["Souris", "cliquer le sol pour y aller, glisser pour regarder, molette pour avancer"],
  ["?", "afficher cette aide"],
];

function Help({ open, onClose }: { open: boolean; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    // browsers without showModal (old engines, jsdom) still get an open dialog
    if (open && !d.open) {
      if (typeof d.showModal === "function") d.showModal();
      else d.setAttribute("open", "");
    }
    if (!open && d.open) {
      if (typeof d.close === "function") d.close();
      else d.removeAttribute("open");
    }
  }, [open]);
  return (
    <dialog ref={ref} onClose={onClose} aria-labelledby="museum-help-title" className="glass m-auto w-[min(34rem,calc(100vw-2rem))] rounded-2xl p-6 text-ink backdrop:bg-black/60">
      <h2 id="museum-help-title" className="text-2xl font-bold">
        Se déplacer dans le musée
      </h2>
      <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
        {SHORTCUTS.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="font-mono font-medium">{k}</dt>
            <dd className="text-muted">{v}</dd>
          </div>
        ))}
      </dl>
      <form method="dialog" className="mt-5">
        <button type="submit" className="btn-primary">
          Fermer
        </button>
      </form>
    </dialog>
  );
}

/** What the visitor is looking at, and what they can do with it. */
function ExhibitPanel({ nav, exhibit, inspecting }: { nav: Nav; exhibit: Exhibit; inspecting: InspectMode | null }) {
  const warpLink = useWarpLink();
  const room = getRoom(exhibit.room);
  const era = exhibit.year <= 2026 ? "archives" : "future";
  const t = THEMES[exhibit.room][era];
  const fire = (key: string) => window.dispatchEvent(new KeyboardEvent("keydown", { key }));
  return (
    <div className="glass rise pointer-events-auto rounded-2xl p-4" style={themeStyle(exhibit.room, era)} data-era={era}>
      <p className="font-mono text-xs" style={{ color: t.accent }}>
        {exhibit.year} · {room?.name}
      </p>
      <p className="font-display text-xl font-semibold leading-tight">{exhibit.title}</p>
      <p className="mt-0.5 text-sm text-muted">{exhibit.inventor}</p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <RealBadge real={exhibit.real} />
      </div>

      {inspecting === "model" && exhibit.hotspots && exhibit.hotspots.length > 0 && (
        <ol className="mt-3 space-y-1 text-sm">
          {exhibit.hotspots.map((h, i) => (
            <li key={i} className="flex gap-2">
              <span className="grid size-5 shrink-0 place-items-center rounded-full font-mono text-xs font-semibold text-slate-950" style={{ background: t.accent }} aria-hidden="true">
                {i + 1}
              </span>
              <span>
                <strong>{h.label}</strong> <span className="text-muted">{h.text}</span>
              </span>
            </li>
          ))}
        </ol>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        {inspecting ? (
          <>
            <button type="button" className="btn-ghost h-9 px-3 text-sm" onClick={() => nav.back()}>
              Revenir <kbd className="ml-1 font-mono text-xs text-muted">Échap</kbd>
            </button>
            {exhibit.model3d && (
              <button type="button" className="btn-ghost h-9 px-3 text-sm" aria-pressed={inspecting === "model"} onClick={() => nav.inspect(exhibit.id, inspecting === "model" ? "image" : "model")}>
                {inspecting === "model" ? "Voir l'image" : "Voir l'objet"}
              </button>
            )}
            <span role="group" aria-label="Zoom" className="flex gap-1">
              <button type="button" className="btn-ghost size-9 p-0 text-lg" aria-label="Zoomer" onClick={() => fire("+")}>
                +
              </button>
              <button type="button" className="btn-ghost size-9 p-0 text-lg" aria-label="Dézoomer" onClick={() => fire("-")}>
                −
              </button>
              {inspecting === "model" && (
                <>
                  <button type="button" className="btn-ghost size-9 p-0 text-lg" aria-label="Tourner l'objet vers la gauche" onClick={() => fire("ArrowLeft")}>
                    ⟲
                  </button>
                  <button type="button" className="btn-ghost size-9 p-0 text-lg" aria-label="Tourner l'objet vers la droite" onClick={() => fire("ArrowRight")}>
                    ⟳
                  </button>
                </>
              )}
            </span>
          </>
        ) : (
          <>
            {exhibit.model3d && (
              <button type="button" className="btn-primary h-9 px-3 text-sm" onClick={() => nav.inspect(exhibit.id, "model")}>
                Inspecter l'objet
              </button>
            )}
            <button type="button" className={`${exhibit.model3d ? "btn-ghost" : "btn-primary"} h-9 px-3 text-sm`} onClick={() => nav.inspect(exhibit.id, "image")}>
              Inspecter l'image
            </button>
          </>
        )}
        <Link
          to={`/expo/${exhibit.id}`}
          onClick={warpLink(`/expo/${exhibit.id}`, { year: exhibit.year, color: room?.nebula[0] })}
          className="inline-flex h-9 items-center px-2 text-sm font-semibold text-accent underline"
        >
          Ouvrir la fiche
        </Link>
      </div>
      {inspecting && (
        <p className="mt-2 font-mono text-xs text-muted">
          {inspecting === "model" ? "Glisser : tourner autour · molette ou pincer : zoom" : "Glisser ou molette arrière : reprendre la visite · molette avant ou pincer : zoom"}
        </p>
      )}
    </div>
  );
}

/** In front of MNÉMO's table: what it is, and the way to sit down and play. */
function StationCard({ nav }: { nav: Nav }) {
  return (
    <div className="glass rise pointer-events-auto rounded-2xl p-4">
      <p className="font-mono text-xs text-gold">Rotonde · Défi « Casino du Temps »</p>
      <p className="font-display text-xl font-semibold leading-tight">{MNEMO_STATION.title}</p>
      <p className="mt-0.5 text-sm text-muted">MNÉMO, le croupier du temps, vous montre trois souvenirs d&rsquo;une année. Il en a inventé un : démasquez-le, et les vrais reviennent dans le musée.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="btn-primary h-9 px-3 text-sm" onClick={() => nav.inspect(MNEMO, "model")}>
          Jouer <kbd className="ml-1 font-mono text-xs">Entrée</kbd>
        </button>
        <button type="button" className="btn-ghost h-9 px-3 text-sm" onClick={() => nav.back()}>
          Revenir <kbd className="ml-1 font-mono text-xs text-muted">Échap</kbd>
        </button>
      </div>
    </div>
  );
}

/** In front of the coffee counter: the way to the machine's screen. */
function CafeCard({ nav }: { nav: Nav }) {
  return (
    <div className="glass rise pointer-events-auto rounded-2xl p-4">
      <p className="font-mono text-xs text-gold">Rotonde · Accueil</p>
      <p className="font-display text-xl font-semibold leading-tight">{COFFEE_STATION.title}</p>
      <p className="mt-0.5 text-sm text-muted">La machine Litha vous prépare un café : espresso, ristretto, cappuccino, café crème ou latte macchiato.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button type="button" className="btn-primary h-9 px-3 text-sm" onClick={() => nav.inspect(CAFE, "model")}>
          Commander <kbd className="ml-1 font-mono text-xs">Entrée</kbd>
        </button>
        <button type="button" className="btn-ghost h-9 px-3 text-sm" onClick={() => nav.back()}>
          Revenir <kbd className="ml-1 font-mono text-xs text-muted">Échap</kbd>
        </button>
      </div>
    </div>
  );
}

/** The list of all exhibits, room by room: the keyboard and screen-reader route through the museum. */
/**
 * Over the canvas until the rotunda is ready (see GalleryScene's onLoad): the visitor sees the
 * museum being prepared, not a black canvas filling in piece by piece. Fades out (at once with
 * reduced motion), then leaves the page.
 */
function MuseumLoading({ percent, ready, reduced }: { percent: number; ready: boolean; reduced: boolean }) {
  const [gone, setGone] = useState(false);
  useEffect(() => {
    if (!ready) return;
    const t = window.setTimeout(() => setGone(true), reduced ? 0 : 700);
    return () => window.clearTimeout(t);
  }, [ready, reduced]);
  if (gone) return null;
  return (
    <div
      data-testid="museum-loading"
      aria-hidden={ready}
      className={`pointer-events-none absolute inset-0 grid place-items-center bg-[#0d0b08] ${reduced ? "" : "transition-opacity duration-700"} ${ready ? "opacity-0" : "opacity-100"}`}
    >
      <div role="status" className="flex w-[min(20rem,80vw)] flex-col items-center gap-3 text-center">
        <p className="font-display text-2xl text-[#f3ece0]">Le musée se prépare…</p>
        <div className="h-1 w-full overflow-hidden rounded-full bg-white/10" aria-hidden="true">
          <div className={`h-full rounded-full bg-[#d8b56a] ${reduced ? "" : "transition-[width] duration-300"}`} style={{ width: `${Math.max(4, percent)}%` }} />
        </div>
        <p className="font-mono text-xs text-[#b9ad98]">{ready ? "Bienvenue" : `${percent} %`}</p>
      </div>
    </div>
  );
}

function Drawer({ nav, open, onToggle, isVisited, onGuide }: { nav: Nav; open: boolean; onToggle: () => void; isVisited: (id: string) => boolean; onGuide: () => void }) {
  const snap = useNav(nav);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const order = PLAN.bays;
  const onListKey = (e: ReactKeyboardEvent<HTMLUListElement>) => {
    const i = buttons.current.findIndex((b) => b === document.activeElement);
    if (i < 0) return;
    const delta = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0;
    if (!delta) return;
    e.preventDefault();
    e.stopPropagation();
    const total = order.length + 3; // MNÉMO's table, the guided tour, the coffee counter, then the exhibits
    buttons.current[(i + delta + total) % total]?.focus();
  };
  return (
    <nav data-hud data-keys-local aria-label="Œuvres exposées" className="pointer-events-none flex min-h-0 w-full flex-col items-end">
      <button type="button" aria-expanded={open} aria-controls="museum-drawer" onClick={onToggle} className="glass pointer-events-auto hidden h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold sm:flex">
        {open ? "Masquer la liste" : `Toutes les œuvres (${order.length})`}
      </button>
      <div id="museum-drawer" hidden={!open} className="glass pointer-events-auto flex sm:mt-2 min-h-0 w-full flex-col rounded-2xl p-2">
        <ul className="scroll-dark flex min-h-0 flex-col gap-0.5 overflow-y-auto" onKeyDown={onListKey}>
          <li>
            <p className="flex items-center gap-2 px-3 pb-0.5 pt-3 font-display text-base font-semibold">
              <span aria-hidden="true" className="h-3 w-1 rounded-full bg-gold" />
              Rotonde
              <span className="ml-auto font-mono text-xs font-normal text-muted">touche 0</span>
            </p>
            <button
              ref={(el) => {
                buttons.current[0] = el;
              }}
              type="button"
              onClick={() => (snap.focus === MNEMO ? nav.inspect(MNEMO, "model") : nav.approach(MNEMO))}
              aria-current={snap.focus === MNEMO ? "location" : undefined}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left hover:bg-ink/5 aria-[current=location]:bg-ink/10"
            >
              <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-gold" />
              <span className="min-w-0">
                <span className="block truncate font-semibold">{MNEMO_STATION.title}</span>
                <span className="block font-mono text-xs text-muted">MNÉMO, le croupier du temps · jouer</span>
              </span>
            </button>
            <button
              ref={(el) => {
                buttons.current[1] = el;
              }}
              type="button"
              onClick={onGuide}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left hover:bg-ink/5"
            >
              <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-sky-300" />
              <span className="min-w-0">
                <span className="block truncate font-semibold">{GUIDE_STATION.title}</span>
                <span className="block font-mono text-xs text-muted">Nova, le robot guide · commencer</span>
              </span>
            </button>
            <button
              ref={(el) => {
                buttons.current[2] = el;
              }}
              type="button"
              onClick={() => (snap.focus === CAFE ? nav.inspect(CAFE, "model") : nav.approach(CAFE))}
              aria-current={snap.focus === CAFE ? "location" : undefined}
              className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left hover:bg-ink/5 aria-[current=location]:bg-ink/10"
            >
              <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-[#4f9d63]" />
              <span className="min-w-0">
                <span className="block truncate font-semibold">{COFFEE_STATION.title}</span>
                <span className="block font-mono text-xs text-muted">Machine à café Litha · commander</span>
              </span>
            </button>
          </li>
          {order.map((b, i) => {
            const e = b.exhibit;
            const head = i === 0 || order[i - 1]?.wing !== b.wing;
            const eraHead = head || order[i - 1]?.era !== b.era;
            const t = THEMES[b.room][b.era];
            return (
              <li key={e.id}>
                {head && (
                  <p className="flex items-center gap-2 px-3 pb-0.5 pt-3 font-display text-base font-semibold">
                    <span aria-hidden="true" className="h-3 w-1 rounded-full" style={{ background: THEMES[b.room].band }} />
                    {getRoom(b.room)?.name}
                    <span className="ml-auto font-mono text-xs font-normal text-muted">touche {b.wing + 1}</span>
                  </p>
                )}
                {eraHead && <p className="px-3 pb-1 pt-1 font-mono text-[0.7rem] text-muted">{b.era === "archives" ? "Archives" : "Souvenirs du futur"}</p>}
                <button
                  ref={(el) => {
                    buttons.current[i + 3] = el;
                  }}
                  type="button"
                  onClick={() => (snap.focus === e.id ? nav.inspect(e.id, defaultMode(e)) : nav.approach(e.id))}
                  aria-current={snap.focus === e.id ? "location" : undefined}
                  className="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left hover:bg-ink/5 aria-[current=location]:bg-ink/10"
                >
                  <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${isVisited(e.id) ? "" : "opacity-40"}`} style={{ background: t.accent }} />
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{e.title}</span>
                    <span className="block font-mono text-xs text-muted">
                      {e.year}
                      {e.model3d && " · objet 3D"}
                      {!isVisited(e.id) && " · souvenir effacé"}
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}

/* ------------------------------------------------------------------ the experience */

interface Props {
  /** start at this theme's doorway instead of the rotunda */
  startRoom?: RoomId;
  /** start seated at a station of the rotunda, its panel open ("mnemo": the /casino link) */
  startStation?: string;
}

export default function MuseumExperience({ startRoom, startStation }: Props) {
  const { isVisited } = useVisited();
  const reduced = useReducedMotion();
  const startPose = useCallback((room?: RoomId) => {
    const w = PLAN.wings.find((x) => x.room === room);
    return w ? wingEntrance(w) : SPAWN;
  }, []);
  const [nav] = useState(() => {
    const station = PLAN.stations.find((x) => x.id === startStation);
    const n = createNav(PLAN, station ? station.view : startPose(startRoom));
    if (station) n.set({ focus: station.id, inspect: { id: station.id, mode: "model" } });
    return n;
  });
  const reducedRef = useRef(reduced);
  useEffect(() => {
    reducedRef.current = reduced;
  }, [reduced]);
  // the link reads the ref later, when a spin starts (never during render)
  // eslint-disable-next-line react-hooks/refs
  const [mnemo] = useState(() => createTableLink(() => reducedRef.current));
  const [cafe] = useState(createCoffeeLink);
  const [guide] = useState<Guide>(() => createGuide(STOPS.length));
  const guiding = useGuideSelect(guide, isGuiding);
  const guideOn = useGuideSelect(guide, (s) => s.status !== "off");
  /** the visitor takes the wheel: the tour waits for them (Reprendre) */
  const holdTour = useCallback(() => {
    if (guide.get().status === "running") guide.pause();
  }, [guide]);
  // called in the click or key press itself: the browser then lets Nova's voice play
  // "Nova vous attend": suggested in the rotunda until the visitor starts a tour or closes it
  const [novaHint, setNovaHint] = useState(() => {
    try {
      return localStorage.getItem(NOVA_HINT_KEY) !== "1";
    } catch {
      return true;
    }
  });
  const dismissNovaHint = useCallback(() => {
    setNovaHint(false);
    try {
      localStorage.setItem(NOVA_HINT_KEY, "1");
    } catch {
      // private mode: shown again next visit
    }
  }, []);
  const startTour = useCallback(() => {
    const g = guide.get();
    if (g.status === "paused") {
      guide.resume();
      return;
    }
    if (g.status === "running" || g.status === "loading") return;
    primeVoice(STOPS[0]?.id ?? "welcome", g.voice);
    nav.keys.clear();
    nav.set({ focus: null, inspect: null, hover: null });
    dismissNovaHint();
    guide.start();
  }, [guide, nav, dismissNovaHint]);
  // ?probe (and development): the tour's store on window.__guide, to drive and measure it
  useEffect(() => {
    if (!import.meta.env.DEV && !window.location.search.includes("probe")) return;
    (window as unknown as { __guide?: Guide }).__guide = guide;
  }, [guide]);
  const visit = useCallback((id: string) => nav.approach(id), [nav]);
  const leave = useCallback(() => nav.back(), [nav]);
  const snap = useNav(nav);
  const [drawer, setDrawer] = useState(false);
  const [help, setHelp] = useState(false);
  const debug = useRef<HTMLDivElement>(null);
  const tip = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; y: number; moved: boolean } | null>(null);

  // the site's menu opened another room while the museum is on screen: be there
  const shownRoom = useRef(startRoom);
  useEffect(() => {
    if (shownRoom.current === startRoom) return;
    shownRoom.current = startRoom;
    nav.teleport(startPose(startRoom));
  }, [nav, startRoom, startPose]);

  const onSelect = useCallback(
    (id: string, mode: InspectMode) => {
      if (id === GUIDE) {
        startTour();
        return;
      }
      holdTour();
      const s = nav.get();
      if (s.inspect?.id === id) return;
      if (s.focus === id) nav.inspect(id, mode);
      else nav.approach(id);
    },
    [nav, startTour, holdTour],
  );

  // keyboard
  useEffect(() => {
    const isForm = (t: EventTarget | null) => t instanceof Element && !!t.closest("input, textarea, select, [contenteditable], dialog");
    const down = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || isForm(e.target) || help) return;
      const s = nav.get();
      if (e.key === "?") {
        setHelp(true);
        e.preventDefault();
        return;
      }
      if (e.key === "Escape" && isGuiding(guide.get())) {
        guide.exit();
        e.preventDefault();
        return;
      }
      if (e.key === "Escape") {
        if (s.inspect || s.focus) {
          nav.back();
          e.preventDefault();
        }
        return;
      }
      if (s.inspect) return; // the inspect controls have the arrows and + −
      const inList = e.target instanceof Element && !!e.target.closest("[data-keys-local]");
      const onControl = e.target instanceof Element && !!e.target.closest("button, a");
      if (e.key === "Enter" && !onControl && s.focus === GUIDE) {
        startTour();
        e.preventDefault();
        return;
      }
      if (e.key === "Enter" && !onControl && (s.focus === MNEMO || s.focus === CAFE)) {
        nav.inspect(s.focus, "model");
        e.preventDefault();
        return;
      }
      if (e.key === "Enter" && !onControl && s.focus) {
        const ex = byId.get(s.focus);
        if (ex) nav.inspect(ex.id, defaultMode(ex));
        e.preventDefault();
        return;
      }
      if (/^Digit[0-5]$/.test(e.code) || e.key === "Home" || (KEYS[e.code] && !(inList && e.key.startsWith("Arrow")))) holdTour();
      if (/^Digit[1-5]$/.test(e.code)) {
        nav.goWing(Number(e.code.slice(5)) - 1);
        e.preventDefault();
        return;
      }
      if (e.code === "Digit0" || e.key === "Home") {
        nav.goHome();
        e.preventDefault();
        return;
      }
      if (e.key === "End") {
        nav.goEntrance();
        e.preventDefault();
        return;
      }
      const k = KEYS[e.code];
      if (!k || (inList && e.key.startsWith("Arrow"))) return;
      nav.keys.add(k);
      if (e.code !== "ShiftLeft" && e.code !== "ShiftRight") e.preventDefault();
    };
    const up = (e: KeyboardEvent) => {
      const k = KEYS[e.code];
      if (k) nav.keys.delete(k);
    };
    const blur = () => nav.keys.clear();
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);
    window.addEventListener("blur", blur);
    return () => {
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      window.removeEventListener("blur", blur);
    };
  }, [nav, help, guide, startTour, holdTour]);

  // pointer: drag to look around (grab the view), wheel to walk
  const onPointerDown = (e: ReactPointerEvent) => {
    if ((e.target as Element).closest("[data-hud], a, button")) return;
    drag.current = { x: e.clientX, y: e.clientY, moved: false };
  };
  const onPointerMove = (e: ReactPointerEvent) => {
    const el = tip.current;
    if (el) el.style.transform = `translate(${e.clientX + 16}px, ${e.clientY + 18}px)`;
    const d = drag.current;
    if (!d || !e.buttons || nav.get().inspect) return;
    const dx = e.clientX - d.x;
    const dy = e.clientY - d.y;
    if (!d.moved && Math.hypot(dx, dy) < 6) return;
    d.moved = true;
    nav.look(dx * 0.0042, dy * 0.0032);
    d.x = e.clientX;
    d.y = e.clientY;
  };
  const onPointerUp = (e: ReactPointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (d && !d.moved && !(e.target as Element).closest("[data-hud], a, button")) holdTour();
  };

  // the same element while nothing it needs changes: the HUD re-renders on every hover and zone,
  // the 3D museum must not (a re-render reconciles thousands of objects and ~290 texts)
  const [load, setLoad] = useState({ percent: 0, ready: false });
  const onLoad = useCallback((l: { percent: number; ready: boolean }) => setLoad((x) => (x.ready ? x : l)), []);
  const gallery = useMemo(
    () => (
      <GalleryScene nav={nav} isVisited={isVisited} onSelect={onSelect} debug={debug} onLoad={onLoad}>
        <MnemoStation nav={nav} link={mnemo} onSelect={onSelect} />
        <GuideLayer nav={nav} guide={guide} stops={STOPS} onSelect={onSelect} />
        {/* its own boundary: it never waits for the roulette's models, nor they for it */}
        <Suspense fallback={null}>
          <CoffeeStation nav={nav} link={cafe} onSelect={onSelect} />
        </Suspense>
      </GalleryScene>
    ),
    [nav, isVisited, onSelect, mnemo, cafe, onLoad, guide],
  );

  const zone = zoneName(snap.zone);
  const shownId = snap.inspect?.id ?? snap.hover ?? snap.focus;
  const shown = shownId ? byId.get(shownId) : undefined;
  const hovered = snap.hover && !snap.inspect ? byId.get(snap.hover) : undefined;
  const atTable = shownId === MNEMO;
  // while Nova leads the way, the tour's bar replaces the exhibit card and the pad
  const led = useGuideSelect(guide, (g) => g.status === "loading" || g.status === "running");
  const playing = snap.inspect?.id === MNEMO;
  const atCafe = shownId === CAFE;
  const ordering = snap.inspect?.id === CAFE;
  const wing = snap.zone.kind === "wing" ? PLAN.wings[snap.zone.wing] : undefined;
  const style = wing && snap.zone.kind === "wing" ? themeStyle(wing.room, snap.zone.era) : undefined;
  const restored = wing ? wing.bays.filter((b) => isVisited(b.exhibit.id)).length : null;

  return (
    <div
      className="fixed inset-0 touch-none overflow-hidden"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={() => {
        drag.current = null;
      }}
      onWheel={(e) => {
        if (nav.get().inspect || (e.target as Element).closest("[data-hud]")) return;
        holdTour();
        nav.step(Math.max(-1.5, Math.min(1.5, -e.deltaY * 0.012)));
      }}
    >
      <Suspense fallback={null}>
        <div className="absolute inset-0">{gallery}</div>
      </Suspense>
      <MuseumLoading percent={load.percent} ready={load.ready} reduced={reduced} />
      <div ref={debug} data-testid="museum-pose" hidden />

      {/* where am I: top left */}
      <div data-hud hidden={playing || guiding || ordering} className="pointer-events-none absolute left-3 top-20 w-[min(24rem,calc(100vw-1.5rem))] sm:left-6 sm:top-24" style={style}>
        <div className="glass pointer-events-auto rounded-2xl p-4" data-era={snap.zone.kind === "wing" ? snap.zone.era : undefined}>
          <p className="hud-label">{snap.zone.kind !== "wing" ? "Musée du Futur" : `Salle ${(wing?.index ?? 0) + 1} sur 5 · ${restored}/${wing?.bays.length} souvenirs restaurés`}</p>
          <h1 className="mt-1 text-3xl font-semibold leading-tight sm:text-4xl">{zone.title}</h1>
          <p className="mt-1 text-sm text-muted">{zone.sub}</p>
          <nav aria-label="Aller dans une salle" className="mt-3">
            <ul className="flex flex-wrap gap-1.5">
              <li>
                <button type="button" onClick={() => nav.goEntrance()} aria-current={snap.zone.kind === "entrance" ? "location" : undefined} className="flex h-9 items-center gap-1.5 rounded-full border border-line px-3 text-sm font-semibold hover:border-ink aria-[current=location]:bg-ink/10">
                  <kbd className="font-mono text-xs text-muted">Fin</kbd> Entrée
                </button>
              </li>
              <li>
                <button type="button" onClick={() => nav.goHome()} aria-current={snap.zone.kind === "rotunda" ? "location" : undefined} className="flex h-9 items-center gap-1.5 rounded-full border border-line px-3 text-sm font-semibold hover:border-ink aria-[current=location]:bg-ink/10">
                  <kbd className="font-mono text-xs text-muted">0</kbd> Rotonde
                </button>
              </li>
              {PLAN.wings.map((w) => {
                const r = getRoom(w.room);
                const here = snap.zone.kind === "wing" && snap.zone.wing === w.index;
                return (
                  <li key={w.room}>
                    <button
                      type="button"
                      onClick={() => nav.goWing(w.index)}
                      aria-current={here ? "location" : undefined}
                      title={r?.name}
                      className="flex h-9 items-center gap-1.5 rounded-full border px-3 text-sm font-semibold aria-[current=location]:bg-ink/10"
                      style={{ borderColor: here ? THEMES[w.room].band : "var(--color-line)" }}
                    >
                      <span aria-hidden="true" className="size-2.5 rounded-full" style={{ background: THEMES[w.room].band }} />
                      <kbd className="font-mono text-xs text-muted">{w.index + 1}</kbd>{" "}
                      <span className="sr-only lg:not-sr-only">{r?.name.split(" ")[0]}</span>
                      <span className="sr-only">{`, ${r?.name}`}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <View2DButton />
            <button type="button" onClick={() => setHelp(true)} className="glass flex h-10 items-center gap-2 rounded-full px-4 text-sm font-semibold">
              <kbd className="font-mono" aria-hidden="true">
                ?
              </kbd>
              Commandes
            </button>
            <button type="button" aria-expanded={drawer} aria-controls="museum-drawer" onClick={() => setDrawer((d) => !d)} className="glass flex h-10 items-center rounded-full px-4 text-sm font-semibold sm:hidden">
              {drawer ? "Masquer la liste" : "Œuvres"}
            </button>
            <Link to="/salles" viewTransition className="text-sm font-semibold text-accent underline">
              Constellation
            </Link>
          </div>
        </div>
      </div>

      {/* the exhibit: bottom left */}
      {atTable && !playing && !led && (
        <div data-hud className="pointer-events-none absolute inset-x-3 bottom-24 sm:inset-x-auto sm:bottom-6 sm:left-6 sm:w-[27rem]">
          <StationCard nav={nav} />
        </div>
      )}
      {/* MNÉMO's game: a bottom sheet on phones, the left column on wider screens */}
      {playing && (
        <div data-hud className="pointer-events-none absolute inset-x-2 bottom-2 top-[38vh] flex flex-col justify-end sm:inset-x-auto sm:bottom-6 sm:left-6 sm:top-24 sm:w-[30rem]">
          <Suspense fallback={<p className="glass rounded-2xl p-4 font-mono text-sm text-muted" role="status">MNÉMO s&rsquo;installe…</p>}>
            <MnemoPanel link={mnemo} onBack={leave} onVisit={visit} />
          </Suspense>
        </div>
      )}

      {atCafe && !ordering && (
        <div data-hud className="pointer-events-none absolute inset-x-3 bottom-24 sm:inset-x-auto sm:bottom-6 sm:left-6 sm:w-[27rem]">
          <CafeCard nav={nav} />
        </div>
      )}
      {/* the coffee machine's screen: a bottom sheet on phones, the left column on wider screens */}
      {ordering && (
        <div data-hud className="pointer-events-none absolute inset-x-2 bottom-2 top-[34vh] flex flex-col justify-end sm:inset-x-auto sm:bottom-6 sm:left-6 sm:top-24 sm:w-[32rem]">
          <Suspense fallback={<p className="glass rounded-2xl p-4 font-mono text-sm text-muted" role="status">La machine chauffe…</p>}>
            <CoffeePanel link={cafe} onBack={leave} />
          </Suspense>
        </div>
      )}

      {shown && !led && (
        <div data-hud className="pointer-events-none absolute inset-x-3 bottom-24 sm:inset-x-auto sm:bottom-6 sm:left-6 sm:w-[27rem]">
          <ExhibitPanel key={shown.id} nav={nav} exhibit={shown} inspecting={snap.inspect?.id === shown.id ? snap.inspect.mode : null} />
        </div>
      )}

      {/* list, then pad: right column */}
      <div className="pointer-events-none absolute bottom-4 right-3 top-20 z-10 flex w-[min(20rem,calc(100vw-1.5rem))] flex-col items-end gap-3 sm:bottom-6 sm:right-6 sm:top-24">
        <Drawer nav={nav} open={drawer} onToggle={() => setDrawer((d) => !d)} isVisited={isVisited}
          onGuide={() => {
            // the list would cover Nova on a phone
            setDrawer(false);
            startTour();
          }}
        />
        {!snap.inspect && !led && (
          <div className="mt-auto">
            <Pad nav={nav} />
          </div>
        )}
      </div>

      {novaHint && !guideOn && snap.zone.kind === "rotunda" && !snap.focus && !snap.inspect && (
        <div data-hud className="pointer-events-none absolute inset-x-3 bottom-[9.5rem] flex justify-center sm:inset-x-auto sm:bottom-auto sm:left-1/2 sm:top-24 sm:-translate-x-1/2">
          <div role="note" aria-label="Visite guidée" className="glass pointer-events-auto flex items-center gap-3 rounded-2xl py-1.5 pl-4 pr-1.5 text-sm sm:rounded-full">
            <span aria-hidden="true" className="size-2 shrink-0 rounded-full bg-sky-300 motion-safe:animate-pulse" />
            <span>
              <strong className="font-semibold">Nova</strong>, le robot guide, vous attend près de son pupitre.
            </span>
            <button type="button" className="btn-primary h-8 shrink-0 px-3 text-sm" onClick={startTour}>
              Suivre Nova
            </button>
            <button type="button" aria-label="Masquer la suggestion" className="grid size-8 shrink-0 place-items-center rounded-full text-muted hover:bg-ink/10 hover:text-ink" onClick={dismissNovaHint}>
              <svg aria-hidden="true" width="12" height="12" viewBox="0 0 12 12" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
                <path d="M2 2l8 8M10 2l-8 8" />
              </svg>
            </button>
          </div>
        </div>
      )}

      {guideOn && (
        <Suspense fallback={null}>
          <GuideHud guide={guide} stops={STOPS} />
        </Suspense>
      )}

      {/* what a click will do */}
      <div ref={tip} aria-hidden="true" className="pointer-events-none fixed left-0 top-0 z-10" style={{ transition: reduced ? "none" : undefined }}>
        {snap.hover === GUIDE && !snap.inspect && (
          <span className="glass block whitespace-nowrap rounded-full px-3 py-1 text-sm font-semibold">
            {guiding ? "Reprendre la visite" : "Commencer la visite guidée"} · <span lang="en">Start the guided tour</span>
          </span>
        )}
        {snap.hover === MNEMO && !snap.inspect && (
          <span className="glass block whitespace-nowrap rounded-full px-3 py-1 text-sm font-semibold">
            {snap.focus === MNEMO ? "Jouer" : "Approcher"} · MNÉMO, le croupier du temps
          </span>
        )}
        {snap.hover === CAFE && !snap.inspect && (
          <span className="glass block whitespace-nowrap rounded-full px-3 py-1 text-sm font-semibold">
            {snap.focus === CAFE ? "Commander" : "Approcher"} · Machine à café Litha
          </span>
        )}
        {hovered && (
          <span className="glass block whitespace-nowrap rounded-full px-3 py-1 text-sm font-semibold">
            {snap.focus === hovered.id ? "Inspecter" : "Approcher"} · {hovered.title}
          </span>
        )}
      </div>

      <p className="sr-only" aria-live="polite">
        {guiding ? "Visite guidée en cours avec Nova, le robot guide. Échap pour quitter." : ordering ? `${COFFEE_STATION.title} : choisissez une boisson, touches 1 à 5. Échap pour revenir.` : atCafe && snap.focus === CAFE ? `Devant : ${COFFEE_STATION.title}. Entrée pour commander.` : playing ? `${MNEMO_STATION.title} : MNÉMO vous attend. Échap pour revenir.` : atTable && snap.focus === MNEMO ? `Devant : ${MNEMO_STATION.title}. Entrée pour jouer.` : snap.inspect && shown ? `Inspection : ${shown.title}. Échap pour revenir.` : snap.focus && shown ? `Devant : ${shown.title}, ${shown.year}. Entrée pour inspecter.` : `${zone.title}. ${zone.sub}`}
      </p>

      <Help open={help} onClose={() => setHelp(false)} />
    </div>
  );
}
