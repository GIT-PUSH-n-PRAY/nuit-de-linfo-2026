import { Link, NavLink } from 'react-router'
import { CARNET_PATH, CASINO_BASE, MUSEUM_HOME } from '../config'
import { sound } from '../core/sound'
import { usePrefs } from '../game/usePrefs'
import { useHost } from '../host'
import { Chip } from '../ui/Chip'
import { IconSound } from '../ui/icons'
import styles from './Casino.module.css'

/** The casino's top bar: back to the museum, the table, the carnet, the chips, the sound. */
export function CasinoBar({ chips }: { chips: number }) {
  const { embedded } = useHost()
  const [prefs, updatePrefs] = usePrefs()
  const toggleSound = () => {
    const on = !prefs.sound
    sound.setEnabled(on)
    updatePrefs({ sound: on })
    if (on) sound.play('clink') // audible confirmation, on the user's own click
  }
  return (
    <header className={styles.bar}>
      {/* Inside the museum, its HUD already links home: the bar keeps only the casino's own tools. */}
      <Link className={styles.mark} to={CASINO_BASE}>
        MNÉMO
        <span className={styles.markSub}>Casino du Temps</span>
      </Link>
      <nav aria-label="Casino du Temps" className={styles.nav}>
        {!embedded && <a href={MUSEUM_HOME}>Le musée</a>}
        <NavLink to={CASINO_BASE} end>
          La table
        </NavLink>
        <NavLink to={CARNET_PATH} end>
          Mon carnet
        </NavLink>
        <p className={styles.wallet}>
          <Chip avatar={prefs.avatar} size={28} />
          <span>
            <span className="num">{chips}</span> jetons<span className={styles.longLabel}> de mémoire</span>
          </span>
        </p>
        {/* aria-label: on phones the visible word is hidden, the name must stay "Son". */}
        <button type="button" className={styles.sound} aria-label="Son" aria-pressed={prefs.sound} onClick={toggleSound}>
          <IconSound on={prefs.sound} />
          <span className={styles.longLabel} aria-hidden="true">
            Son
          </span>
        </button>
      </nav>
    </header>
  )
}
