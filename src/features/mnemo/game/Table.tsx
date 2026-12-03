import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import { CARNET_PATH, exhibitHref, exhibitLinkLabel } from '../config'
import { useHost } from '../host'
import { FLOOR_CHIPS, HINT_COST, PAYOUT, type Stake } from '../core/wallet'
import { Chip } from '../ui/Chip'
import { IconCheck, IconCross, IconFalc, IconLens } from '../ui/icons'
import { CardBack } from './CardBack'
import { CatalogueCard } from './CatalogueCard'
import type { useRound } from './useRound'
import styles from './Table.module.css'

const SLOTS = ['A', 'B', 'C'] as const
const STAKES: Stake[] = [1, 2, 3]
const plural = (n: number, word: string) => `${n} ${word}${n > 1 ? 's' : ''}`

type Props = {
  game: ReturnType<typeof useRound>
  chips: number
  reducedMotion: boolean
  onRespin: () => void
}

/** The felt table: card backs, then the deal, the bet, and the reveal. */
export function Table({ game, chips, reducedMotion, onRespin }: Props) {
  const { round } = game
  const { phase, deal } = round
  const { onVisit } = useHost()
  /** In the 3D museum, the link walks there; elsewhere it is a plain link to the exhibit's page. */
  const visit = (museumId: string | undefined) =>
    onVisit && museumId
      ? (e: React.MouseEvent) => {
          e.preventDefault()
          onVisit(museumId)
        }
      : undefined
  const sectionRef = useRef<HTMLElement>(null)
  const verdictRef = useRef<HTMLHeadingElement>(null)

  // Cards just landed: bring the table into view if it isn't (mobile).
  useEffect(() => {
    if (phase !== 'betting' || !sectionRef.current) return
    const r = sectionRef.current.getBoundingClientRect()
    if (r.top > window.innerHeight * 0.6) {
      sectionRef.current.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth', block: 'start' })
    }
  }, [phase, reducedMotion])

  // After the reveal, focus the verdict so keyboard and screen-reader users land on it.
  useEffect(() => {
    if (phase === 'revealed') verdictRef.current?.focus()
  }, [phase])

  const showDeck = deal && (phase === 'betting' || phase === 'revealing' || phase === 'revealed')

  return (
    <section ref={sectionRef} className={styles.table} aria-labelledby="table-titre" id="table">
      <div className={styles.inner}>
        <div className={styles.head}>
          <h2 id="table-titre" className={styles.title}>
            La table{showDeck && <span className={`num ${styles.year}`}> {deal.year}</span>}
          </h2>
          <p className={styles.voice}>{voiceLine(round.phase, round.error)}</p>
          {showDeck && deal.origin === 'memoire' && (
            <p className={styles.memo}>MNÉMO joue de mémoire&nbsp;: son IA est hors ligne, ses bluffs viennent de son carnet.</p>
          )}
        </div>

        {!showDeck && (
          <ul className={styles.cards} aria-label="Cartes face cachée">
            {SLOTS.map((s) => (
              <li key={s} className={phase === 'dealing' ? styles.shuffling : undefined}>
                <CardBack slot={s} />
              </li>
            ))}
          </ul>
        )}

        {showDeck && phase !== 'revealed' && (
          <fieldset className={styles.deck} disabled={phase === 'revealing'}>
            <legend className={styles.legend}>Quelle carte MNÉMO a-t-elle inventée&nbsp;?</legend>
            <ul className={styles.cards}>
              {deal.cards.map((c, i) => {
                const id = `carte-${c.key}`
                const falc = round.falc[c.key]
                return (
                  <li key={c.key} className={styles.dealt} style={{ '--i': i } as React.CSSProperties}>
                    <input
                      type="radio"
                      name="carte"
                      id={id}
                      className={styles.radio}
                      checked={round.pick === i}
                      onChange={() => game.pick(i as 0 | 1 | 2)}
                    />
                    <CatalogueCard as="label" htmlFor={id} card={c} slot={SLOTS[i]} text={falc} mine={round.pick === i} />
                    <button
                      type="button"
                      className={styles.falc}
                      onClick={() => game.falc(c.key)}
                      disabled={!!falc || game.falcPending[c.key]}
                    >
                      <IconFalc />
                      {falc ? 'Version facile à lire' : game.falcPending[c.key] ? 'MNÉMO simplifie…' : 'Lire en facile à lire'}
                      <span className="visually-hidden"> : carte {SLOTS[i]}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </fieldset>
        )}

        {showDeck && phase !== 'revealed' && (
          <div className={styles.controls}>
            <fieldset className={styles.stakes} disabled={phase === 'revealing'}>
              <legend className={styles.legend}>Votre mise</legend>
              <div className={styles.stakeRow}>
                {STAKES.map((s) => (
                  <span key={s} className={styles.stake}>
                    <input
                      type="radio"
                      name="mise"
                      id={`mise-${s}`}
                      className={styles.radio}
                      checked={round.stake === s}
                      onChange={() => game.setStake(s)}
                    />
                    <label htmlFor={`mise-${s}`}>
                      <Chip value={s} size={40} />
                      {plural(s, 'jeton')}
                    </label>
                  </span>
                ))}
              </div>
            </fieldset>

            <dl className={styles.odds} aria-label="Cotes de la donne">
              <div>
                <dt>Vous démasquez le faux</dt>
                <dd className="num">+{round.stake * PAYOUT}</dd>
              </div>
              <div>
                <dt>MNÉMO vous trompe</dt>
                <dd className="num">−{round.stake}</dd>
              </div>
              <div>
                <dt>Au hasard, vous gagnez</dt>
                <dd>
                  <span className="num">1</span> fois sur <span className="num">3</span>
                </dd>
              </div>
            </dl>
            <p className={styles.fine}>
              Paiement <span className="num">2</span> contre <span className="num">1</span>&nbsp;: un pari juste, sans
              avantage pour la maison. Pas d’argent réel&nbsp;: les jetons se gagnent, ils ne s’achètent jamais, et votre
              réserve ne descend pas sous <span className="num">{FLOOR_CHIPS}</span>.
            </p>

            <div className={styles.buttons}>
              <button
                type="button"
                className={styles.hint}
                onClick={game.hint}
                disabled={!!round.hint || game.hintPending || phase === 'revealing'}
              >
                <IconLens />
                {round.hint ? 'Indice acheté' : game.hintPending ? 'MNÉMO hésite…' : chips > FLOOR_CHIPS ? `Indice (−${HINT_COST} jeton)` : 'Indice (offert)'}
              </button>
              <button
                type="button"
                className={styles.reveal}
                aria-disabled={round.pick === null || phase === 'revealing'}
                aria-describedby={round.pick === null ? 'reveal-help' : undefined}
                onClick={game.reveal}
              >
                {phase === 'revealing' ? 'MNÉMO retourne les cartes…' : 'Démasquer cette carte'}
              </button>
            </div>
            {round.pick === null && (
              <p id="reveal-help" className={styles.fine}>
                Choisissez d’abord la carte que vous croyez inventée.
              </p>
            )}
            <p className={styles.hintText} aria-live="polite">
              {round.hint && (
                <>
                  <span className={styles.hintLabel}>MNÉMO murmure&nbsp;:</span> {round.hint}
                </>
              )}
            </p>
            {(round.error || game.notice) && (
              <p className={styles.error} role="alert">
                {round.error ?? game.notice}
              </p>
            )}
          </div>
        )}

        {phase === 'revealed' && deal && round.reveal && (
          <>
            <div className={styles.verdict}>
              <h3 ref={verdictRef} tabIndex={-1} className={styles.verdictTitle}>
                {round.reveal.correct ? 'Bien vu.' : 'MNÉMO vous a eu.'}{' '}
                <span className={`num ${round.reveal.correct ? styles.win : styles.loss}`}>
                  {round.reveal.correct ? `+${round.stake * PAYOUT}` : `−${round.stake}`} jetons
                </span>
              </h3>
              <p className={styles.tell}>
                <span className={styles.hintLabel}>Carte {SLOTS[round.reveal.fakeIndex]}, inventée. Ce qui la trahissait&nbsp;:</span>{' '}
                {round.reveal.tell}
              </p>
              <p className={styles.fine}>
                {keptLine(round.reveal.cards.filter((c) => !c.fake).length)} <Link to={CARNET_PATH}>votre carnet</Link>.
              </p>
              <button type="button" className={styles.reveal} onClick={onRespin}>
                Relancer la bille
              </button>
            </div>
            <ul className={styles.cards} aria-label="Cartes retournées">
              {deal.cards.map((c, i) => {
                const v = round.reveal?.cards[i]
                if (!v) return null
                return (
                  <li key={c.key}>
                    <CatalogueCard
                      card={c}
                      slot={SLOTS[i]}
                      text={round.falc[c.key]}
                      verdict={v.fake ? 'fake' : 'real'}
                      mine={round.pick === i}
                      footer={
                        v.fake ? (
                          <p className={`${styles.tag} ${styles.tagFake}`}>
                            <IconCross /> Inventé par MNÉMO
                          </p>
                        ) : (
                          <div className={styles.realFoot}>
                            <p className={`${styles.tag} ${styles.tagReal}`}>
                              <IconCheck /> {v.speculative ? 'Archive du musée (2027–2046)' : 'Dans les archives'}
                            </p>
                            <p className={styles.links}>
                              {v.room && v.id && (
                                <Link to={exhibitHref(v)} onClick={visit(v.museumId)}>
                                  {exhibitLinkLabel(v)} →
                                </Link>
                              )}
                              {v.source && (
                                <a href={v.source} target="_blank" rel="noreferrer">
                                  Source<span className="visually-hidden"> (nouvel onglet)</span>
                                </a>
                              )}
                            </p>
                          </div>
                        )
                      }
                    />
                  </li>
                )
              })}
            </ul>
          </>
        )}
      </div>
    </section>
  )
}

function keptLine(n: number): string {
  const s = n > 1 ? 's' : ''
  return `${n} souvenir${s} vrai${s} rangé${s} dans`
}

function voiceLine(phase: string, error: string | null): string {
  switch (phase) {
    case 'spinning':
      return 'MNÉMO bat les cartes pendant que la bille tourne…'
    case 'dealing':
      return 'MNÉMO réfléchit. Il fouille ses souvenirs de cette année-là…'
    case 'error':
      return error ?? 'MNÉMO a perdu le fil. Relancez la bille.'
    case 'betting':
      return 'Deux souvenirs viennent des archives du musée. Le troisième, je l’ai inventé. Lequel ?'
    case 'revealing':
      return 'Les jeux sont faits…'
    case 'revealed':
      return 'Les cartes sont retournées.'
    default:
      return 'Les cartes seront distribuées quand la bille s’arrêtera.'
  }
}
