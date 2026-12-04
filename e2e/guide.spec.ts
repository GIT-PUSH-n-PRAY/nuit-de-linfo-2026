import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

/**
 * The guided tour: the kiosk in the rotunda (or the list) calls Nova, the guide robot, which walks
 * the visitor through the museum and talks, with subtitles in French or English; Échap ends it.
 */

/** Checks in the WebGL museum: a software GPU (CI, headless) renders its frames slowly. */
const slow3D = expect.configure({ timeout: 90_000 })

test('Nova guides the visitor, with subtitles, and Échap ends the tour', async ({ page, isMobile }) => {
  test.setTimeout(240_000) // a WebGL museum, and a robot walking in it, on a software GPU
  await page.goto('/hall-3d')
  await slow3D(page.getByTestId('museum-loading')).toHaveCount(0)

  await page.getByRole('button', { name: isMobile ? 'Œuvres' : /^Toutes les œuvres/ }).click()
  await page.getByRole('button', { name: /^Visite guidée/ }).click()

  const bar = page.getByRole('region', { name: 'Visite guidée' })
  await slow3D(bar).toContainText('étape 1 / 28')
  await expect(bar).toContainText('Bienvenue')
  // Nova arrives in front of the kiosk and starts talking: the subtitles follow the voice
  const subtitles = page.getByTestId('guide-subtitles')
  await slow3D(subtitles).toContainText(/Nova|2046|Échap/)
  await expect(subtitles).toHaveAttribute('lang', 'fr')

  await bar.getByRole('group', { name: 'Sous-titres' }).getByRole('button', { name: 'EN' }).click()
  await expect(subtitles).toHaveAttribute('lang', 'en')

  const axe = await new AxeBuilder({ page }).include('[aria-label="Visite guidée"]').withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa']).analyze()
  expect(axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([])

  await page.keyboard.press('Escape')
  await expect(bar).toHaveCount(0)
  await expect(page.getByRole('heading', { level: 1, name: 'La rotonde' })).toBeVisible()
})
