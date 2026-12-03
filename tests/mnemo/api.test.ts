import { describe, expect, it, vi } from 'vitest'
import type { MnemoAI } from '../../server/ai'
import { createRateLimiter, handleMnemo } from '../../server/mnemo'
import { seal, unseal } from '../../server/seal'

const secret = 'test-secret-test-secret-test-secret'
const failingAI: MnemoAI = {
  invent: vi.fn().mockRejectedValue(new Error('429')),
  hint: vi.fn().mockRejectedValue(new Error('429')),
  falc: vi.fn().mockRejectedValue(new Error('429')),
}
const okAI: MnemoAI = {
  invent: vi.fn(async (year: number) => ({
    year,
    theme: 'climat' as const,
    title: 'La forêt qui pousse en une nuit',
    summary: 'Une graine modifiée produit un arbre adulte en une seule nuit, partout sur Terre.',
    inventor: 'Institut Sylva',
    place: 'Bordeaux, France',
    tell: 'Un arbre adulte en une nuit : la croissance du bois prend des années.',
  })),
  hint: vi.fn(async () => 'Regardez les durées.'),
  falc: vi.fn(async () => 'Une phrase simple.'),
}

describe('seal', () => {
  it('round-trips and rejects tampering', () => {
    const t = seal({ a: 1 }, secret)
    expect(unseal(t, secret)).toEqual({ a: 1 })
    const bad = t.slice(0, -2) + (t.endsWith('A') ? 'BB' : 'AA')
    expect(unseal(bad, secret)).toBeNull()
    expect(unseal(t, 'other-secret')).toBeNull()
  })
})

describe('handleMnemo', () => {
  it('rejects invalid bodies', async () => {
    expect((await handleMnemo({ action: 'deal', year: 1999 }, { ai: null, secret })).status).toBe(400)
    expect((await handleMnemo('nope', { ai: null, secret })).status).toBe(400)
  })

  it('deals from the offline deck when the AI fails, and never leaks the answer', async () => {
    const res = await handleMnemo({ action: 'deal', year: 2031 }, { ai: failingAI, secret })
    expect(res.status).toBe(200)
    expect(res.body.origin).toBe('memoire')
    expect(res.body.cards).toHaveLength(3)
    const json = JSON.stringify(res.body.cards)
    expect(json).not.toMatch(/tell|fake|source|speculative|"id"/)
  })

  it('uses the live AI fake and reveals it correctly', async () => {
    const deal = await handleMnemo({ action: 'deal', year: 2012 }, { ai: okAI, secret, cache: new Map() })
    expect(deal.body.origin).toBe('ia')
    const cards = deal.body.cards as { title: string }[]
    const fakeIdx = cards.findIndex((c) => c.title === 'La forêt qui pousse en une nuit')
    const rev = await handleMnemo({ action: 'reveal', token: deal.body.token, pick: fakeIdx }, { ai: okAI, secret })
    expect(rev.body.correct).toBe(true)
    expect(rev.body.fakeIndex).toBe(fakeIdx)
    const details = rev.body.cards as { fake: boolean; source?: string }[]
    expect(details.filter((d) => d.fake)).toHaveLength(1)
    for (const d of details.filter((d) => !d.fake)) expect(d.source).toMatch(/^https:/)
  })

  it('hint and FALC fall back gracefully', async () => {
    const deal = await handleMnemo({ action: 'deal', year: 2040 }, { ai: failingAI, secret })
    const hint = await handleMnemo({ action: 'hint', token: deal.body.token }, { ai: failingAI, secret })
    expect(hint.body.origin).toBe('memoire')
    const falc = await handleMnemo({ action: 'falc', token: deal.body.token, key: 'c1' }, { ai: failingAI, secret })
    expect(typeof falc.body.text).toBe('string')
  })

  it('expired tokens give 410', async () => {
    const deal = await handleMnemo({ action: 'deal', year: 2020 }, { ai: null, secret, now: () => 0 })
    const rev = await handleMnemo({ action: 'reveal', token: deal.body.token, pick: 0 }, { ai: null, secret, now: () => 31 * 60_000 })
    expect(rev.status).toBe(410)
  })
})

describe('rate limiter', () => {
  it('allows the limit then blocks within the window', () => {
    const allow = createRateLimiter(2, 1000)
    expect(allow('ip', 0)).toBe(true)
    expect(allow('ip', 10)).toBe(true)
    expect(allow('ip', 20)).toBe(false)
    expect(allow('ip', 2000)).toBe(true)
  })
})
