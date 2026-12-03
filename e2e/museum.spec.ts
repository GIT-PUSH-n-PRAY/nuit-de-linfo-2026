import { expect, test, type Page } from '@playwright/test'

/** MNÉMO inside the Musée du Futur: entry points, shared memory, shared display settings. */

const card = (key: string, year: number, title: string) => ({
  key,
  year,
  theme: 'sante',
  title,
  summary: `Résumé de la carte ${title}, assez long pour un vrai catalogue.`,
  inventor: 'Une équipe',
  place: 'Berkeley, États-Unis',
})

/** A round whose first real card is the museum's CRISPR exhibit. */
async function mockApi(page: Page) {
  await page.route('**/api/mnemo', async (route) => {
    const body = route.request().postDataJSON() as { action: string; year?: number }
    if (body.action === 'deal') {
      const y = body.year ?? 2012
      return route.fulfill({
        json: { year: y, token: 'tok', origin: 'ia', cards: [card('c0', y, 'CRISPR'), card('c1', y, 'Le faux'), card('c2', y, 'Le boson')] },
      })
    }
    if (body.action === 'reveal') {
      return route.fulfill({
        json: {
          correct: true,
          fakeIndex: 1,
          tell: 'Un indice.',
          cards: [
            { key: 'c0', fake: false, id: '2012-crispr', source: null, room: 'salle-sante', speculative: false, museumId: 'crispr-2012', museumRoom: 'sante' },
            { key: 'c1', fake: true },
            { key: 'c2', fake: false, id: '2012-boson-higgs', source: null, room: 'salle-espace', speculative: false, museumRoom: 'espace' },
          ],
        },
      })
    }
    return route.fulfill({ status: 400, json: { error: 'Requête invalide.' } })
  })
}

const visited = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('musee-futur:visited') ?? '[]') as string[])

test('the museum navigation leads to the Casino du Temps', async ({ page, isMobile }) => {
  await page.goto('/salles')
  if (isMobile) await page.getByRole('button', { name: 'Menu' }).click()
  await page.getByRole('link', { name: 'Casino du Temps' }).first().click()
  await expect(page).toHaveURL(/\/casino$/)
  await expect(page.getByRole('heading', { level: 1 })).toContainText('Vos souvenirs de 2046')
  // One page, one main: the museum's.
  await expect(page.locator('main')).toHaveCount(1)
  await expect(page.locator('#contenu')).toHaveCount(1)
})

test('every exhibit invites to play its year at the table', async ({ page }) => {
  await page.goto('/expo/crispr-2012')
  const link = page.getByRole('link', { name: /Défier MNÉMO/ })
  await expect(link).toHaveAttribute('href', '/casino?annee=2012')
  await link.click()
  await expect(page.getByText('Vous arrivez de')).toContainText('2012')
})

test('a real card revealed at the table restores that museum memory', async ({ page }) => {
  await mockApi(page)
  await page.goto('/casino')
  expect(await visited(page)).not.toContain('crispr-2012')

  await page.locator('#spin').click()
  await page.getByRole('button', { name: 'Passer l’animation' }).click()
  await page.getByText('Le faux', { exact: true }).click()
  await page.getByRole('button', { name: 'Démasquer cette carte' }).click()
  await expect(page.getByRole('heading', { name: /Bien vu/ })).toBeVisible()

  await expect.poll(() => visited(page)).toContain('crispr-2012')
  const link = page.getByRole('link', { name: 'Voir l’œuvre au musée →' })
  await expect(link).toHaveAttribute('href', '/expo/crispr-2012')
  await expect(page.getByRole('link', { name: 'Visiter la salle →' })).toHaveAttribute('href', '/salle/espace')
})

test('the museum’s 2D view keeps the casino in 2D, even when 3D is asked for', async ({ page }) => {
  const chunks: string[] = []
  page.on('request', (r) => r.url().includes('Wheel3D') && chunks.push(r.url()))
  await page.addInitScript(() => localStorage.setItem('musee-futur:a11y', JSON.stringify({ view2d: true })))
  await page.goto('/casino?roue=3d')
  await page.mouse.move(200, 200)
  await page.keyboard.press('Shift')
  await page.waitForTimeout(1500)
  await expect(page.locator('[data-wheel]')).toHaveAttribute('data-wheel', '2d')
  expect(chunks).toEqual([])
})

test('the museum’s “reduce motion” setting makes the spin instant', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('musee-futur:a11y', JSON.stringify({ reduceMotion: true })))
  await page.goto('/casino')
  await page.locator('#spin').click()
  await expect(page.locator('#spin')).toHaveText('Relancer la bille', { timeout: 600 })
})
