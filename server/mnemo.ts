import { z } from 'zod'
import exhibitsJson from '../data/exhibits.json'
import fakesJson from '../data/fallback-fakes.json'
import { at } from '../src/features/mnemo/core/at'
import { buildRound, pickReal, type Answer } from '../src/features/mnemo/core/deal'
import type { Card, Exhibit, FakeCard } from '../src/features/mnemo/core/schema'
import { FIRST_YEAR, JACKPOT_YEAR, PRESENT_YEAR } from '../src/features/mnemo/core/years'
import type { MnemoAI } from './ai'
import { seal, unseal } from './seal'

const ARCHIVE = exhibitsJson as Exhibit[]
const FALLBACK = fakesJson as FakeCard[]
const CANON = ARCHIVE.filter((e) => e.year > PRESENT_YEAR)
const TOKEN_TTL_MS = 30 * 60 * 1000
const CACHE_PER_YEAR = 3

export const Body = z.discriminatedUnion('action', [
  z.object({ action: z.literal('deal'), year: z.number().int().min(FIRST_YEAR).max(JACKPOT_YEAR) }),
  z.object({ action: z.literal('reveal'), token: z.string().max(8000), pick: z.number().int().min(0).max(2) }),
  z.object({ action: z.literal('hint'), token: z.string().max(8000) }),
  z.object({ action: z.literal('falc'), token: z.string().max(8000), key: z.enum(['c0', 'c1', 'c2']) }),
])

type Sealed = { year: number; cards: Card[]; answer: Answer; exp: number }
export type Result = { status: number; body: Record<string, unknown> }
export type Deps = {
  ai: MnemoAI | null
  secret: string
  now?: () => number
  rand?: (maxExclusive: number) => number
  /** Per-instance memory of AI-generated fakes, keyed by year. */
  cache?: Map<number, FakeCard[]>
}

/** "ia" = generated live by the AI; "memoire" = MNÉMO plays from its offline deck. */
type Origin = 'ia' | 'memoire'

const FALLBACK_HINT =
  'Méfiez-vous des promesses parfaites (100 %, « jamais », « définitivement ») et vérifiez que les dates, les lieux et les institutions tiennent debout.'

async function inventFake(year: number, reals: Exhibit[], deps: Deps): Promise<[FakeCard, Origin]> {
  const rand = deps.rand ?? ((n: number) => Math.floor(Math.random() * n))
  const cached = deps.cache?.get(year) ?? []
  if (cached.length >= CACHE_PER_YEAR) return [cached[rand(cached.length)], 'ia']
  if (deps.ai) {
    try {
      const fake = await deps.ai.invent(year, reals, CANON)
      deps.cache?.set(year, [...cached, fake])
      return [fake, 'ia']
    } catch {
      /* rate-limited, timed out or invalid output: fall through to the deck */
    }
  }
  if (cached.length) return [cached[rand(cached.length)], 'ia']
  return [FALLBACK.find((f) => f.year === year) ?? FALLBACK[0], 'memoire']
}

function open(token: string, deps: Deps): Sealed | null {
  const s = unseal<Sealed>(token, deps.secret)
  if (!s || s.exp < (deps.now ?? Date.now)()) return null
  return s
}

const expired: Result = {
  status: 410,
  body: { error: 'Cette donne a expiré. Relancez la bille pour une nouvelle partie.' },
}

export async function handleMnemo(raw: unknown, deps: Deps): Promise<Result> {
  const parsed = Body.safeParse(raw)
  if (!parsed.success) return { status: 400, body: { error: 'Requête invalide.' } }
  const req = parsed.data
  const now = (deps.now ?? Date.now)()

  switch (req.action) {
    case 'deal': {
      const reals = pickReal(req.year, ARCHIVE, deps.rand)
      const [fake, origin] = await inventFake(req.year, reals, deps)
      const round = buildRound(req.year, reals, { ...fake, year: req.year }, deps.rand)
      const token = seal({ ...round, exp: now + TOKEN_TTL_MS } satisfies Sealed, deps.secret)
      return { status: 200, body: { year: round.year, cards: round.cards, token, origin } }
    }

    case 'reveal': {
      const s = open(req.token, deps)
      if (!s) return expired
      const reals = s.answer.realIds.flatMap((id) => ARCHIVE.filter((e) => e.id === id))
      // The deck changed since the deal (a deploy in between): replay with a fresh round.
      if (reals.length !== s.answer.realIds.length) return expired
      let r = 0
      const details = s.cards.map((c, i) =>
        i === s.answer.fakeIndex
          ? { key: c.key, fake: true as const }
          : (() => {
              const e = at(reals, r++)
              return { key: c.key, fake: false as const, id: e.id, source: e.source, room: e.room, speculative: e.speculative, museumId: e.museumId, museumRoom: e.museumRoom }
            })(),
      )
      return {
        status: 200,
        body: { correct: req.pick === s.answer.fakeIndex, fakeIndex: s.answer.fakeIndex, tell: s.answer.tell, cards: details },
      }
    }

    case 'hint': {
      const s = open(req.token, deps)
      if (!s) return expired
      if (deps.ai) {
        try {
          return { status: 200, body: { hint: await deps.ai.hint(s.cards, s.answer.fakeIndex, s.answer.tell), origin: 'ia' } }
        } catch {
          /* fall through */
        }
      }
      return { status: 200, body: { hint: FALLBACK_HINT, origin: 'memoire' } }
    }

    case 'falc': {
      const s = open(req.token, deps)
      if (!s) return expired
      const card = s.cards.find((c) => c.key === req.key)
      if (!card) return expired
      if (deps.ai) {
        try {
          return { status: 200, body: { text: await deps.ai.falc(card), origin: 'ia' } }
        } catch {
          /* fall through */
        }
      }
      return { status: 200, body: { text: card.summary, origin: 'memoire' } }
    }
  }
}

/** Fixed-window per-IP limiter (per serverless instance: a speed bump, not a wall). */
export function createRateLimiter(limit = 30, windowMs = 60_000) {
  const hits = new Map<string, { n: number; t: number }>()
  return (ip: string, now = Date.now()): boolean => {
    const h = hits.get(ip)
    if (!h || now - h.t > windowMs) {
      hits.set(ip, { n: 1, t: now })
      return true
    }
    h.n++
    return h.n <= limit
  }
}
