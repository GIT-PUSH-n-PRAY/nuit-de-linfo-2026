import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

/** The API is mocked: these tests pin the UI, e2e/api.live.spec.ts pins the real server. */
const card = (key: string, year: number, title: string) => ({
  key,
  year,
  theme: 'espace',
  title,
  summary: `Résumé de la carte ${title}, assez long pour un vrai catalogue.`,
  inventor: 'Une équipe',
  place: 'Toulouse, France',
})

type Mock = { origin?: 'ia' | 'memoire'; dealDelay?: number; failDeal?: boolean }

async function mockApi(page: Page, opts: Mock = {}) {
  const calls: string[] = []
  await page.route('**/api/mnemo', async (route) => {
    const body = route.request().postDataJSON() as { action: string; year?: number; pick?: number }
    calls.push(body.action)
    if (body.action === 'deal') {
      if (opts.dealDelay) await new Promise((r) => setTimeout(r, opts.dealDelay))
      if (opts.failDeal) return route.fulfill({ status: 500, json: { error: 'MNÉMO a perdu le fil. Relancez la bille.' } })
      const y = body.year!
      return route.fulfill({
        json: {
          year: y,
          token: 'tok',
          origin: opts.origin ?? 'ia',
          cards: [card('c0', y, 'Le vrai premier'), card('c1', y, 'Le faux brillant'), card('c2', y, 'Le vrai second')],
        },
      })
    }
    if (body.action === 'reveal') {
      return route.fulfill({
        json: {
          correct: body.pick === 1,
          fakeIndex: 1,
          tell: 'Aucune agence n’annonce un résultat parfait du premier coup.',
          cards: [
            { key: 'c0', fake: false, id: '2006-ips-souris', source: 'https://fr.wikipedia.org/wiki/X', room: 'salle-sante', speculative: false },
            { key: 'c1', fake: true },
            { key: 'c2', fake: false, id: '2006-vaccin-hpv', source: null, room: 'salle-sante', speculative: false },
          ],
        },
      })
    }
    if (body.action === 'hint') return route.fulfill({ json: { hint: 'Regardez les promesses trop parfaites.', origin: 'ia' } })
    if (body.action === 'falc') return route.fulfill({ json: { text: 'Une phrase courte.\nUne idée par ligne.', origin: 'ia' } })
    return route.fulfill({ status: 400, json: { error: 'Requête invalide.' } })
  })
  return calls
}

const status = (page: Page) => page.getByRole('status')
const spin = (page: Page) => page.locator('#spin')

async function spinAndSkip(page: Page) {
  await spin(page).click()
  await page.getByRole('button', { name: 'Passer l’animation' }).click()
}

