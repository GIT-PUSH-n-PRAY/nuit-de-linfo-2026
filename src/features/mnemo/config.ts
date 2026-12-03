/**
 * The only places where MNÉMO touches the host site's URLs.
 * MNÉMO lives inside the Musée du Futur: exhibits open on /expo/:id, rooms on /salle/:room.
 */
export const CASINO_BASE = '/casino'
export const CARNET_PATH = `${CASINO_BASE}/carnet`
export const MUSEUM_HOME = '/'
/** MNÉMO's secret room, opened by the 2046 jackpot. */
export const JACKPOT_PATH = `${CASINO_BASE}/2046`

type Linkable = { id?: string; museumId?: string; museumRoom?: string; room?: string }

/** Where a real card leads in the museum: its own exhibit page, or else its room. */
export function exhibitHref(e: Linkable): string {
  if (e.museumId) return `/expo/${e.museumId}`
  const room = e.museumRoom ?? (e.room ?? '').replace(/^salle-/, '')
  return `/salle/${MUSEUM_ROOMS.has(room) ? room : 'inventions'}`
}

/** Link text for exhibitHref: an exhibit page or a room. */
export const exhibitLinkLabel = (e: Linkable) => (e.museumId ? 'Voir l’œuvre au musée' : 'Visiter la salle')

const MUSEUM_ROOMS = new Set(['climat', 'sante', 'espace', 'societe', 'inventions'])
