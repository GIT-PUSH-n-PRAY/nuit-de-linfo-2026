import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { exhibitHref, JACKPOT_PATH } from '../config'
import type { Exhibit } from '../core/schema'
import { sound } from '../core/sound'
import { POINTER_COMPACT, POINTER_DESKTOP, spinDurationMs } from '../core/spin'
import { JACKPOT_YEAR, POCKETS, YEARS } from '../core/years'
import { markJackpot, PAYOUT } from '../core/wallet'
import { Table } from '../game/Table'
import { useRound } from '../game/useRound'
import { useWallet } from '../game/useWallet'
import { IconDice } from '../ui/icons'
import { MemoryMeter } from '../ui/MemoryMeter'
import { useMediaQuery } from '../ui/useMediaQuery'
import { usePageTitle } from '../ui/usePageTitle'
import { useReducedMotion, useView2D } from '../ui/useMotion'
import { useHost } from '../host'
import { WheelSvg } from '../wheel/WheelSvg'
import { useWheel } from '../wheel/useWheel'
import { useCan3D, useWheel3D } from '../wheel/useWheel3D'
import { usePrefs } from '../game/usePrefs'
import { CasinoBar } from './CasinoBar'
import styles from './Casino.module.css'
import { Main } from '../ui/Main'
import { at } from '../core/at'

/**
 * Layout: MNÉMO's voice + controls on the left, the wheel rising from the
 * right edge like a deco sunrise, the felt table with the three cards below.
 */
