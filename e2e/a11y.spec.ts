import AxeBuilder from '@axe-core/playwright'
import { expect, test, type Page } from '@playwright/test'

/**
 * P7: the accessibility sweep. Every casino route, in both themes, with an empty
 * and a full wallet: axe (WCAG 2.2 AA), one h1, a distinct title, 44 px tap
 * targets, a visible focus on every Tab stop, and the skip link.
 */

type State = { name: string; wallet?: object; tapis?: boolean }

const STATES: State[] = [
  { name: 'nouveau joueur' },
  {
    name: 'carnet rempli, jackpot, tapis vert',
    wallet: { chips: 12, carnet: ['2006-ips-souris', '2006-vaccin-hpv', '2007-smartphone-tactile'], jackpot: true },
    tapis: true,
  },
]

const ROUTES = [
  { path: '/casino?vue=2d', title: /^La roulette du temps – Le Musée du Futur/ },
  { path: '/casino/carnet', title: /^Mon carnet de mémoire – Le Musée du Futur/ },
  { path: '/casino/2046', title: /^2046, (la Mémoire de l’IA|salle verrouillée) – Le Musée du Futur/ },
  { path: '/casino/nulle-part', title: /^Page introuvable \(404\) – Le Musée du Futur/ },
]

async function seed(page: Page, s: State) {
  await page.addInitScript((st) => {
    if (sessionStorage.getItem('seeded')) return
    sessionStorage.setItem('seeded', '1')
    if (st.wallet) localStorage.setItem('mnemo.wallet.v1', JSON.stringify(st.wallet))
    if (st.tapis)
      localStorage.setItem('mnemo.prefs.v1', JSON.stringify({ sound: false, tapis: true, avatar: 'laiton', flat: false }))
  }, s)
}

for (const s of STATES) {
  for (const r of ROUTES) {
    test(`${r.path} (${s.name}): axe, h1, title, tap targets`, async ({ page }, info) => {
      await seed(page, s)
      await page.goto(r.path)
      await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
      await expect(page).toHaveTitle(r.title)

      const axe = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze()
      expect(axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([])

      // Tap targets: every visible control is at least 44 × 44 px on the phone.
      // Links inside running text are exempt (WCAG 2.5.8 inline exception).
      if (info.project.name === 'mobile') {
        const small = await page.evaluate(() => {
          const sel = 'a[href], button, [role="switch"], [role="radio"], input:not([type="hidden"]), select, summary, label[for]'
          const out: string[] = []
          // The casino's own controls (the museum's HUD has its own rules).
          for (const el of document.querySelectorAll<HTMLElement>(`.mnemo-root :is(${sel})`)) {
            if (el.closest('p, li') && el.tagName === 'A' && el.parentElement?.childNodes.length !== 1) continue
            const box = el.getBoundingClientRect()
            const style = getComputedStyle(el)
            if (style.visibility === 'hidden' || style.display === 'none' || box.width === 0 || box.height === 0) continue
            // Visually hidden native radios are driven through their <label> card.
            if (box.width <= 1 && box.height <= 1) continue
            if (box.width < 44 || box.height < 44)
              out.push(`${el.tagName.toLowerCase()} "${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 30)}" ${Math.round(box.width)}×${Math.round(box.height)}`)
          }
          return out
        })
        expect(small).toEqual([])
      }
    })
  }
}

test('every Tab stop on the casino shows a visible focus indicator', async ({ page }, info) => {
  test.skip(info.project.name === 'mobile', 'keyboard sweep runs on desktop')
  await page.goto('/casino?vue=2d')
  await page.getByRole('heading', { level: 1 }).first().waitFor() // tabbing before the page renders sees no stop
  const seen = new Set<string>()
  for (let i = 0; i < 40; i++) {
    await page.keyboard.press('Tab')
    const f = await page.evaluate(() => {
      const el = document.activeElement as HTMLElement | null
      if (!el || el === document.body) return null
      const cs = getComputedStyle(el)
      const id = `${el.tagName}#${el.id}.${el.className}|${(el.textContent || '').trim().slice(0, 20)}`
      const ring =
        (cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2) ||
        cs.boxShadow !== 'none' ||
        /drop-shadow/.test(cs.filter) ||
        // radios are visually hidden: the ring is drawn on their label card
        (el instanceof HTMLInputElement && el.type === 'radio')
      return { id, ring }
    })
    if (!f) continue
    if (seen.has(f.id)) break
    seen.add(f.id)
    expect(f.ring, f.id).toBe(true)
  }
  expect(seen.size).toBeGreaterThan(4)
})

test('the skip link is the first Tab stop and lands on the main content', async ({ page }, info) => {
  test.skip(info.project.name === 'mobile', 'keyboard only')
  await page.goto('/casino/carnet')
  await page.getByRole('heading', { level: 1 }).waitFor()
  await page.keyboard.press('Tab')
  const skip = page.getByRole('link', { name: 'Aller au contenu' })
  await expect(skip).toBeFocused()
  await expect(skip).toBeInViewport()
  await page.keyboard.press('Enter')
  // The museum's skip link: the next Tab stop is inside the main content, past the HUD.
  await expect(page).toHaveURL(/\/casino\/carnet#contenu$/)
  await page.keyboard.press('Tab')
  expect(await page.evaluate(() => !!document.activeElement?.closest('main#contenu'))).toBe(true)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Mon carnet de mémoire')
})

test('client-side navigation moves focus to the new page and updates the title', async ({ page }) => {
  await page.goto('/casino?vue=2d')
  await expect(page).toHaveTitle(/^La roulette du temps/)
  await page.getByRole('link', { name: /carnet/i }).first().click()
  await expect(page).toHaveTitle(/^Mon carnet de mémoire/)
  await expect(page.locator('main h1')).toBeFocused()
})

// The défi Salvia page shown to the jury: axe, one h1, and a captioned video that loads nothing before Play.
test('/defi-greenskill: axe, h1, title, captioned video', async ({ page }) => {
  test.setTimeout(90_000) // a long page of text and tables: axe takes ~35 s here
  await page.goto('/defi-greenskill')
  await expect(page.getByRole('heading', { level: 1 })).toHaveCount(1)
  await expect(page).toHaveTitle(/^GreenSkill Analyser – Le Musée du Futur/)
  const video = page.locator('video')
  await expect(video).toHaveAttribute('preload', 'none')
  await expect(video.locator('track[kind="captions"]')).toHaveCount(1)
  const axe = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
    .analyze()
  expect(axe.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([])
})
