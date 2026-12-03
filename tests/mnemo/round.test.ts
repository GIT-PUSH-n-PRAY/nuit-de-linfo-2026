import { describe, expect, it } from 'vitest'
import { canSpin, initialRound, roundReducer, type Deal, type Reveal, type RoundEvent, type RoundState } from '../../src/features/mnemo/game/round'

const card = (key: 'c0' | 'c1' | 'c2') => ({
  key,
  year: 2031,
  theme: 'espace' as const,
  title: 'Titre',
  summary: 'Un résumé suffisamment long.',
  inventor: 'Quelqu’un',
  place: 'Quelque part',
})
const deal = (year = 2031): Deal => ({ year, cards: [card('c0'), card('c1'), card('c2')], token: 't', origin: 'ia' })
const reveal: Reveal = { correct: true, fakeIndex: 1, tell: 'Indice', cards: [] }

const from = (s: RoundState, ...events: RoundEvent[]) => events.reduce(roundReducer, s)
const run = (...events: RoundEvent[]) => from(initialRound, ...events)
const betting = (): RoundState => run({ type: 'SPIN', year: 2031 }, { type: 'LANDED' }, { type: 'DEALT', deal: deal() })

describe('roundReducer', () => {
  it('SPIN starts a round for the decided year', () => {
    const s = run({ type: 'SPIN', year: 2031 })
    expect(s.phase).toBe('spinning')
    expect(s.year).toBe(2031)
  })

  it('LANDED before the deal waits in dealing, then DEALT opens the bets', () => {
    const s1 = run({ type: 'SPIN', year: 2031 }, { type: 'LANDED' })
    expect(s1.phase).toBe('dealing')
    const s2 = roundReducer(s1, { type: 'DEALT', deal: deal() })
    expect(s2.phase).toBe('betting')
    expect(s2.deal?.cards).toHaveLength(3)
  })

  it('a deal that arrives during the spin goes straight to betting on landing', () => {
    const s1 = run({ type: 'SPIN', year: 2031 }, { type: 'DEALT', deal: deal() })
    expect(s1.phase).toBe('spinning')
    expect(roundReducer(s1, { type: 'LANDED' }).phase).toBe('betting')
  })

  it('ignores a late deal from an abandoned spin', () => {
    const s = run({ type: 'SPIN', year: 2031 }, { type: 'LANDED' }, { type: 'DEALT', deal: deal(2012) })
    expect(s.phase).toBe('dealing')
    expect(s.deal).toBeNull()
  })

  it('DEAL_FAILED surfaces as an error once the ball has landed', () => {
    const early = run({ type: 'SPIN', year: 2031 }, { type: 'DEAL_FAILED', year: 2031, error: 'x' })
    expect(early.phase).toBe('spinning')
    expect(roundReducer(early, { type: 'LANDED' }).phase).toBe('error')
    const late = run({ type: 'SPIN', year: 2031 }, { type: 'LANDED' }, { type: 'DEAL_FAILED', year: 2031, error: 'x' })
    expect(late.phase).toBe('error')
    expect(canSpin(late)).toBe(true)
  })

  it('cannot spin while spinning, dealing or revealing', () => {
    const s = run({ type: 'SPIN', year: 2031 })
    expect(roundReducer(s, { type: 'SPIN', year: 2040 })).toBe(s)
    expect(canSpin(run({ type: 'SPIN', year: 2031 }, { type: 'LANDED' }))).toBe(false)
  })

  it('PICK and STAKE only apply while betting; the stake is kept across rounds', () => {
    expect(run({ type: 'PICK', pick: 1 }).pick).toBeNull()
    const s = from(betting(), { type: 'PICK', pick: 2 }, { type: 'STAKE', stake: 3 })
    expect(s.pick).toBe(2)
    expect(s.stake).toBe(3)
    expect(roundReducer(s, { type: 'SPIN', year: 2040 }).stake).toBe(3)
  })

  it('HINT is bought once per round', () => {
    const s = roundReducer(betting(), { type: 'HINT', hint: 'premier' })
    expect(roundReducer(s, { type: 'HINT', hint: 'second' }).hint).toBe('premier')
  })

  it('FALC stores the easy-to-read text per card', () => {
    const s = roundReducer(betting(), { type: 'FALC', key: 'c1', text: 'Phrase courte.' })
    expect(s.falc.c1).toBe('Phrase courte.')
  })

  it('REVEAL needs a pick; REVEALED ends the round; a new spin resets it', () => {
    expect(roundReducer(betting(), { type: 'REVEAL' }).phase).toBe('betting')
    const s1 = from(betting(), { type: 'PICK', pick: 1 }, { type: 'REVEAL' })
    expect(s1.phase).toBe('revealing')
    expect(canSpin(s1)).toBe(false)
    const s2 = roundReducer(s1, { type: 'REVEALED', reveal })
    expect(s2.phase).toBe('revealed')
    expect(s2.reveal?.correct).toBe(true)
    const s3 = roundReducer(s2, { type: 'SPIN', year: 2006 })
    expect(s3).toMatchObject({ phase: 'spinning', year: 2006, deal: null, reveal: null, pick: null, hint: null })
  })

  it('REVEAL_FAILED returns to betting with the error', () => {
    const s = from(betting(), { type: 'PICK', pick: 0 }, { type: 'REVEAL' }, { type: 'REVEAL_FAILED', error: 'réseau' })
    expect(s.phase).toBe('betting')
    expect(s.error).toBe('réseau')
  })
})
