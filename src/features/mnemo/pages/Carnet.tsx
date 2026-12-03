import { Link } from 'react-router'
import exhibitsJson from '../../../../data/exhibits.json'
import { CASINO_BASE, exhibitHref, exhibitLinkLabel, JACKPOT_PATH } from '../config'
import { AVATAR_NAMES, AVATARS } from '../core/prefs'
import type { Exhibit } from '../core/schema'
import { JACKPOT_YEAR, POCKETS } from '../core/years'
import { CatalogueCard } from '../game/CatalogueCard'
import { usePrefs } from '../game/usePrefs'
import { useWallet } from '../game/useWallet'
import { Chip } from '../ui/Chip'
import { usePageTitle } from '../ui/usePageTitle'
import { CasinoBar } from './CasinoBar'
import styles from './Carnet.module.css'
import { Main } from '../ui/Main'

const ARCHIVE = exhibitsJson as Exhibit[]

/** The Carnet de mémoire: every real memory recovered at the table, by year. */
export default function Carnet() {
  usePageTitle('Mon carnet de mémoire')
  const [wallet] = useWallet()
  const [prefs, updatePrefs] = usePrefs()
  const found = ARCHIVE.filter((e) => wallet.carnet.includes(e.id)).sort((a, b) => a.year - b.year)
  const years = new Set(found.map((e) => e.year)).size

  return (
    <div className={styles.page}>
      <CasinoBar chips={wallet.chips} />
      <Main className={styles.main}>
        <h1 className={styles.title}>Mon carnet de mémoire</h1>
        <p className={styles.lede}>
          {found.length === 0 ? (
            <>
              Votre carnet est vide. Chaque donne jouée y range les souvenirs vrais, ceux qui viennent des archives du
              musée. <Link to={CASINO_BASE}>Retourner à la table</Link>
            </>
          ) : (
            <>
              <span className="num">{found.length}</span> souvenir{found.length > 1 ? 's' : ''} retrouvé
              {found.length > 1 ? 's' : ''}, sur <span className="num">{years}</span> année{years > 1 ? 's' : ''} des{' '}
              <span className="num">{POCKETS}</span> de la roue.
            </>
          )}
        </p>

        <fieldset className={styles.avatars}>
          <legend className={styles.legend}>Mon jeton</legend>
          <p className={styles.avatarHelp}>Il vous représente à la table, à côté de vos jetons.</p>
          <div className={styles.avatarRow}>
            {AVATARS.map((a) => (
              <span key={a} className={styles.avatar}>
                <input
                  type="radio"
                  name="avatar"
                  id={`avatar-${a}`}
                  checked={prefs.avatar === a}
                  onChange={() => updatePrefs({ avatar: a })}
                />
                <label htmlFor={`avatar-${a}`}>
                  <Chip avatar={a} size={48} />
                  {AVATAR_NAMES[a]}
                </label>
              </span>
            ))}
          </div>
        </fieldset>

        {wallet.jackpot && (
          <p className={styles.secret}>
            Vous avez touché le zéro vert. <Link to={JACKPOT_PATH}>Revoir la salle secrète de {JACKPOT_YEAR} →</Link>
          </p>
        )}

        {found.length > 0 && (
          <ul className={styles.list}>
            {found.map((e) => (
              <li key={e.id} id={e.id}>
                <CatalogueCard
                  card={e}
                  verdict="real"
                  footer={
                    <p className={styles.links}>
                      <Link to={exhibitHref(e)}>
                        {exhibitLinkLabel(e)}<span className="visually-hidden"> : {e.title}</span> →
                      </Link>
                      {e.source && (
                        <a href={e.source} target="_blank" rel="noreferrer">
                          Source<span className="visually-hidden"> : {e.title} (nouvel onglet)</span>
                        </a>
                      )}
                    </p>
                  }
                />
              </li>
            ))}
          </ul>
        )}
      </Main>
    </div>
  )
}
