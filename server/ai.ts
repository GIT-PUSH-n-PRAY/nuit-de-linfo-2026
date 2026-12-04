import OpenAI from 'openai'
import { FakeCard, THEMES, type Card, type Exhibit } from '../src/features/mnemo/core/schema'
import { PRESENT_YEAR } from '../src/features/mnemo/core/years'

/** The AI surface MNÉMO needs. Injected, so tests can mock it. */
export interface MnemoAI {
  invent(year: number, reals: Exhibit[], canon: Exhibit[]): Promise<FakeCard>
  hint(cards: Card[], fakeIndex: number, tell: string): Promise<string>
  falc(card: Card): Promise<string>
}

const PERSONA = `Tu es MNÉMO, l'IA un peu espiègle qui tient la roulette du « Musée des réussites de l'Humanité » (2006–2046).
Le musée est un jeu d'éducation à l'IA : le public apprend à repérer les hallucinations d'une IA.
Tu écris toujours en français clair, sans emoji, sans markdown.`

/** JSON schema (strict mode: every field required, no extras). */
const FAKE_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['theme', 'title', 'summary', 'inventor', 'place', 'tell'],
  properties: {
    theme: { type: 'string', enum: [...THEMES] },
    title: { type: 'string', description: 'Titre de fiche de musée, 3 à 9 mots' },
    summary: { type: 'string', description: "1 ou 2 phrases, même longueur et même ton que les vraies fiches, sans commencer par l'année" },
    inventor: { type: 'string', description: 'Personne, équipe ou organisation créditée' },
    place: { type: 'string', description: 'Ville, pays ou lieu' },
    tell: {
      type: 'string',
      description: "1 à 2 phrases adressées au joueur : l'indice précis qui trahissait l'invention",
    },
  },
} as const

const TEXT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['text'],
  properties: { text: { type: 'string' } },
} as const

type Opts = { apiKey: string; model: string; fallbackModel?: string; baseURL?: string }

export function createGroqAI({ apiKey, model, fallbackModel, baseURL }: Opts): MnemoAI {
  const client = new OpenAI({
    apiKey,
    baseURL: baseURL ?? 'https://api.groq.com/openai/v1',
    timeout: 8000,
    maxRetries: 0,
  })

  async function ask<T>(
    name: string,
    schema: object,
    user: string,
    temperature: number,
    maxTokens: number,
  ): Promise<T> {
    const models = fallbackModel ? [model, fallbackModel] : [model]
    let lastErr: unknown
    for (const m of models) {
      try {
        const res = await client.chat.completions.create({
          model: m,
          temperature,
          max_completion_tokens: maxTokens,
          reasoning_effort: 'low',
          messages: [
            { role: 'system', content: PERSONA },
            { role: 'user', content: user },
          ],
          response_format: { type: 'json_schema', json_schema: { name, strict: true, schema: schema as Record<string, unknown> } },
        })
        const text = res.choices[0]?.message?.content
        if (!text) throw new Error('empty completion')
        return JSON.parse(text) as T
      } catch (err) {
        lastErr = err
      }
    }
    throw lastErr
  }

  return {
    async invent(year, reals, canon) {
      const era =
        year <= PRESENT_YEAR
          ? `${year} est une année passée : les vraies fiches sont des faits historiques vérifiables.`
          : `${year} est dans le futur du visiteur : les fiches réelles sont les « souvenirs du futur » officiels du musée. Voici la chronologie officielle du musée, que ta fausse fiche peut contredire subtilement :\n${canon.map((e) => `- ${e.year} : ${e.title}`).join('\n')}`
      const lengths = reals.map((e) => e.summary.length)
      const lo = Math.max(80, Math.min(...lengths) - 20)
      const hi = Math.min(MAX_SUMMARY, Math.max(...lengths) + 20)
      const user = `Année tirée par la roulette : ${year}.
${era}

Voici les deux vraies fiches de cette année :
${reals.map((e) => `- « ${e.title} » (${e.inventor}, ${e.place}) : ${e.summary}`).join('\n')}

Invente UNE fausse fiche pour ${year}, dans exactement le même style, crédible au premier coup d'œil.
Le sujet doit rester plausible, du même niveau que les vraies fiches : pas de science-fiction évidente (téléportation, voyage dans le temps, immortalité, machine qui lit les pensées).
Elle doit contenir UN SEUL indice discret, repérable par une personne attentive qui lit bien, par exemple : un léger anachronisme (une technologie citée quelques années trop tôt), un chiffre un peu trop parfait (100 %, « jamais », « définitivement »), une institution inventée par toi (un nom crédible que tu crées, jamais une organisation réelle), un lieu qui ne colle pas, ou une contradiction subtile avec la chronologie.
Le texte ("summary") : 1 ou 2 phrases, entre ${lo} et ${hi} caractères comme les vraies fiches (une fiche plus longue se repère tout de suite), et il ne commence JAMAIS par l'année ni par « En ${year} » (les vraies fiches non plus). Le titre ne contient pas l'année.
Ne recopie pas les vraies fiches, choisis un autre sujet. Pas de contenu violent, politique partisan ou visant une personne réelle.
Dans "tell", explique l'indice au joueur, en 1 ou 2 phrases. N'affirme jamais qu'une organisation, une personne ou un lieu réels n'existent pas : l'indice doit porter sur ce que TU as inventé.`
      const out = await ask<Omit<FakeCard, 'year'>>('fausse_fiche', FAKE_SCHEMA, user, 0.9, 700)
      return FakeCard.parse({ ...out, year, title: tidyTitle(out.title, year), summary: tidySummary(out.summary, year, hi + 30) })
    },

    async hint(cards, fakeIndex, tell) {
      const user = `Trois fiches sont sur la table :
${cards.map((c, i) => `${'ABC'[i]}. « ${c.title} » : ${c.summary}`).join('\n')}

La fausse est la ${'ABC'[fakeIndex]}. Son défaut : ${tell}
Donne au joueur UN indice honnête et utile, en une phrase, qui l'aide à raisonner (quoi vérifier, quel type d'erreur chercher) SANS nommer la lettre ni le titre de la fausse fiche.`
      const out = await ask<{ text: string }>('indice', TEXT_SCHEMA, user, 0.4, 300)
      return out.text
    },

    async falc(card) {
      const user = `Réécris cette fiche en FALC (Facile à lire et à comprendre) :
- une seule idée par phrase, 12 mots au maximum par phrase,
- une phrase par ligne,
- sujet, verbe, complément ; au présent ; pas de parenthèses ni de point-virgule,
- mots du quotidien, explique tout mot difficile,
- pas de chiffres compliqués, pas de sigles sans explication,
- 4 à 6 phrases au maximum.
Garde le sens exact, n'ajoute aucune information.

Titre : ${card.title}
Qui : ${card.inventor}
Où : ${card.place}
Texte : ${card.summary}`
      const out = await ask<{ text: string }>('falc', TEXT_SCHEMA, user, 0.2, 500)
      return tidyFalc(out.text)
    },
  }
}

