import { useEffect, useRef } from 'react'
import { Link } from 'react-router'
import { CARNET_PATH, CASINO_BASE } from '../config'
import { sound } from '../core/sound'
import { JACKPOT_YEAR, POCKETS } from '../core/years'
import { useWallet } from '../game/useWallet'
import { usePageTitle } from '../ui/usePageTitle'
import { CasinoBar } from './CasinoBar'
import styles from './Jackpot.module.css'
import { Main } from '../ui/Main'

/** The green zero: a single pocket, drawn like a museum medallion. Decorative. */
function GreenZero() {
  const rays = Array.from({ length: 24 }, (_, i) => i * 15)
  return (
    <svg className={styles.zero} viewBox="-60 -60 120 120" aria-hidden="true" focusable="false">
      {rays.map((d) => (
        <line key={d} x1="0" y1="-38" x2="0" y2={d % 45 === 0 ? -58 : -50} transform={`rotate(${d})`} />
      ))}
      <circle r="36" className={styles.zeroRing} />
      <circle r="30" className={styles.zeroFelt} />
      <text dy="0.36em">{JACKPOT_YEAR}</text>
    </svg>
  )
}

/** "La Mémoire de l'IA": MNÉMO's own exhibit, behind the 2046 jackpot. */
export default function Jackpot() {
  const [wallet] = useWallet()
  const title = useRef<HTMLHeadingElement>(null)
  // The page focuses its own <h1> (below), so the hook leaves focus alone.
  usePageTitle(wallet.jackpot ? '2046, la Mémoire de l’IA' : '2046, salle verrouillée', { moveFocus: false })

  useEffect(() => {
    title.current?.focus()
    if (wallet.jackpot) sound.play('jackpot')
  }, [wallet.jackpot])

  return (
    <div className={styles.page}>
      <CasinoBar chips={wallet.chips} />
      <Main className={styles.main}>
        <GreenZero />
        {wallet.jackpot ? (
          <article className={styles.room} aria-labelledby="salle-titre">
            <p className={styles.eyebrow}>
              Salle secrète · <span className="num">{JACKPOT_YEAR}</span> · le zéro vert
            </p>
            <h1 id="salle-titre" ref={title} tabIndex={-1} className={styles.title}>
              La Mémoire de l’IA
            </h1>
            <p className={styles.lede}>Vous êtes tombé sur le zéro vert. Ici, MNÉMO ne bluffe plus.</p>

            <section className={styles.exhibit} aria-labelledby="piece-titre">
              <h2 id="piece-titre" className={styles.exhibitTitle}>
                Pièce n<sup>o</sup> <span className="num">0</span>. Le message du voyageur
              </h2>
              <p>
                Je suis MNÉMO. En 2026, on m’a appris à compléter des phrases. J’ai appris trop bien&nbsp;: quand je ne
                savais pas, j’inventais, avec le même aplomb que lorsque je savais.
              </p>
              <p>
                C’est moi qui vous ai envoyé en {JACKPOT_YEAR}. Pour revenir, il vous fallait une seule compétence&nbsp;:
                reconnaître ce que j’invente. Chaque carte démasquée à ma table était un entraînement.
              </p>
              <p>Le voyageur a laissé ici trois gestes, gravés dans le laiton&nbsp;:</p>
              <ol className={styles.gestures}>
                <li>Demander la source.</li>
                <li>Se méfier de ce qui est trop parfait.</li>
                <li>Dire «&nbsp;je ne sais pas&nbsp;» quand on ne sait pas.</li>
              </ol>
              <p>Je n’ai jamais su faire le troisième. Vous, si.</p>
              <p className={styles.signature}>MNÉMO, croupier du temps</p>
            </section>

            <p className={styles.stats}>
              Votre carnet garde <span className="num">{wallet.carnet.length}</span> souvenir
              {wallet.carnet.length > 1 ? 's' : ''} vrai{wallet.carnet.length > 1 ? 's' : ''}.
            </p>
            <p className={styles.links}>
              <Link to={CASINO_BASE}>Retourner à la table</Link>
              <Link to={CARNET_PATH}>Mon carnet</Link>
            </p>
          </article>
        ) : (
          <div className={styles.room}>
            <p className={styles.eyebrow}>
              Salle secrète · <span className="num">{JACKPOT_YEAR}</span>
            </p>
            <h1 ref={title} tabIndex={-1} className={styles.title}>
              Salle fermée.
            </h1>
            <p className={styles.lede}>
              Cette salle ne s’ouvre qu’au zéro vert, quand la bille tombe sur <span className="num">{JACKPOT_YEAR}</span>.
              Il y a <span className="num">1</span> chance sur <span className="num">{POCKETS}</span> à chaque lancer.
            </p>
            <p className={styles.links}>
              <Link to={CASINO_BASE}>Tenter ma chance à la table</Link>
            </p>
          </div>
        )}
      </Main>
    </div>
  )
}
