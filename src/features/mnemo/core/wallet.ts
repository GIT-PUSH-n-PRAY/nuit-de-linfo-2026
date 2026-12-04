/**
 * Memory chips + the Carnet de mémoire. No money, ever: chips are earned,
 * never bought, and can't drop below FLOOR_CHIPS (no "you're broke" pressure).
 */
import { JACKPOT_YEAR } from './years'

export type Wallet ={ chips: number; carnet: string[]; jackpot: boolean }
export type Stake = 1 | 2 | 3

export const START_CHIPS = 10
export const FLOOR_CHIPS = 3
export const HINT_COST = 1
/** Fair odds: the fake is 1 card in 3, so a correct call pays 2:1. */
export const PAYOUT = 2

const KEY = 'mnemo.wallet.v1'

const defaults = (): Wallet => ({ chips: START_CHIPS, carnet: [], jackpot: false })

function safeStorage(): Storage | undefined {
  try {
    return globalThis.localStorage
  } catch {
    return undefined
  }
}

export function loadWallet(storage: Storage | undefined = safeStorage()): Wallet {
  try {
    const raw = storage?.getItem(KEY)
    if (!raw) return defaults()
    const v = JSON.parse(raw) as Partial<Wallet>
    return {
      chips: Number.isFinite(v.chips) ? Math.max(FLOOR_CHIPS, Math.floor(v.chips as number)) : START_CHIPS,
      carnet: Array.isArray(v.carnet) ? v.carnet.filter((x): x is string => typeof x === 'string') : [],
      jackpot: v.jackpot === true,
    }
  } catch {
    return defaults()
  }
}

export function saveWallet(w: Wallet, storage: Storage | undefined = safeStorage()): void {
  try {
    storage?.setItem(KEY, JSON.stringify(w))
  } catch {
    /* private mode or quota: the game still works for this session */
  }
}

export function settle(w: Wallet, stake: Stake, won: boolean): Wallet {
  const chips = won ? w.chips + stake * PAYOUT : w.chips - stake
  return { ...w, chips: Math.max(FLOOR_CHIPS, chips) }
}

export function spendHint(w: Wallet): Wallet {
  return { ...w, chips: Math.max(FLOOR_CHIPS, w.chips - HINT_COST) }
}

/** Landing on the green zero (2046) opens MNÉMO's secret room, for good. */
export function markJackpot(w: Wallet, year: number): Wallet {
  return year === JACKPOT_YEAR && !w.jackpot ? { ...w, jackpot: true } : w
}

export function collect(w: Wallet, ids: string[]): Wallet {
  return { ...w, carnet: [...new Set([...w.carnet, ...ids])] }
}
