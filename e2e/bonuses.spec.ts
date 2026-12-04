import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

/** P6: the 2046 jackpot room, memory meter, themed 404, sounds, Konami, Hasard total, chip avatars. */

const status = (page: Page) => page.getByRole('status')
const spin = (page: Page) => page.locator('#spin')

async function axe(page: Page) {
  const r = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([])
}

/** Rig the wheel's crypto RNG so the next spins land on pocket `index` (0 = 2006, 40 = 2046). */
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

/** A minimal deal so a 2046 spin can complete its round. */
async function mockDeal(page: Page) {
  await page.route('**/api/mnemo', (route) => {
    const b = route.request().postDataJSON() as { year: number }
    const card = (key: string) => ({
      key,
      year: b.year,
      theme: 'espace',
      title: `Carte ${key}`,
      summary: 'Un résumé de catalogue assez long pour la table.',
      inventor: 'Une équipe',
      place: 'Lyon, France',
    })
    return route.fulfill({ json: { year: b.year, token: 't', origin: 'ia', cards: [card('c0'), card('c1'), card('c2')] } })
  })
}

async function konami(page: Page) {
  for (const k of ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'])
    await page.keyboard.press(k)
}

test.describe('2046 jackpot', () => {
  test('the room is locked until the ball lands on the green zero', async ({ page }) => {
    await page.goto('/casino/2046')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Salle fermée.')
    await expect(page.getByText(/1\s*chance sur\s*41/)).toBeVisible()
    await axe(page)
  })

  test('landing on 2046 opens “La Mémoire de l’IA” for good', async ({ page }) => {
    await rigWheel(page, 40)
    await mockDeal(page)
    await page.goto('/casino?vue=2d')
    await spin(page).click()
    await page.getByRole('button', { name: 'Passer l’animation' }).click()
    await expect(status(page)).toContainText('le zéro vert. Jackpot.')
    await page.getByRole('link', { name: /salle secrète de MNÉMO/ }).click()
    await expect(page).toHaveURL(/\/casino\/2046$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('La Mémoire de l’IA')
    await expect(page.getByRole('heading', { level: 1 })).toBeFocused()
    await expect(page.getByText('Demander la source.')).toBeVisible()
    await axe(page)

    // It stays open, and the carnet links back to it.
    await page.goto('/casino/carnet')
    await page.getByRole('link', { name: /Revoir la salle secrète/ }).click()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('La Mémoire de l’IA')
  })
})

test.describe('memory meter', () => {
  test('fades after 90 s idle, comes back on the first action, costs nothing', async ({ page }) => {
    await page.clock.install()
    await page.goto('/casino?vue=2d')
    const meter = page.getByRole('meter', { name: 'Mémoire de 2046' })
    await expect(meter).toHaveAttribute('aria-valuenow', '100')
    await page.clock.fastForward('03:00')
    await expect(meter).not.toHaveAttribute('aria-valuenow', '100')
    await expect(meter).toHaveAttribute('aria-valuetext', /Souvenirs (qui pâlissent|flous)/)
    await expect(page.getByText('Vos souvenirs s’effacent')).toBeVisible()
    await expect(page.getByText(/10\s*jetons/)).toBeVisible()
    await page.keyboard.press('Shift')
    await expect(meter).toHaveAttribute('aria-valuenow', '100')
  })
})

test.describe('themed 404', () => {
  test('is in the casino’s style and passes axe', async ({ page }) => {
    await page.goto('/casino/nulle-part')
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('La bille a quitté la roue.')
    await expect(page.getByText(/Erreur\s*404/)).toBeVisible()
    await expect(page.getByRole('banner')).toBeVisible()
    await axe(page)
  })
})

test.describe('sounds', () => {
  test('are muted by default (no AudioContext), and the toggle is remembered', async ({ page }) => {
    await page.addInitScript(() => {
      const w = window as unknown as { __ctx: number; AudioContext: typeof AudioContext }
      w.__ctx = 0
      const Real = w.AudioContext
      w.AudioContext = class extends Real {
        constructor() {
          super()
          w.__ctx++
        }
      }
    })
    await page.goto('/casino?vue=2d')
    const toggle = page.getByRole('button', { name: 'Son', exact: true })
    await expect(toggle).toHaveAttribute('aria-pressed', 'false')
    await spin(page).click()
    await page.getByRole('button', { name: 'Passer l’animation' }).click()
    expect(await page.evaluate(() => (window as unknown as { __ctx: number }).__ctx)).toBe(0)

    await toggle.click()
    await expect(toggle).toHaveAttribute('aria-pressed', 'true')
    expect(await page.evaluate(() => (window as unknown as { __ctx: number }).__ctx)).toBe(1)
    await page.reload()
    await expect(page.getByRole('button', { name: 'Son', exact: true })).toHaveAttribute('aria-pressed', 'true')
  })
})

test.describe('Konami “Mode tapis vert”', () => {
  test.skip(({ isMobile }) => isMobile, 'needs a keyboard')
  test('toggles the green felt theme, announces it, passes axe, persists', async ({ page }) => {
    await mockDeal(page)
    await page.goto('/casino?vue=2d')
    const root = page.locator('.mnemo-root')
    await expect(root).toHaveAttribute('data-theme', 'minuit')
    await konami(page)
    await expect(root).toHaveAttribute('data-theme', 'tapis')
    await expect(page.getByText('Mode tapis vert activé')).toBeVisible()
    await spin(page).click()
    await page.getByRole('button', { name: 'Passer l’animation' }).click()
    await expect(status(page)).toContainText('Trois souvenirs')
    await axe(page)

    await page.reload()
    await expect(root).toHaveAttribute('data-theme', 'tapis')
    await konami(page)
    await expect(root).toHaveAttribute('data-theme', 'minuit')
  })
})

test.describe('Hasard total', () => {
  test.use({ reducedMotion: 'reduce' })
  test('spins and takes you straight to an exhibit’s museum room', async ({ page }) => {
    await rigWheel(page, 0)
    await page.goto('/casino?vue=2d')
    await page.getByRole('button', { name: /Hasard total/ }).click()
    await expect(status(page)).toContainText('Hasard total')
    // 2006 has no exhibit page in the museum: chance opens that card's museum room.
    await expect(page).toHaveURL(/\/salle\/(climat|sante|espace|societe|inventions)$/, { timeout: 5000 })
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  })

  test('works from the keyboard, and the jackpot pocket leads to the secret room', async ({ page, isMobile }) => {
    test.skip(isMobile)
    await rigWheel(page, 40)
    await page.goto('/casino?vue=2d')
    await page.getByRole('button', { name: /Hasard total/ }).focus()
    await page.keyboard.press('Enter')
    await expect(page).toHaveURL(/\/casino\/2046$/, { timeout: 5000 })
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('La Mémoire de l’IA')
  })
})

test.describe('chip avatars', () => {
  test('pick a chip on the carnet; it shows in the bar and is remembered', async ({ page }) => {
    await page.goto('/casino/carnet')
    const group = page.getByRole('group', { name: 'Mon jeton' })
    await expect(group.getByRole('radio')).toHaveCount(5)
    await expect(group.getByRole('radio', { name: 'Rouge Monte-Carlo' })).toBeChecked()
    await group.getByText('Laiton').click()
    await expect(group.getByRole('radio', { name: 'Laiton' })).toBeChecked()
    await expect(page.locator('header svg[data-avatar="laiton"]')).toBeVisible()
    await axe(page)
    await page.goto('/casino?vue=2d')
    await expect(page.locator('header svg[data-avatar="laiton"]')).toBeVisible()
  })

  test('arrow keys change the chip', async ({ page, isMobile }) => {
    test.skip(isMobile)
    await page.goto('/casino/carnet')
    await page.getByRole('radio', { name: 'Rouge Monte-Carlo' }).focus()
    await page.keyboard.press('ArrowRight')
    await expect(page.getByRole('radio', { name: 'Tapis vert' })).toBeChecked()
  })
})

test.describe('mobile', () => {
  test('the spin button stays above the fold with the new controls', async ({ page }) => {
    await page.goto('/casino?vue=2d')
    await expect(spin(page)).toBeInViewport()
  })
})
