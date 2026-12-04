import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import deck from '../../data/exhibits.json'
import fakes from '../../data/fallback-fakes.json'
import { exhibitHref, exhibitLinkLabel } from '../../src/features/mnemo/config'

const dir = join(__dirname, '../../src/data/exhibits')
const museum = readdirSync(dir).map((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')) as { id: string; year: number; title: string; real: boolean; room: string })

describe('MNÉMO deck ↔ museum exhibits (scripts/sync-museum.py)', () => {
  it('every museum exhibit is a real card of its year, with its museum title', () => {
    for (const m of museum) {
      const card = deck.find((e) => e.museumId === m.id)
      expect(card, m.id).toBeDefined()
      expect(card?.year).toBe(m.year)
      expect(card?.title).toBe(m.title)
      expect(card?.speculative).toBe(!m.real)
      expect(card?.museumRoom).toBe(m.room)
    }
  })

  it('no offline fake reuses a museum title', () => {
    const titles = new Set(museum.map((m) => m.title.toLowerCase()))
    for (const f of fakes) expect(titles.has(f.title.toLowerCase()), f.title).toBe(false)
  })

  it('every card points to a museum room that exists', () => {
    const rooms = new Set(['climat', 'sante', 'espace', 'societe', 'inventions'])
    for (const e of deck) expect(rooms.has(e.museumRoom ?? ''), e.id).toBe(true)
  })
})

describe('links out of the casino', () => {
  it('opens the exhibit page when the museum shows it, else the room', () => {
    expect(exhibitHref({ museumId: 'crispr-2012', museumRoom: 'sante' })).toBe('/expo/crispr-2012')
    expect(exhibitHref({ museumRoom: 'espace', room: 'salle-espace' })).toBe('/salle/espace')
    expect(exhibitHref({ room: 'salle-numerique' })).toBe('/salle/inventions')
    expect(exhibitLinkLabel({ museumId: 'x' })).toBe('Voir l’œuvre au musée')
    expect(exhibitLinkLabel({})).toBe('Visiter la salle')
  })
})
