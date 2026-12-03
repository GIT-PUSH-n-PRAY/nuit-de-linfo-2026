import { expect, test } from '@playwright/test'

/** Runs only against a deployed site: E2E_BASE_URL=https://… pnpm e2e */
test.skip(!process.env.E2E_BASE_URL, 'live API checks need E2E_BASE_URL')
test.describe.configure({ mode: 'serial' })

test('deal → hint → falc → reveal round-trip on the live API', async ({ request, browserName }, info) => {
  test.skip(info.project.name !== 'desktop' || browserName !== 'chromium', 'run once')
  const deal = await request.post('/api/mnemo', { data: { action: 'deal', year: 2019 } })
  expect(deal.status()).toBe(200)
  const d = await deal.json()
  expect(d.year).toBe(2019)
  expect(['ia', 'memoire']).toContain(d.origin)
  expect(d.cards).toHaveLength(3)
  expect(JSON.stringify(d.cards)).not.toMatch(/tell|source|"fake"/)

  const hint = await (await request.post('/api/mnemo', { data: { action: 'hint', token: d.token } })).json()
  expect(hint.hint.length).toBeGreaterThan(10)

  const falc = await (await request.post('/api/mnemo', { data: { action: 'falc', token: d.token, key: 'c0' } })).json()
  expect(falc.text.length).toBeGreaterThan(10)

  const rev = await (await request.post('/api/mnemo', { data: { action: 'reveal', token: d.token, pick: 1 } })).json()
  expect([0, 1, 2]).toContain(rev.fakeIndex)
  expect(rev.correct).toBe(rev.fakeIndex === 1)
  expect(rev.cards.filter((c: { fake: boolean }) => c.fake)).toHaveLength(1)
})

test('the live API rejects bad input and tampered tokens', async ({ request }, info) => {
  test.skip(info.project.name !== 'desktop', 'run once')
  expect((await request.post('/api/mnemo', { data: { action: 'deal', year: 1990 } })).status()).toBe(400)
  expect((await request.get('/api/mnemo')).status()).toBe(405)
  const r = await request.post('/api/mnemo', { data: { action: 'reveal', token: 'AAAA'.repeat(20), pick: 0 } })
  expect(r.status()).toBe(410)
})
