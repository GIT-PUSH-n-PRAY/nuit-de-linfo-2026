import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";
import { exhibits as museumExhibits } from "../../../lib/exhibits";
import { useVisited } from "../../../hooks/useVisited";
import { useReducedMotion } from "../../../hooks/useReducedMotion";
import { CARNET_PATH, JACKPOT_PATH } from "../config";
import { at } from "../core/at";
import { sound } from "../core/sound";
import { spinDurationMs } from "../core/spin";
import { JACKPOT_YEAR, POCKETS, YEARS } from "../core/years";
import { markJackpot, PAYOUT } from "../core/wallet";
import { announce } from "../game/announce";
import { Table } from "../game/Table";
import { PrefsContext, usePrefs, usePrefsState } from "../game/usePrefs";
import { useRound } from "../game/useRound";
import { useWallet, WalletContext, useWalletState } from "../game/useWallet";
import { HostContext, useHost, type MnemoHost } from "../host";
import { Chip } from "../ui/Chip";
import { IconDice, IconSound } from "../ui/icons";
import type { TableLink } from "./tableLink";
import "../styles/mnemo.css";

export interface MnemoPanelProps {
  link: TableLink;
  /** leave the table (the museum's "Revenir", like Échap) */
  onBack: () => void;
  /** walk to an exhibit of the museum */
  onVisit: (museumId: string) => void;
}

/**
 * MNÉMO's game, in the museum's own glass panel, while the visitor stands at the roulette table in
 * the rotunda. The ball spins on the 3D table (RouletteTable); this panel is everything you read and
 * press: the bet, the three cards, the reveal. Same rules, same API, same wallet as /casino.
 */
export default function MnemoPanel({ link, onBack, onVisit }: MnemoPanelProps) {
  const wallet = useWalletState();
  const prefs = usePrefsState();
  const { markVisited } = useVisited();
  const host = useMemo<MnemoHost>(
    () => ({
      embedded: true,
      onRecall: (ids) => ids.forEach(markVisited),
      onVisit,
    }),
    [markVisited, onVisit],
  );
  return (
    <HostContext value={host}>
      <WalletContext value={wallet}>
        <PrefsContext value={prefs}>
          <Game link={link} onBack={onBack} onVisit={onVisit} />
        </PrefsContext>
      </WalletContext>
    </HostContext>
  );
}

function useControllerState(link: TableLink) {
  const c = link.controller;
  const [, force] = useState(0);
  useEffect(() => c.subscribe(() => force((n) => n + 1)), [c]);
  return { state: c.state, year: c.state === "landed" ? c.year : null };
}

