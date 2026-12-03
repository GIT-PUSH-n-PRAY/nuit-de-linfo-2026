import { z } from 'zod'
import { THEMES } from './themes'
import { FIRST_YEAR, JACKPOT_YEAR } from './years'

export { THEME_LABEL, THEMES } from './themes'
export const Theme = z.enum(THEMES)
export type Theme = z.infer<typeof Theme>

const Year = z.number().int().min(FIRST_YEAR).max(JACKPOT_YEAR)

/** An exhibit of the museum archive (shared contract with the museum site). */
export const Exhibit = z.object({
  id: z.string().regex(/^\d{4}-[a-z0-9-]+$/),
  year: Year,
  theme: Theme,
  title: z.string().min(3).max(90),
  summary: z.string().min(20).max(340),
  inventor: z.string().min(2).max(90),
  place: z.string().min(2).max(60),
  source: z.string().url().nullable(),
  speculative: z.boolean(),
  room: z.string().regex(/^salle-[a-z]+$/),
  /** Room of the host museum (/salle/:museumRoom). */
  museumRoom: z.enum(['climat', 'sante', 'espace', 'societe', 'inventions']).optional(),
  /** Id of the museum's own exhibit page (/expo/:museumId), when the museum shows it. */
  museumId: z.string().regex(/^[a-z0-9-]+$/).optional(),
})
export type Exhibit = z.infer<typeof Exhibit>

/** A hallucinated memory, invented by MNÉMO (live AI or the offline deck). */
export const FakeCard = z.object({
  year: Year,
  theme: Theme,
  title: z.string().min(3).max(90),
  summary: z.string().min(20).max(340),
  inventor: z.string().min(2).max(90),
  place: z.string().min(2).max(60),
  /** Why it's fake: the clue a careful visitor could have spotted. */
  tell: z.string().min(10).max(300),
})
export type FakeCard = z.infer<typeof FakeCard>

/** What the player sees before the reveal: identical shape for real and fake. */
export type Card = {
  key: 'c0' | 'c1' | 'c2'
  year: number
  theme: Theme
  title: string
  summary: string
  inventor: string
  place: string
}
