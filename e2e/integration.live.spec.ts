import { expect, test, type Page } from '@playwright/test'

/**
 * The whole chain against a real server (no API mocks): museum → casino → real /api/mnemo
 * deal and reveal → the museum memory comes back. Needs E2E_BASE_URL (preview or production).
 */
test.skip(!process.env.E2E_BASE_URL, 'needs a running server with /api/mnemo (E2E_BASE_URL)')

/** Lands the ball on pocket `index` (6 = 2012, whose two real cards include the museum's CRISPR). */
async function rigWheel(page: Page, index: number) {
  await page.addInitScript((i) => {
    const orig = crypto.getRandomValues.bind(crypto)
    crypto.getRandomValues = (<T extends ArrayBufferView | null>(arr: T): T => {
      if (arr instanceof Uint32Array && arr.length === 1) {
        arr[0] = i
        return arr
      }
      return orig(arr as never) as T
    }) as typeof crypto.getRandomValues
  }, index)
}

const visited = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('musee-futur:visited') ?? '[]') as string[])

test('from an exhibit to the table and back: a real round restores the museum memory', async ({ page }) => {
  test.setTimeout(60_000)
  await rigWheel(page, 6)
  await page.goto('/expo/webb-2022')
  await page.getByRole('link', { name: /Défier MNÉMO/ }).click()
  await expect(page).toHaveURL(/\/casino\?annee=2022$/)
  expect(await visited(page)).not.toContain('crispr-2012')

  await page.locator('#spin').click()
  const skip = page.getByRole('button', { name: 'Passer l’animation' })
  if (await skip.isVisible()) await skip.click()
  await expect(page.getByRole('status')).toContainText('Trois souvenirs sont sur la table', { timeout: 20_000 })

  const deck = page.getByRole('group', { name: /Quelle carte MNÉMO/ })
  await deck.locator('label').first().click()
  await expect(deck.getByRole('radio').first()).toBeChecked()
  await page.getByRole('button', { name: 'Démasquer cette carte' }).click()
  await expect(page.getByRole('heading', { name: /Bien vu|MNÉMO vous a eu/ })).toBeVisible({ timeout: 20_000 })

  // 2012 deals both real 2012 cards, so the museum's CRISPR is always one of them.
  await expect.poll(() => visited(page)).toContain('crispr-2012')
  const back = page.getByRole('link', { name: 'Voir l’œuvre au musée →' })
  await expect(back).toHaveAttribute('href', '/expo/crispr-2012')
  await back.click()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('CRISPR')
})
