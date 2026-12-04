import { describe, expect, it } from 'vitest'
import exhibits from '../../data/exhibits.json'
import fakes from '../../data/fallback-fakes.json'
import { buildRound, pickReal } from '../../src/features/mnemo/core/deal'
import type { Exhibit, FakeCard } from '../../src/features/mnemo/core/schema'

const archive = exhibits as Exhibit[]
const seq = (...xs: number[]) => {
  let i = 0
  return (n: number) => xs[i++ % xs.length] % n
}

describe('pickReal', () => {
  it('returns two distinct exhibits of the year', () => {
    const [a, b] = pickReal(2012, archive, seq(0, 0))
    expect(a.year).toBe(2012)
    expect(b.year).toBe(2012)
    expect(a.id).not.toBe(b.id)
  })
  it('borrows from the nearest year when the year is thin', () => {
    const thin = archive.filter((e) => e.id !== '2012-crispr')
    const picked = pickReal(2012, thin, seq(0, 0))
    expect(picked.map((e) => e.id)).toContain('2012-boson-higgs')
    expect(new Set(picked.map((e) => e.id)).size).toBe(2)
  })
})

describe('buildRound', () => {
  const reals = pickReal(2031, archive, seq(0, 1))
  const fake = (fakes as FakeCard[]).find((f) => f.year === 2031)!

  it('deals 3 same-shaped cards, exactly one of them fake', () => {
    for (const r of [0, 1, 2]) {
      const round = buildRound(2031, reals, fake, () => r)
      expect(round.cards).toHaveLength(3)
      expect(round.cards.map((c) => c.key)).toEqual(['c0', 'c1', 'c2'])
      expect(round.answer.fakeIndex).toBe(r)
      expect(round.cards[r].title).toBe(fake.title)
      for (const c of round.cards) {
        expect(Object.keys(c).sort()).toEqual(['inventor', 'key', 'place', 'summary', 'theme', 'title', 'year'])
        expect(c.year).toBe(2031)
      }
      expect(round.answer.realIds).toEqual(reals.map((e) => e.id))
    }
  })
})