test.describe('a full round of bluff', () => {
  test('deal → pick → stake → reveal → carnet', async ({ page }) => {
    const calls = await mockApi(page)
    await page.goto('/casino?vue=2d')
    await expect(page.getByText(/10\s*jetons/)).toBeVisible()

    await spinAndSkip(page)
    await expect(status(page)).toContainText('Trois souvenirs sont sur la table')
    expect(calls[0]).toBe('deal')

    const deck = page.getByRole('group', { name: /Quelle carte MNÉMO/ })
    await expect(deck.getByRole('radio')).toHaveCount(3)

    // Revealing without a pick is refused, with a visible explanation.
    const revealBtn = page.getByRole('button', { name: 'Démasquer cette carte' })
    await expect(revealBtn).toHaveAttribute('aria-disabled', 'true')

    await page.getByText('Le faux brillant', { exact: true }).click()
    await expect(deck.getByRole('radio', { name: /Le faux brillant/ })).toBeChecked()
    await page.getByRole('group', { name: 'Votre mise' }).getByText('2 jetons').click()
    await expect(page.getByText('+4', { exact: true })).toBeVisible()

    await revealBtn.click()
    const verdict = page.getByRole('heading', { name: /Bien vu/ })
    await expect(verdict).toBeVisible()
    await expect(verdict).toBeFocused()
    await expect(status(page)).toContainText('la carte B était inventée. Vous gagnez 4 jetons')
    await expect(page.getByText('Inventé par MNÉMO')).toBeVisible()
    await expect(page.getByText('Aucune agence')).toBeVisible()
    await expect(page.getByText(/14\s*jetons/)).toBeVisible()

    const room = page.getByRole('link', { name: 'Visiter la salle →' }).first()
    await expect(room).toHaveAttribute('href', '/salle/sante')

    // The two real memories are in the carnet, and survive a reload.
    await page.getByRole('link', { name: 'votre carnet' }).click()
    await expect(page).toHaveURL(/\/casino\/carnet$/)
    await page.reload()
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Mon carnet de mémoire')
    await expect(page.getByRole('main').getByRole('listitem')).toHaveCount(2)
    await expect(page.getByText(/14\s*jetons/)).toBeVisible()
  })

  test('a wrong call costs the stake', async ({ page }) => {
    await mockApi(page)
    await page.goto('/casino?vue=2d')
    await spinAndSkip(page)
    await page.getByText('Le vrai premier', { exact: true }).click()
    await page.getByRole('button', { name: 'Démasquer cette carte' }).click()
    await expect(page.getByRole('heading', { name: /MNÉMO vous a eu/ })).toBeVisible()
    await expect(page.getByText(/9\s*jetons/)).toBeVisible()
    // Replay from the table.
    await page.getByRole('button', { name: 'Relancer la bille' }).last().click()
    await expect(status(page)).toContainText(/Rien ne va plus|Trois souvenirs/)
  })

  test('keyboard only: arrows pick a card, the hint and FALC work', async ({ page, isMobile }) => {
    test.skip(isMobile, 'keyboard flow is a desktop concern')
    const calls = await mockApi(page)
    await page.goto('/casino?vue=2d')
    await spin(page).focus()
    await page.keyboard.press('Enter')
    await page.keyboard.press('Escape')
    await expect(status(page)).toContainText('Trois souvenirs')

    const radios = page.getByRole('group', { name: /Quelle carte/ }).getByRole('radio')
    await radios.first().focus()
    await page.keyboard.press('Space')
    await page.keyboard.press('ArrowRight')
    await expect(radios.nth(1)).toBeChecked()

    await page.getByRole('button', { name: /Lire en facile à lire : carte B/ }).click()
    await expect(page.getByText('Une idée par ligne.')).toBeVisible()

    await page.getByRole('button', { name: /Indice/ }).focus()
    await page.keyboard.press('Enter')
    await expect(page.getByText('Regardez les promesses trop parfaites.')).toBeVisible()
    await expect(page.getByText(/9\s*jetons/)).toBeVisible()
    await expect(page.getByRole('button', { name: 'Indice acheté' })).toBeDisabled()
    expect(calls).toEqual(expect.arrayContaining(['deal', 'falc', 'hint']))

    await page.getByRole('button', { name: 'Démasquer cette carte' }).focus()
    await page.keyboard.press('Enter')
    await expect(page.getByRole('heading', { name: /Bien vu/ })).toBeFocused()
  })

  test('a slow AI shows MNÉMO thinking, then deals', async ({ page }) => {
    await mockApi(page, { dealDelay: 1500, origin: 'memoire' })
    await page.goto('/casino?vue=2d')
    await spinAndSkip(page)
    await expect(status(page)).toContainText('MNÉMO réfléchit')
    await expect(status(page)).toContainText('Trois souvenirs', { timeout: 5000 })
    await expect(page.getByText('MNÉMO joue de mémoire')).toBeVisible()
  })

  test('a failed deal says so and lets you spin again', async ({ page }) => {
    await mockApi(page, { failDeal: true })
    await page.goto('/casino?vue=2d')
    await spinAndSkip(page)
    await expect(status(page)).toContainText('MNÉMO a perdu le fil')
    await expect(spin(page)).toHaveAttribute('aria-disabled', 'false')
  })

  test('no accessibility violations while betting and after the reveal', async ({ page }) => {
    await mockApi(page)
    await page.goto('/casino?vue=2d')
    await spinAndSkip(page)
    await expect(status(page)).toContainText('Trois souvenirs')
    await page.getByText('Le faux brillant', { exact: true }).click()
    const axe = () =>
      new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
    expect((await axe()).violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([])
    await page.getByRole('button', { name: 'Démasquer cette carte' }).click()
    await expect(page.getByRole('heading', { name: /Bien vu/ })).toBeVisible()
    // Let the glitch animation finish before measuring contrast.
    await page.waitForTimeout(500)
    expect((await axe()).violations.map((v) => `${v.id}: ${v.nodes.length}`)).toEqual([])
  })

  test('the carnet is empty at first', async ({ page }) => {
    await page.goto('/casino/carnet')
    await expect(page.getByText('Votre carnet est vide')).toBeVisible()
  })

  test('a carnet memory the museum exhibits opens its exhibit page', async ({ page }) => {
    await page.addInitScript(() =>
      localStorage.setItem('mnemo.wallet.v1', JSON.stringify({ chips: 10, carnet: ['2012-crispr'], jackpot: false })),
    )
    await page.goto('/casino/carnet')
    const link = page.getByRole('link', { name: /Voir l’œuvre au musée/ })
    await expect(link).toHaveAttribute('href', '/expo/crispr-2012')
    await link.click()
    await expect(page.getByRole('heading', { level: 1 })).toContainText('CRISPR')
  })
})

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' })
  test('a round plays with no animation', async ({ page }) => {
    await mockApi(page)
    await page.goto('/casino?vue=2d')
    await spin(page).click()
    await expect(status(page)).toContainText('Trois souvenirs', { timeout: 2000 })
    await page.getByText('Le faux brillant', { exact: true }).click()
    await page.getByRole('button', { name: 'Démasquer cette carte' }).click()
    await expect(page.getByRole('heading', { name: /Bien vu/ })).toBeVisible()
  })
})
