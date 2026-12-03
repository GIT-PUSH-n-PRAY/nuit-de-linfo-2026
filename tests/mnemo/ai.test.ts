import { describe, expect, it } from 'vitest'
import { tidyFalc, tidySummary, tidyTitle } from '../../server/ai'

describe('tidySummary', () => {
  it('drops a leading "En 2012," and recapitalises', () => {
    expect(tidySummary('En 2012, une équipe lyonnaise imprime un rein.', 2012)).toBe('Une équipe lyonnaise imprime un rein.')
    expect(tidySummary('Dès 2031 des drones replantent la forêt.', 2031)).toBe('Des drones replantent la forêt.')
    expect(tidySummary('Au printemps 2019, la sonde se pose.', 2019)).toBe('La sonde se pose.')
  })

  it('keeps a year that is not at the start', () => {
    const s = 'La sonde lancée en 2019 se pose sur la Lune.'
    expect(tidySummary(s, 2019)).toBe(s)
  })

  it('cuts at a sentence boundary under 300 characters', () => {
    const a = 'Première phrase assez longue pour peser dans la balance du musée. '.repeat(3).trim()
    const long = `${a} ${'Deuxième phrase qui déborde largement de la limite fixée. '.repeat(4).trim()}`
    const out = tidySummary(long, 2020)
    expect(out.length).toBeLessThanOrEqual(300)
    expect(out.endsWith('.')).toBe(true)
  })

  it('matches a shorter limit, keeping whole sentences', () => {
    const s = 'Une phrase courte et nette pour la fiche. Une seconde phrase qui allonge trop le texte.'
    expect(tidySummary(s, 2020, 50)).toBe('Une phrase courte et nette pour la fiche.')
    // No sentence fits: keep the first whole sentence, never a "…".
    expect(tidySummary(s, 2020, 30)).toBe('Une phrase courte et nette pour la fiche.')
  })

  it('never returns something too short for the schema', () => {
    const out = tidySummary('x'.repeat(400), 2020)
    expect(out.length).toBeLessThanOrEqual(300)
    expect(out.length).toBeGreaterThanOrEqual(20)
  })
})

describe('tidyTitle', () => {
  it('drops a year prefix or suffix', () => {
    expect(tidyTitle('2012 : le rein imprimé', 2012)).toBe('Le rein imprimé')
    expect(tidyTitle('Le rein imprimé (2012)', 2012)).toBe('Le rein imprimé')
    expect(tidyTitle('Le rein imprimé', 2012)).toBe('Le rein imprimé')
  })
})

describe('tidyFalc', () => {
  it('puts one sentence per line', () => {
    expect(tidyFalc('Une équipe a fait un rein. Le rein est imprimé. Il marche !')).toBe(
      'Une équipe a fait un rein.\nLe rein est imprimé.\nIl marche !',
    )
  })

  it('keeps at most 6 sentences and strips list markers', () => {
    const many = Array.from({ length: 9 }, (_, i) => `- Phrase ${i + 1}.`).join('\n')
    const out = tidyFalc(many).split('\n')
    expect(out).toHaveLength(6)
    expect(out[0]).toBe('Phrase 1.')
  })

  it('does not split on abbreviations or decimals', () => {
    expect(tidyFalc('Le robot pèse 2.5 kilos. Il marche.')).toBe('Le robot pèse 2.5 kilos.\nIl marche.')
  })
})
