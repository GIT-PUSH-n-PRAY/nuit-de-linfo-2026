import { Link } from 'react-router'
import { CARNET_PATH, CASINO_BASE } from '../config'
import { useWallet } from '../game/useWallet'
import { usePageTitle } from '../ui/usePageTitle'
import { CasinoBar } from './CasinoBar'
import styles from './NotFound.module.css'
import { Main } from '../ui/Main'

/** A slice of the wheel's rim, and the ball that jumped it. Decorative. */
function LostBall() {
  const pockets = Array.from({ length: 9 }, (_, i) => -64 + i * 16)
  return (
    <svg className={styles.art} viewBox="0 0 320 200" aria-hidden="true" focusable="false">
      <g className={styles.rim}>
        <path d="M20 190 A170 170 0 0 1 300 190" />
        <path d="M48 190 A142 142 0 0 1 272 190" />
        {pockets.map((d) => (
          <line key={d} x1="160" y1="48" x2="160" y2="20" transform={`rotate(${d} 160 190)`} />
        ))}
      </g>
      <path className={styles.trail} d="M222 40 C 250 10, 282 8, 300 30 S 300 96, 286 150" />
      <circle className={styles.ball} cx="286" cy="160" r="9" />
      <text className={styles.code} x="160" y="168">
        404
      </text>
    </svg>
  )
}

/** Themed 404 (casino bonus): the ball left the wheel. */
export default function NotFound() {
  usePageTitle('Page introuvable (404)')
  const [wallet] = useWallet()
  return (
    <div className={styles.page}>
      <CasinoBar chips={wallet.chips} />
      <Main className={styles.main}>
        <LostBall />
        <p className={styles.eyebrow}>
          Erreur <span className="num">404</span> · hors du cylindre
        </p>
        <h1 className={styles.title}>La bille a quitté la roue.</h1>
        <p className={styles.lede}>
          Cette page n’existe dans aucune année, ni en <span className="num">2006</span>, ni en{' '}
          <span className="num">2046</span>. Même MNÉMO ne l’a pas inventée. Le croupier la ramasse et vous la rend.
        </p>
        <p className={styles.links}>
          <Link to={CASINO_BASE}>Revenir à la table</Link>
          <Link to={CARNET_PATH}>Mon carnet</Link>
        </p>
      </Main>
    </div>
  )
}
