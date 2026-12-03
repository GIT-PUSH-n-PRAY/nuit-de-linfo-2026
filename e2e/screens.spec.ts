import { test } from '@playwright/test'

/** Visual record for the user / jury: SCREENS=1 pnpm e2e screens */
test.skip(!process.env.SCREENS, 'screenshots only on demand')

test('capture the casino', async ({ page }, info) => {
  await page.goto('/casino?vue=2d')
  await page.waitForTimeout(400)
  await page.screenshot({ path: `test-results/screens/${info.project.name}-idle.png` })
  await page.getByRole('button', { name: 'Lancer la bille' }).click()
  await page.getByRole('status').filter({ hasText: 'arrête' }).waitFor({ timeout: 8000 })
  await page.screenshot({ path: `test-results/screens/${info.project.name}-landed.png`, fullPage: true })
})

test('capture a round', async ({ page }, info) => {
  const card = (key: string, y: number, title: string, summary: string) => ({
    key, year: y, theme: 'espace', title, summary, inventor: 'Agence spatiale européenne', place: 'Toulouse, France',
  })
  await page.route('**/api/mnemo', async (route) => {
    const b = route.request().postDataJSON() as { action: string; year?: number; pick?: number }
    if (b.action === 'deal')
      return route.fulfill({ json: { year: b.year, token: 't', origin: 'ia', cards: [
        card('c0', b.year!, 'Les cellules souches reprogrammées', 'Avec quatre gènes, une cellule adulte redevient une cellule souche capable de tout produire.'),
        card('c1', b.year!, 'Le premier ascenseur orbital', 'Un câble en nanotubes relie la Guyane à une station géostationnaire et monte des charges sans fusée.'),
        card('c2', b.year!, 'Le vaccin contre le papillomavirus', 'Premier vaccin conçu pour prévenir un cancer, il réduit fortement les infections.'),
      ] } })
    if (b.action === 'reveal')
      return route.fulfill({ json: { correct: b.pick === 1, fakeIndex: 1, tell: 'Aucun matériau ne supporte encore un câble de 36 000 km.', cards: [
        { key: 'c0', fake: false, id: '2006-ips-souris', source: 'https://fr.wikipedia.org/wiki/X', room: 'salle-sante', speculative: false },
        { key: 'c1', fake: true },
        { key: 'c2', fake: false, id: '2006-vaccin-hpv', source: 'https://fr.wikipedia.org/wiki/Y', room: 'salle-sante', speculative: false },
      ] } })
    return route.fulfill({ json: { hint: 'Regardez ce que la physique permet vraiment.', origin: 'ia' } })
  })
  await page.goto('/casino?vue=2d')
  await page.locator('#spin').click()
  await page.getByRole('button', { name: 'Passer l’animation' }).click()
  await page.getByRole('status').filter({ hasText: 'Trois souvenirs' }).waitFor()
  await page.getByText('Le premier ascenseur orbital', { exact: true }).click()
  await page.waitForTimeout(600)
  await page.screenshot({ path: `test-results/screens/${info.project.name}-betting.png`, fullPage: true })
  await page.getByRole('button', { name: 'Démasquer cette carte' }).click()
  await page.getByRole('heading', { name: /Bien vu/ }).waitFor()
  await page.waitForTimeout(600)
  await page.screenshot({ path: `test-results/screens/${info.project.name}-revealed.png`, fullPage: true })
})

test('capture the P6 bonuses', async ({ page }, info) => {
  const shot = (name: string) =>
    page.screenshot({ path: `test-results/screens/${info.project.name}-${name}.png`, fullPage: true })
  await page.addInitScript(() =>
    localStorage.setItem('mnemo.wallet.v1', JSON.stringify({ chips: 14, carnet: ['2006-ips-souris'], jackpot: true })),
  )
  await page.goto('/casino/2046')
  await page.waitForTimeout(2600)
  await shot('jackpot')
  await page.goto('/casino/nulle-part')
  await page.waitForTimeout(1600)
  await shot('404')
  await page.goto('/casino/carnet')
  await page.getByText('Laiton').click()
  await shot('carnet-avatars')
  await page.evaluate(() =>
    localStorage.setItem('mnemo.prefs.v1', JSON.stringify({ sound: true, tapis: true, avatar: 'laiton' })),
  )
  await page.goto('/casino?vue=2d')
  await page.waitForTimeout(400)
  await shot('tapis')
})
