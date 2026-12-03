// Vercel entry. Bundled by `pnpm build:api` into api/mnemo.js (one self-contained ESM file:
// Vercel runs api/ as native ESM, which cannot resolve extensionless TS imports).
import type { VercelRequest, VercelResponse } from '@vercel/node'
import { createGroqAI } from './ai'
import { createRateLimiter, handleMnemo } from './mnemo'
import type { FakeCard } from '../src/features/mnemo/core/schema'

// Module scope survives between invocations on a warm instance.
const allow = createRateLimiter(30, 60_000)
const cache = new Map<number, FakeCard[]>()
const ai = process.env.GROQ_API_KEY
  ? createGroqAI({
      apiKey: process.env.GROQ_API_KEY,
      model: process.env.MNEMO_MODEL || 'openai/gpt-oss-20b',
      fallbackModel: process.env.MNEMO_MODEL_FALLBACK || 'openai/gpt-oss-120b',
    })
  : null

export default async function handler(req: VercelRequest, res: VercelResponse) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST uniquement.' })

  const secret = process.env.MNEMO_SECRET
  if (!secret) return res.status(500).json({ error: 'Serveur mal configuré.' })

  const ip = String(req.headers['x-forwarded-for'] ?? '').split(',')[0].trim() || 'local'
  if (!allow(ip)) {
    res.setHeader('Retry-After', '60')
    return res.status(429).json({ error: 'MNÉMO reprend son souffle. Réessayez dans une minute.' })
  }

  const { status, body } = await handleMnemo(req.body, { ai, secret, cache })
  return res.status(status).json(body)
}