export default function Casino() {
  usePageTitle('La roulette du temps')
  const [wallet, updateWallet] = useWallet()
  const compact = useMediaQuery('(max-width: 860px)')
  // Pointer faces the text: 9 o'clock on desktop, 6 o'clock on small screens.
  const pointer = compact ? POINTER_COMPACT : POINTER_DESKTOP
  const reduced = useReducedMotion()
  const view2d = useView2D()
  const host = useHost()
  const wheel = useWheel(pointer, reduced)
  const game = useRound(wheel.controller, updateWallet, host.onRecall)
  const [prefs, updatePrefs] = usePrefs()
  // The 3D wheel needs a real GPU (WebGL, not software rendering) and no reduced-motion request.
  // null = not probed yet (the probe waits for the player's first input).
  const can3D = useCan3D(reduced)
  const wheelHost = useRef<HTMLDivElement>(null)
  const is3D = useWheel3D({
    controller: wheel.controller,
    svgViewRef: wheel.svgViewRef,
    host: wheelHost,
    // Reduced motion and the "Roue 3D" switch both fall back to the 2D wheel.
    enabled: can3D === true && !prefs.flat && !view2d,
    pointer,
    highlight: wheel.state === 'landed' ? wheel.index : null,
    themeKey: prefs.tapis ? 'tapis' : 'minuit',
  })
  const { round } = game
  const spinning = wheel.state === 'spinning'
  const busy = spinning || round.phase === 'dealing' || round.phase === 'revealing'
  const navigate = useNavigate()
  // Arriving from a museum exhibit (?annee=2015): MNÉMO greets the visitor with that year.
  const [params] = useSearchParams()
  const fromYear = YEARS.find((y) => String(y) === params.get('annee')) ?? null
  const [hasard, setHasard] = useState(false)
  const alive = useRef(true)
  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      sound.stop()
    }
  }, [])

  // Sounds follow the wheel and the reveal (all silent unless the player turned sound on).
  useEffect(() => {
    if (wheel.state === 'spinning') sound.rattle(spinDurationMs(reduced))
    if (wheel.state === 'landed') {
      sound.stop()
      sound.play(wheel.year === JACKPOT_YEAR ? 'jackpot' : 'tick')
    }
  }, [wheel.state, wheel.year, reduced])
  useEffect(() => {
    if (round.phase !== 'revealed' || !round.reveal) return
    sound.play('glitch')
    if (!round.reveal.correct) return
    const t = setTimeout(() => sound.play('clink'), 320)
    return () => clearTimeout(t)
  }, [round.phase, round.reveal])

  /**
   * "Hasard total": the ball picks a year, chance picks one of its exhibits,
   * and the player is taken straight to that museum room. No bet, no chips.
   */
  const playHasard = () => {
    if (busy || hasard) return
    const landed = wheel.controller.spin()
    if (!landed) return
    setHasard(true)
    void Promise.all([landed, import('../../../../data/exhibits.json')]).then(async ([year, mod]) => {
      updateWallet((w) => markJackpot(w, year))
      const pool = (mod.default as Exhibit[]).filter((e) => e.year === year)
      // Leave time to read the year before leaving the table.
      await new Promise((r) => setTimeout(r, reduced ? 700 : 1600))
      if (!alive.current) return
      const pick = pool[at(crypto.getRandomValues(new Uint32Array(1)), 0) % Math.max(1, pool.length)]
      if (year === JACKPOT_YEAR || !pick) navigate(JACKPOT_PATH)
      else navigate(exhibitHref(pick))
    })
  }

  // Escape skips the spin animation (the result is already decided).
  useEffect(() => {
    if (!spinning) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && wheel.controller.skip()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [spinning, wheel.controller])

  const respin = () => {
    document.getElementById('contenu')?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth' })
    document.getElementById('spin')?.focus({ preventScroll: true })
    game.spin()
  }

  return (
    <div className={styles.page}>
      <CasinoBar chips={wallet.chips} />

      <Main className={styles.stage}>
        <section className={styles.voice} aria-labelledby="mnemo-titre">
          <h1 id="mnemo-titre" className={styles.title}>
            Vos souvenirs de 2046 s’effacent. Je peux vous en rendre un.
          </h1>
          {compact ? (
            <p className={styles.lede}>
              Je suis MNÉMO. La bille choisit une année, je vous montre trois souvenirs&nbsp;: j’en ai inventé un. À
              vous de le démasquer.
            </p>
          ) : (
            <p className={styles.lede}>
              Je suis MNÉMO, l’IA qui vous a envoyé dans le futur. Lancez la bille&nbsp;: elle choisira une année entre
              2006 et 2046. Je vous montrerai trois souvenirs de cette année-là, mais j’en aurai inventé un. À vous de le
              démasquer.
            </p>
          )}

          {fromYear && (
            <p className={styles.lede}>
              Vous arrivez de <span className="num">{fromYear}</span>. La bille, elle, ne se laisse pas
              influencer&nbsp;: chaque année garde sa chance.
            </p>
          )}

          <p className={styles.result} aria-hidden="true">
            {wheel.year ? (
              <>
                La bille s’arrête sur <span className={`num ${styles.resultYear}`}>{wheel.year}</span>
              </>
            ) : (
              ' '
            )}
          </p>
          {wheel.year === JACKPOT_YEAR && !hasard && (
            <p className={styles.jackpot}>
              <Link to={JACKPOT_PATH}>Zéro vert&nbsp;! La salle secrète de MNÉMO est ouverte →</Link>
            </p>
          )}

          <div className={styles.actions}>
            <button id="spin" type="button" className={styles.spin} aria-disabled={busy} onClick={game.spin}>
              {spinning ? 'Rien ne va plus…' : wheel.year ? 'Relancer la bille' : 'Lancer la bille'}
            </button>
            {spinning && (
              <button type="button" className={styles.skip} onClick={() => wheel.controller.skip()}>
                Passer l’animation
              </button>
            )}
            {!spinning && (
              <button type="button" className={styles.random} aria-disabled={busy || hasard} onClick={playHasard}>
                <IconDice />
                Hasard total
                <span className="visually-hidden">&nbsp;: le hasard choisit une salle du musée et vous y emmène</span>
              </button>
            )}
            {!reduced && (
              <button
                type="button"
                // Space is reserved from the first paint; the switch shows once the GPU is known good.
                className={`${styles.mode} ${can3D ? '' : styles.modePending}`}
                aria-pressed={!prefs.flat}
                aria-disabled={spinning}
                onClick={() => wheel.controller.state !== 'spinning' && updatePrefs({ flat: !prefs.flat })}
              >
                Roue 3D
              </button>
            )}
            <p className={styles.odds}>
              Chaque année a <span className="num">1</span> chance sur <span className="num">{POCKETS}</span>. Le bluff
              se cache dans <span className="num">1</span> carte sur <span className="num">3</span>, et le démasquer
              paie <span className="num">{PAYOUT}</span> contre <span className="num">1</span>.
            </p>
          </div>
          <MemoryMeter />
        </section>

        <div className={styles.wheelWrap} data-wheel={is3D ? '3d' : '2d'}>
          <div ref={wheelHost} className={styles.wheel3d} aria-hidden="true" />
          <WheelSvg
            className={is3D ? styles.svgHidden : undefined}
            rotation={wheel.initialRotation}
            pointer={pointer}
            highlight={wheel.state === 'landed' ? wheel.index : null}
            {...wheel.refs}
          />
        </div>
        <p className="visually-hidden" aria-live="polite" role="status">
          {hasard && wheel.year
            ? `La bille s’arrête sur ${wheel.year}. Hasard total : MNÉMO vous ouvre une salle du musée…`
            : announce(wheel.state, wheel.year ?? null, round)}
        </p>
      </Main>

      <Table game={game} chips={wallet.chips} reducedMotion={reduced} onRespin={respin} />
    </div>
  )
}

const SLOTS = ['A', 'B', 'C']

function announce(
  wheelState: string,
  year: number | null,
  round: ReturnType<typeof useRound>['round'],
): string {
  if (wheelState === 'spinning') return 'La bille est lancée. Rien ne va plus.'
  if (!year) return ''
  const landed =
    year === JACKPOT_YEAR ? `La bille s’arrête sur ${JACKPOT_YEAR}, le zéro vert. Jackpot.` : `La bille s’arrête sur ${year}.`
  switch (round.phase) {
    case 'dealing':
      return `${landed} MNÉMO réfléchit…`
    case 'betting':
      return `${landed} Trois souvenirs sont sur la table. Lequel MNÉMO a-t-il inventé ?`
    case 'error':
      return `${landed} ${round.error ?? ''}`
    case 'revealing':
      return 'MNÉMO retourne les cartes…'
    case 'revealed': {
      const r = round.reveal
      if (!r) return ''
      const fake = SLOTS[r.fakeIndex]
      return r.correct
        ? `Bien vu : la carte ${fake} était inventée. Vous gagnez ${round.stake * PAYOUT} jetons.`
        : `Perdu : la carte ${fake} était inventée. Vous perdez ${round.stake} jeton${round.stake > 1 ? 's' : ''}.`
    }
    default:
      return landed
  }
}
