import type { CardKey, Deal, Origin, Pick, Reveal } from './round'

const ENDPOINT = '/api/mnemo'

export class MnemoError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}

async function call<T>(body: Record<string, unknown>, timeoutMs: number): Promise<T> {
  let res: Response
  try {
    res = await fetch(ENDPOINT, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(timeoutMs),
    })
  } catch {
    throw new MnemoError('MNÉMO ne répond pas. Vérifiez votre connexion, puis relancez la bille.', 0)
  }
  const data = (await res.json().catch(() => ({}))) as T & { error?: string }
  if (!res.ok) {
    const fallback =
      res.status === 429
        ? 'Doucement : MNÉMO reprend son souffle. Réessayez dans une minute.'
        : 'MNÉMO a perdu le fil. Relancez la bille.'
    throw new MnemoError(data.error ?? fallback, res.status)
  }
  return data
}

/** Cold starts of the AI take ~4 s; past 12 s the server's own fallback has long kicked in. */
export const api = {
  deal: (year: number) => call<Deal>({ action: 'deal', year }, 12_000),
  reveal: (token: string, pick: Pick) => call<Reveal>({ action: 'reveal', token, pick }, 8_000),
  hint: (token: string) => call<{ hint: string; origin: Origin }>({ action: 'hint', token }, 10_000),
  falc: (token: string, key: CardKey) => call<{ text: string; origin: Origin }>({ action: 'falc', token, key }, 10_000),
}
