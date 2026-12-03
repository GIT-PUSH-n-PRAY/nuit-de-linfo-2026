import type { Card } from '../core/schema'
import type { Stake } from '../core/wallet'

/**
 * The round state machine, pure and framework-free.
 *
 *   idle ─SPIN→ spinning ─LANDED→ dealing ─DEALT→ betting ─REVEAL→ revealing ─REVEALED→ revealed
 *                  │  DEALT arrives early: stays spinning, LANDED goes straight to betting
 *                  └─ DEAL_FAILED → error (after landing)
 *
 * The deal request fires when the spin starts (the year is decided before the
 * animation), so the AI latency hides behind the ball.
 */
export type Phase = 'idle' | 'spinning' | 'dealing' | 'betting' | 'revealing' | 'revealed' | 'error'
export type Pick = 0 | 1 | 2
export type CardKey = Card['key']
export type Origin = 'ia' | 'memoire'

export type Deal = { year: number; cards: Card[]; token: string; origin: Origin }
export type RevealCard = {
  key: CardKey
  fake: boolean
  id?: string
  source?: string | null
  room?: string
  speculative?: boolean
  museumId?: string
  museumRoom?: string
}
export type Reveal = { correct: boolean; fakeIndex: Pick; tell: string; cards: RevealCard[] }

export type RoundState = {
  phase: Phase
  year: number | null
  landed: boolean
  deal: Deal | null
  pick: Pick | null
  stake: Stake
  hint: string | null
  falc: Partial<Record<CardKey, string>>
  reveal: Reveal | null
  error: string | null
}

export type RoundEvent =
  | { type: 'SPIN'; year: number }
  | { type: 'LANDED' }
  | { type: 'DEALT'; deal: Deal }
  | { type: 'DEAL_FAILED'; year: number; error: string }
  | { type: 'PICK'; pick: Pick }
  | { type: 'STAKE'; stake: Stake }
  | { type: 'HINT'; hint: string }
  | { type: 'FALC'; key: CardKey; text: string }
  | { type: 'REVEAL' }
  | { type: 'REVEALED'; reveal: Reveal }
  | { type: 'REVEAL_FAILED'; error: string }

export const initialRound: RoundState = {
  phase: 'idle',
  year: null,
  landed: false,
  deal: null,
  pick: null,
  stake: 1,
  hint: null,
  falc: {},
  reveal: null,
  error: null,
}

/** Phases in which the player may launch a new spin (betting = abandon the round, free). */
export const canSpin = (s: RoundState) => s.phase !== 'spinning' && s.phase !== 'dealing' && s.phase !== 'revealing'

export function roundReducer(s: RoundState, e: RoundEvent): RoundState {
  switch (e.type) {
    case 'SPIN':
      if (!canSpin(s)) return s
      return { ...initialRound, stake: s.stake, phase: 'spinning', year: e.year }

    case 'LANDED':
      if (s.phase !== 'spinning') return s
      if (s.error) return { ...s, landed: true, phase: 'error' }
      return { ...s, landed: true, phase: s.deal ? 'betting' : 'dealing' }

    case 'DEALT':
      // A late answer for an abandoned spin must not leak into the new round.
      if (e.deal.year !== s.year || s.deal) return s
      if (s.phase === 'spinning') return { ...s, deal: e.deal }
      if (s.phase === 'dealing') return { ...s, deal: e.deal, phase: 'betting' }
      return s

    case 'DEAL_FAILED':
      if (e.year !== s.year || s.deal) return s
      if (s.phase === 'spinning') return { ...s, error: e.error }
      if (s.phase === 'dealing') return { ...s, error: e.error, phase: 'error' }
      return s

    case 'PICK':
      return s.phase === 'betting' ? { ...s, pick: e.pick, error: null } : s

    case 'STAKE':
      return s.phase === 'betting' ? { ...s, stake: e.stake } : s

    case 'HINT':
      return s.phase === 'betting' && !s.hint ? { ...s, hint: e.hint } : s

    case 'FALC':
      return s.deal && (s.phase === 'betting' || s.phase === 'revealed')
        ? { ...s, falc: { ...s.falc, [e.key]: e.text } }
        : s

    case 'REVEAL':
      return s.phase === 'betting' && s.pick !== null ? { ...s, phase: 'revealing', error: null } : s

    case 'REVEALED':
      return s.phase === 'revealing' ? { ...s, phase: 'revealed', reveal: e.reveal } : s

    case 'REVEAL_FAILED':
      return s.phase === 'revealing' ? { ...s, phase: 'betting', error: e.error } : s
  }
}
