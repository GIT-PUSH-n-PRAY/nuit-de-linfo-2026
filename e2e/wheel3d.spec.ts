import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

const status = (page: Page) => page.getByRole('status')
const spinButton = (page: Page) => page.getByRole('button', { name: /bille|Rien ne va plus/ })
const toggle = (page: Page) => page.getByRole('button', { name: 'Roue 3D' })
const wheel = (page: Page) => page.locator('[data-wheel]')
const canvas = (page: Page) => page.locator('canvas[data-wheel3d]')

/** Deals fail fast: the round goes to "error" and the next spin is allowed at once. */
async function failDeals(page: Page) {
  await page.route('**/api/mnemo', (route) => route.fulfill({ status: 500, json: { error: 'Hors ligne.' } }))
}

async function landedYear(page: Page) {
  await expect(status(page)).toHaveText(/La bille s’arrête sur (20[0-4]\d)/, { timeout: 8000 })
  return Number(((await status(page).textContent()) ?? '').match(/(20\d\d)/)![1])
}

test.describe('3D wheel', () => {
  test('loads lazily, stays decorative, and the ball always lands in the announced year', async ({ page }) => {
    test.setTimeout(90_000)
    await failDeals(page)
    await page.goto('/casino?roue=3d')
    await expect(wheel(page)).toHaveAttribute('data-wheel', '3d', { timeout: 20_000 })
    // The canvas is hidden from assistive tech; the status line is its text twin.
    await expect(page.locator('[data-wheel] [aria-hidden="true"]').first()).toBeAttached()
    await expect(canvas(page)).toHaveAttribute('data-wheel3d', 'ready')

    for (let i = 0; i < 8; i++) {
      // Forget the previous landing, so the check below can only pass on this spin's result.
      await canvas(page).evaluate((c) => delete (c as HTMLCanvasElement).dataset.pocket)
      await spinButton(page).click()
      // Mix full animations and skips: both paths must land on the computed pocket.
      // (Escape is the keyboard skip; the skip button itself is covered in casino.spec.ts.)
      if (i % 3 !== 0) await page.keyboard.press('Escape')
      // data-pocket is read back from the scene graph: the ball's position in the rotor's frame.
      await expect(canvas(page)).toHaveAttribute('data-pocket', /^\d+$/, { timeout: 10_000 })
      const year = await landedYear(page)
      await expect(canvas(page)).toHaveAttribute('data-pocket', String(year - 2006))
      await expect(spinButton(page)).toHaveAttribute('aria-disabled', 'false')
    }
  })

  test('three.js is not part of the initial page', async ({ page, request }) => {
    const html = await (await request.get('/casino')).text()
    expect(html).not.toMatch(/Wheel3D|three/i)
    const early: string[] = []
    page.on('request', (r) => r.url().includes('Wheel3D') && early.push(r.url()))
    await page.goto('/casino?roue=3d', { waitUntil: 'domcontentloaded' })
    expect(early).toEqual([])
    await expect(wheel(page)).toHaveAttribute('data-wheel', '3d', { timeout: 20_000 })
  })

  test('software WebGL (no GPU) keeps the light 2D wheel', async ({ page }) => {
    // Headless Chromium renders WebGL with SwiftShader: exactly the case to protect.
    const chunks: string[] = []
    page.on('request', (r) => r.url().includes('Wheel3D') && chunks.push(r.url()))
    await failDeals(page)
    await page.goto('/casino')
    await page.waitForTimeout(3000)
    await page.mouse.move(10, 10) // the GPU probe waits for a first input
    await page.waitForTimeout(1500)
    await expect(wheel(page)).toHaveAttribute('data-wheel', '2d')
    await expect(toggle(page)).toBeHidden()
    expect(chunks).toEqual([])
  })

  test('nothing 3D loads before the player does anything', async ({ page }) => {
    const chunks: string[] = []
    page.on('request', (r) => r.url().includes('Wheel3D') && chunks.push(r.url()))
    await page.addInitScript(() => {
      // Pretend to be a real GPU so only the "wait for input" rule is under test.
      const orig = HTMLCanvasElement.prototype.getContext
      ;(window as unknown as { __probes: number }).__probes = 0
      HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...a: unknown[]) {
        if (String(a[0]).startsWith('webgl')) (window as unknown as { __probes: number }).__probes++
        return (orig as (...x: unknown[]) => unknown).apply(this, a)
      } as typeof orig
    })
    await page.goto('/casino')
    await page.waitForTimeout(3000)
    expect(chunks).toEqual([])
    // The museum's cosmos makes its own WebGL contexts; the casino's GPU probe waits for input.
    const before = await page.evaluate(() => (window as unknown as { __probes: number }).__probes)
    await page.waitForTimeout(1000)
    expect(await page.evaluate(() => (window as unknown as { __probes: number }).__probes)).toBe(before)
    await expect(toggle(page)).toBeHidden()
  })

  test('reduced motion keeps the 2D wheel and never downloads three.js', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' })
    const chunks: string[] = []
    page.on('request', (r) => r.url().includes('Wheel3D') && chunks.push(r.url()))
    await failDeals(page)
    await page.goto('/casino?roue=3d')
    await page.waitForTimeout(3000)
    await expect(wheel(page)).toHaveAttribute('data-wheel', '2d')
    await expect(canvas(page)).toHaveCount(0)
    await expect(toggle(page)).toHaveCount(0)
    expect(chunks).toEqual([])
    await spinButton(page).click()
    await landedYear(page)
  })

  test('the "Roue 3D" switch goes flat, is remembered, and works from the keyboard', async ({ page }) => {
    // Two 3D boots under SwiftShader: slow when the whole suite shares the CPU.
    test.setTimeout(120_000)
    await failDeals(page)
    await page.goto('/casino?roue=3d')
    await expect(wheel(page)).toHaveAttribute('data-wheel', '3d', { timeout: 20_000 })
    await expect(toggle(page)).toHaveAttribute('aria-pressed', 'true')

    await toggle(page).focus()
    await page.keyboard.press('Space')
    await expect(toggle(page)).toHaveAttribute('aria-pressed', 'false')
    await expect(wheel(page)).toHaveAttribute('data-wheel', '2d')
    await expect(canvas(page)).toHaveCount(0)
    await expect(page.locator('[data-wheel] svg')).toBeVisible()

    // The flat wheel still spins.
    await spinButton(page).click()
    await page.getByRole('button', { name: 'Passer l’animation' }).click()
    await landedYear(page)

    await page.reload()
    await page.waitForTimeout(2500)
    await expect(wheel(page)).toHaveAttribute('data-wheel', '2d')

    await toggle(page).click()
    await expect(wheel(page)).toHaveAttribute('data-wheel', '3d', { timeout: 20_000 })
  })

  test('the switch cannot change renderers mid-spin', async ({ page }) => {
    await failDeals(page)
    await page.goto('/casino?roue=3d')
    await expect(wheel(page)).toHaveAttribute('data-wheel', '3d', { timeout: 20_000 })
    // Both clicks in one task: the guard must hold even before React re-renders.
    await page.evaluate(() => {
      ;(document.getElementById('spin') as HTMLButtonElement).click()
      ;[...document.querySelectorAll('button')].find((b) => b.textContent?.includes('Roue 3D'))!.click()
    })
    await landedYear(page)
    await expect(toggle(page)).toHaveAttribute('aria-pressed', 'true')
    await expect(wheel(page)).toHaveAttribute('data-wheel', '3d')
  })

  test('the Konami theme repaints the 3D wheel', async ({ page }) => {
    await failDeals(page)
    await page.goto('/casino?roue=3d')
    await expect(wheel(page)).toHaveAttribute('data-wheel', '3d', { timeout: 20_000 })
    for (const k of ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'])
      await page.keyboard.press(k)
    await expect(page.locator('[data-theme="tapis"]')).toBeAttached()
    await expect(canvas(page)).toHaveAttribute('data-wheel3d', 'ready')
  })

  test('no accessibility violations with the 3D wheel on', async ({ page }) => {
    await failDeals(page)
    await page.goto('/casino?roue=3d')
    await expect(wheel(page)).toHaveAttribute('data-wheel', '3d', { timeout: 20_000 })
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
    expect(results.violations.map((v) => `${v.id}: ${v.nodes.length} node(s)`)).toEqual([])
  })
})
