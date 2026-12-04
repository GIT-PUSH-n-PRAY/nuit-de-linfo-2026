import { describe, expect, it } from 'vitest'
import exhibits from '../../data/exhibits.json'
import fakes from '../../data/fallback-fakes.json'
import { Exhibit, FakeCard } from '../../src/features/mnemo/core/schema'
import { PRESENT_YEAR, YEARS } from '../../src/features/mnemo/core/years'
import { tidySummary } from '../../server/ai'

describe('museum archive', () => {
  it('every exhibit matches the shared schema', () => {
    for (const e of exhibits) expect(() => Exhibit.parse(e), e.id).not.toThrow()
  })
  it('has at least 2 exhibits for every year', () => {
    for (const y of YEARS) expect(exhibits.filter((e) => e.year === y).length, String(y)).toBeGreaterThanOrEqual(2)
  })
  it('ids are unique and start with their year', () => {
    expect(new Set(exhibits.map((e) => e.id)).size).toBe(exhibits.length)
    for (const e of exhibits) expect(e.id.startsWith(String(e.year))).toBe(true)
  })
  it('real exhibits have https sources; future canon is speculative', () => {
    for (const e of exhibits) {
      if (e.year <= PRESENT_YEAR) {
        expect(e.speculative).toBe(false)
        expect(e.source).toMatch(/^https:\/\//)
      } else expect(e.speculative).toBe(true)
    }
  })
})

describe('fallback deck', () => {
  it('has a valid fake for every year', () => {
    for (const f of fakes) expect(() => FakeCard.parse(f)).not.toThrow()
    for (const y of YEARS) expect(fakes.some((f) => f.year === y), String(y)).toBe(true)
  })
  it('fakes do not give themselves away by form (year-first summary, year in title, too long)', () => {
    for (const f of fakes) {
      expect(tidySummary(f.summary, f.year), `${f.year} summary`).toBe(f.summary)
      expect(f.title.includes(String(f.year)), `${f.year} title`).toBe(false)
    }
  })
})