const MAX_SUMMARY = 300
const MAX_FALC_LINES = 6

const cap = (s: string) => s.charAt(0).toLocaleUpperCase('fr-FR') + s.slice(1)

/**
 * Live fakes kept opening with "En 2012, …", which no real card does: a free tell.
 * Drop a leading date phrase and keep the summary near the real cards' length
 * (`max`, at most 300), cutting at a sentence boundary.
 */
export function tidySummary(summary: string, year: number, max = MAX_SUMMARY): string {
  const lead = new RegExp(
    String.raw`^(?:(?:en|dès|depuis|vers|courant|au|à|fin|début|mi)[\p{L}\s'’-]{0,25}?)?${year}\b[\s,:–—-]*`,
    'iu',
  )
  let s = summary.trim().replace(lead, '')
  s = cap(s || summary.trim())
  if (s.length <= max) return s
  const sentences = s.match(/[^.!?…]+[.!?…]+/g) ?? []
  let out = ''
  for (const sent of sentences) {
    const next = (out + sent).trim()
    if (next.length > max) break
    out = next + ' '
  }
  out = out.trim()
  if (out.length >= 20) return out
  // No whole sentence fits the soft limit: keep the first one rather than a "…" (a tell).
  const first = sentences[0]?.trim()
  if (first && first.length >= 20 && first.length <= MAX_SUMMARY) return first
  const cut = s.slice(0, MAX_SUMMARY - 1)
  const word = cut.lastIndexOf(' ')
  return `${word > 200 ? cut.slice(0, word) : cut}…`
}

/** No "2012 : …" or "… (2012)" in titles: the year plaque already says it. */
export function tidyTitle(title: string, year: number): string {
  const t = title
    .trim()
    .replace(new RegExp(String.raw`^${year}\s*[:–—-]\s*`), '')
    .replace(new RegExp(String.raw`\s*\(${year}\)$`), '')
  return cap(t || title.trim())
}

/** FALC: one idea per line, at most 6 lines, no list markers. */
export function tidyFalc(text: string): string {
  const flat = text
    .split('\n')
    .map((l) => l.replace(/^\s*(?:[-•*]|\d+[.)])\s+/, '').trim())
    .filter(Boolean)
    .join(' ')
  return flat
    .split(/(?<=[.!?…])\s+(?=[\p{Lu}«"])/u)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, MAX_FALC_LINES)
    .join('\n')
}
