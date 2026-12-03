import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const status = (page: Page) => page.getByRole('status')
const spinButton = (page: Page) => page.getByRole('button', { name: /bille|Rien ne va plus/ })

async function expectLandedYear(page: Page, timeout = 8000) {
  await expect(status(page)).toHaveText(/La bille s’arrête sur (20[0-4]\d)/, { timeout })
  const text = (await status(page).textContent()) ?? ''
  const year = Number(text.match(/(20\d\d)/)?.[1])
  expect(year).toBeGreaterThanOrEqual(2006)
  expect(year).toBeLessThanOrEqual(2046)
  return year
}

test.describe('Casino page', () => {
  test('loads with MNÉMO’s voice, the odds and the table', async ({ page }) => {
    await page.goto('/casino?vue=2d')
    await expect(page).toHaveTitle(/^La roulette du temps – Le Musée du Futur/)
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Vos souvenirs de 2046')
    await expect(page.getByText(/chance sur/)).toContainText('41')
    await expect(page.getByRole('heading', { name: 'La table' })).toBeVisible()
    await expect(spinButton(page)).toBeVisible()
  })

  test('has no detectable accessibility violations (WCAG 2.1 AA)', async ({ page }) => {
    await page.goto('/casino?vue=2d')
    const results = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze()
    expect(results.violations.map((v) => `${v.id}: ${v.nodes.length} node(s)`)).toEqual([])
  })

  test('a full spin works with the keyboard only', async ({ page, isMobile }) => {
    test.skip(isMobile, 'keyboard flow is a desktop concern')
    await page.goto('/casino?vue=2d')
    await page.getByRole('heading', { level: 1 }).waitFor()
    // Tab past the skip link and the museum's HUD, then the casino bar, to the spin button.
    for (let i = 0; i < 40; i++) {
      await page.keyboard.press('Tab')
      const name = await page.evaluate(() => document.activeElement?.textContent ?? '')
      if (/Lancer la bille/.test(name)) break
    }
    await expect(spinButton(page)).toBeFocused()
    await page.keyboard.press('Enter')
    await expect(status(page)).toHaveText(/Rien ne va plus/)
    await expectLandedYear(page)
    await expect(spinButton(page)).toHaveText('Relancer la bille')
  })

  test('mashing the button starts only one spin', async ({ page }) => {
    await page.goto('/casino?vue=2d')
    const btn = spinButton(page)
    await btn.click()
    await btn.click({ force: true })
    await btn.click({ force: true })
    await expect(btn).toHaveAttribute('aria-disabled', 'true')
    const year = await expectLandedYear(page)
    await expect(page.getByText(String(year)).first()).toBeVisible()
  })

  test('skip lands immediately', async ({ page }) => {
    await page.goto('/casino?vue=2d')
    await spinButton(page).click()
    await page.getByRole('button', { name: 'Passer l’animation' }).click()
    await expectLandedYear(page, 1000)
  })

  test('Escape skips the animation', async ({ page, isMobile }) => {
    test.skip(isMobile)
    await page.goto('/casino?vue=2d')
    await spinButton(page).click()
    await page.keyboard.press('Escape')
    await expectLandedYear(page, 1000)
  })

  test('the themed 404 brings you back to the table', async ({ page }) => {
    await page.goto('/casino/nimporte-quoi')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('La bille a quitté la roue.')
    await page.getByRole('link', { name: 'Revenir à la table' }).click()
    await expect(page).toHaveURL(/\/casino$/)
  })
})

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' })
  test('the result is instant, with no animation', async ({ page }) => {
    await page.goto('/casino?vue=2d')
    await spinButton(page).click()
    await expectLandedYear(page, 500)
  })
})
