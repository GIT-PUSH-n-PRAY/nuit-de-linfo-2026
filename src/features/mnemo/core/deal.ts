import type { Card, Exhibit, FakeCard } from './schema'
import { at } from './at'

type Rand = (maxExclusive: number) => number
const mathRand: Rand = (n) => Math.floor(Math.random() * n)

/**
 * Two distinct archive exhibits for the year. If the year has fewer than two,
 * borrow from the nearest years (the card keeps showing the landed year).
 */
export function pickReal(year: number, archive: Exhibit[], rand: Rand = mathRand): [Exhibit, Exhibit] {
  const byDistance = [...archive].sort((a, b) => Math.abs(a.year - year) - Math.abs(b.year - year))
  const same = byDistance.filter((e) => e.year === year)
  const pool = same.length >= 2 ? same : byDistance.slice(0, Math.max(2, same.length + 1))
  const i = rand(pool.length)
  let j = rand(pool.length - 1)
  if (j >= i) j++
  return [at(pool, i), at(pool, j)]
}

export type Answer = { fakeIndex: number; tell: string; realIds: string[] }
export type Round = { year: number; cards: Card[]; answer: Answer }

const KEYS = ['c0', 'c1', 'c2'] as const

const toCard = (
  e: Pick<Card, 'theme' | 'title' | 'summary' | 'inventor' | 'place'>,
  key: Card['key'],
  year: number,
): Card => ({
  key,
  year,
  theme: e.theme,
  title: e.title,
  summary: e.summary,
  inventor: e.inventor,
  place: e.place,
})

/** Shuffle the fake among the reals; the answer stays server-side (sealed). */
export function buildRound(
  year: number,
  reals: [Exhibit, Exhibit],
  fake: FakeCard,
  rand: Rand = mathRand,
): Round {
  const fakeIndex = rand(3)
  const order: Array<Exhibit | FakeCard> = [...reals]
  order.splice(fakeIndex, 0, fake)
  return {
    year,
    cards: order.map((e, i) => toCard(e, at(KEYS, i), year)),
    answer: { fakeIndex, tell: fake.tell, realIds: reals.map((e) => e.id) },
  }
}