function Game({ link, onBack, onVisit }: MnemoPanelProps) {
  const [wallet, updateWallet] = useWallet();
  const [prefs, updatePrefs] = usePrefs();
  const reduced = useReducedMotion();
  const host = useHost();
  const game = useRound(link.controller, updateWallet, host.onRecall);
  const wheel = useControllerState(link);
  const navigate = useNavigate();
  // arriving from an exhibit ("Défier MNÉMO", ?annee=2015)
  const [params] = useSearchParams();
  const fromYear = YEARS.find((y) => String(y) === params.get("annee")) ?? null;
  const { round } = game;
  const spinning = wheel.state === "spinning";
  const busy =
    spinning || round.phase === "dealing" || round.phase === "revealing";
  const [hasard, setHasard] = useState(false);
  const title = useRef<HTMLHeadingElement>(null);
  const alive = useRef(true);

  // keyboard visitors land in the panel when it opens
  useEffect(() => {
    title.current?.focus();
    alive.current = true;
    return () => {
      alive.current = false;
      sound.stop();
    };
  }, []);

  useEffect(() => sound.setEnabled(prefs.sound), [prefs.sound]);
  useEffect(() => {
    if (wheel.state === "spinning") sound.rattle(spinDurationMs(reduced));
    if (wheel.state === "landed") {
      sound.stop();
      sound.play(wheel.year === JACKPOT_YEAR ? "jackpot" : "tick");
    }
  }, [wheel.state, wheel.year, reduced]);

  const toggleSound = () => {
    const on = !prefs.sound;
    sound.setEnabled(on);
    updatePrefs({ sound: on });
    if (on) sound.play("clink");
  };

  /** "Hasard total": the ball picks a year, chance picks one of that year's exhibits, and you walk to it. */
  const playHasard = () => {
    if (busy || hasard) return;
    const landed = link.controller.spin();
    if (!landed) return;
    setHasard(true);
    void landed.then(async (year) => {
      updateWallet((w) => markJackpot(w, year));
      await new Promise((r) => setTimeout(r, reduced ? 700 : 1600));
      if (!alive.current) return;
      setHasard(false);
      const pool = museumExhibits.filter((e) => e.year === year);
      const pick =
        pool[
          at(crypto.getRandomValues(new Uint32Array(1)), 0) %
            Math.max(1, pool.length)
        ];
      if (year === JACKPOT_YEAR || !pick) navigate(JACKPOT_PATH);
      else onVisit(pick.id);
    });
  };

  return (
    <section
      aria-labelledby="mnemo-panel-titre"
      className="mnemo-root mnemo-panel glass rise pointer-events-auto flex max-h-full min-h-0 flex-col overflow-hidden rounded-2xl"
      data-theme={prefs.tapis ? "tapis" : undefined}
    >
      <header className="relative border-b border-line p-4">
        <button
          type="button"
          className="absolute right-3 top-3 grid size-10 place-items-center rounded-full border border-line text-ink transition-colors hover:border-accent hover:bg-ink/10"
          aria-label="Quitter le casino"
          title="Quitter le casino (Échap)"
          onClick={onBack}
        >
          <svg aria-hidden="true" width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <path d="M2 2l10 10M12 2L2 12" />
          </svg>
        </button>
        <p className="hud-label pr-12">Rotonde · La Table du Temps</p>
        <h2
          id="mnemo-panel-titre"
          ref={title}
          tabIndex={-1}
          className="mt-1 pr-12 font-display text-2xl font-semibold leading-tight"
        >
          MNÉMO, le croupier du temps
        </h2>
        {/* no Échap key on a touch screen: only the ✕ there */}
        <p className="mt-1 text-sm text-muted pointer-coarse:hidden">
          Appuyez sur <kbd className="rounded border border-line px-1 font-mono text-xs text-ink">Échap</kbd> ou sur ✕ pour quitter le casino.
        </p>
        <p className="mt-1 hidden text-sm text-muted pointer-coarse:block">Touchez ✕ pour quitter le casino.</p>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <p
            className="mr-auto flex items-center gap-2 font-mono text-sm"
            title="Jetons de mémoire"
          >
            <Chip avatar={prefs.avatar} size={26} />
            <span>
              <span className="num">{wallet.chips}</span> jetons
            </span>
          </p>
          <button
            type="button"
            className="btn-ghost size-9 p-0"
            aria-label="Son"
            aria-pressed={prefs.sound}
            onClick={toggleSound}
          >
            <IconSound on={prefs.sound} />
          </button>
        </div>
      </header>

      <div className="scroll-dark min-h-0 overflow-y-auto">
        <div className="space-y-3 p-4">
          <p className="text-sm text-muted">
            Je suis MNÉMO. La bille choisit une année entre{" "}
            <span className="num">2006</span> et{" "}
            <span className="num">2046</span>, je vous montre trois souvenirs de
            cette année-là&nbsp;: j’en ai inventé un. À vous de le démasquer.
          </p>
          {fromYear && (
            <p className="text-sm text-muted">
              Vous arrivez de <span className="num">{fromYear}</span>. La bille,
              elle, ne se laisse pas influencer&nbsp;: chaque année garde sa
              chance.
            </p>
          )}
          <p className="font-display text-xl" aria-hidden="true">
            {wheel.year ? (
              <>
                La bille s’arrête sur{" "}
                <span className="num text-gold">{wheel.year}</span>
              </>
            ) : spinning ? (
              "Rien ne va plus…"
            ) : (
              " "
            )}
          </p>
          {wheel.year === JACKPOT_YEAR && !hasard && (
            <p>
              <Link
                to={JACKPOT_PATH}
                className="font-semibold text-gold underline"
              >
                Zéro vert&nbsp;! La salle secrète de MNÉMO est ouverte →
              </Link>
            </p>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <button
              id="spin"
              type="button"
              className="btn-primary h-10 px-4"
              aria-disabled={busy}
              onClick={game.spin}
            >
              {spinning
                ? "Rien ne va plus…"
                : wheel.year
                  ? "Relancer la bille"
                  : "Lancer la bille"}
            </button>
            {spinning ? (
              <button
                type="button"
                className="btn-ghost h-10 px-3 text-sm"
                onClick={() => link.controller.skip()}
              >
                Passer l’animation
              </button>
            ) : (
              <button
                type="button"
                className="btn-ghost flex h-10 items-center gap-2 px-3 text-sm"
                aria-disabled={busy || hasard}
                onClick={playHasard}
              >
                <IconDice />
                Hasard total
                <span className="sr-only">
                  &nbsp;: le hasard choisit une œuvre de cette année et vous y
                  emmène
                </span>
              </button>
            )}
            <Link
              to={CARNET_PATH}
              className="ml-auto text-sm font-semibold text-accent underline"
            >
              Mon carnet
            </Link>
          </div>
          <p className="text-xs text-muted">
            Chaque année a <span className="num">1</span> chance sur{" "}
            <span className="num">{POCKETS}</span>. Le bluff se cache dans{" "}
            <span className="num">1</span> carte sur{" "}
            <span className="num">3</span>, et le démasquer paie{" "}
            <span className="num">{PAYOUT}</span> contre{" "}
            <span className="num">1</span>. Années jouables&nbsp;:{" "}
            <span className="num">{YEARS[0]}</span>–
            <span className="num">{YEARS[YEARS.length - 1]}</span>.
          </p>
        </div>
        <Table
          game={game}
          chips={wallet.chips}
          reducedMotion={reduced}
          onRespin={game.spin}
        />
      </div>

      <p className="sr-only" aria-live="polite" role="status">
        {hasard && wheel.year
          ? `La bille s’arrête sur ${wheel.year}. Hasard total : MNÉMO vous emmène vers une œuvre de cette année.`
          : announce(wheel.state, wheel.year ?? null, round)}
      </p>
    </section>
  );
}
