import { JACKPOT_YEAR } from '../core/years'
import { PAYOUT } from '../core/wallet'
import type { useRound } from './useRound'

/** What the screen reader hears after each step of a round (one polite live region). */
const SLOTS = ['A', 'B', 'C']

export function announce(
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
