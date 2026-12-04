# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: museum.spec.ts >> the museum navigation leads to the Casino du Temps: MNÉMO’s table in the rotunda
- Location: e2e\museum.spec.ts:49:1

# Error details

```
Error: expect(page).toHaveURL(expected) failed

Expected pattern: /\/casino$/
Received string:  "http://localhost:4173/salles"
Timeout: 5000ms

Call log:
  - Expect "toHaveURL" with timeout 5000ms
    8 × locator resolved to <html lang="fr" data-text-size="0">…</html>
      - unexpected value "http://localhost:4173/salles"

```

```yaml
- link "Aller au contenu":
  - /url: "#contenu"
- banner:
  - link "Musée du Futur":
    - /url: /
  - navigation "Navigation principale":
    - list:
      - listitem:
        - link "Les salles":
          - /url: /salles
      - listitem:
        - link "La frise":
          - /url: /frise
      - listitem:
        - link "Hall 3D":
          - /url: /hall-3d
      - listitem:
        - link "Visites guidées":
          - /url: /visites
      - listitem:
        - link "Rechercher":
          - /url: /recherche
      - listitem:
        - link "Expo temporaire":
          - /url: /expo-temporaire
      - listitem:
        - link "À propos":
          - /url: /a-propos
      - listitem:
        - link "Casino du Temps":
          - /url: /casino
      - listitem:
        - link "Data Detective":
          - /url: /data-detective
  - paragraph: "Mémoire restaurée : 00/20"
  - button "Vue 2D"
  - button "Affichage"
- main:
  - paragraph: Constellation // 5 univers
  - heading "Les cinq univers" [level=1]
  - paragraph: "Quarante ans de réussites, en cinq mondes. Survolez-en un pour l'éclairer, entrez dans celui qui vous attire : il n'y a pas d'ordre imposé."
  - list "Les cinq salles":
    - listitem:
      - link "Univers // 01 Climat & Énergie Comment l'Humanité a appris à produire son énergie sans brûler sa maison. 0/4 souvenirs restaurés":
        - /url: /salle/climat
    - listitem:
      - link "Univers // 02 Santé & Vivant Réparer le vivant, comprendre le génome, soigner plus vite et pour tout le monde. 0/4 souvenirs restaurés":
        - /url: /salle/sante
    - listitem:
      - 'link "Univers // 03 Espace & Océans Les deux grandes inconnues : le ciel au-dessus de nous et les abysses sous nos pieds. 0/4 souvenirs restaurés"':
        - /url: /salle/espace
    - listitem:
      - link "Univers // 04 Société & Inclusion Les inventions qui ont rendu le monde un peu plus ouvert à toutes et tous. 0/4 souvenirs restaurés":
        - /url: /salle/societe
    - listitem:
      - link "Univers // 05 Hasards heureux & Inventions folles Erreurs de labo, idées de concours Lépine et nuits blanches qui ont changé quelque chose. 0/4 souvenirs restaurés":
        - /url: /salle/inventions
    - listitem:
      - 'link "L''atrium : la frise du temps Toutes les œuvres de 2006 à 2046, dans l''ordre."':
        - /url: /frise
- contentinfo:
  - paragraph: Un musée imaginé pendant la Nuit de l'Info 2026, la 20ᵉ édition.
  - paragraph:
    - link "Accessibilité et crédits":
      - /url: /a-propos
```

# Test source

```ts
  1   | import { expect, test, type Page } from '@playwright/test'
  2   | 
  3   | /** MNÉMO inside the Musée du Futur: entry points, shared memory, shared display settings. */
  4   | 
  5   | const card = (key: string, year: number, title: string) => ({
  6   |   key,
  7   |   year,
  8   |   theme: 'sante',
  9   |   title,
  10  |   summary: `Résumé de la carte ${title}, assez long pour un vrai catalogue.`,
  11  |   inventor: 'Une équipe',
  12  |   place: 'Berkeley, États-Unis',
  13  | })
  14  | 
  15  | /** A round whose first real card is the museum's CRISPR exhibit. */
  16  | async function mockApi(page: Page) {
  17  |   await page.route('**/api/mnemo', async (route) => {
  18  |     const body = route.request().postDataJSON() as { action: string; year?: number }
  19  |     if (body.action === 'deal') {
  20  |       const y = body.year ?? 2012
  21  |       return route.fulfill({
  22  |         json: { year: y, token: 'tok', origin: 'ia', cards: [card('c0', y, 'CRISPR'), card('c1', y, 'Le faux'), card('c2', y, 'Le boson')] },
  23  |       })
  24  |     }
  25  |     if (body.action === 'reveal') {
  26  |       return route.fulfill({
  27  |         json: {
  28  |           correct: true,
  29  |           fakeIndex: 1,
  30  |           tell: 'Un indice.',
  31  |           cards: [
  32  |             { key: 'c0', fake: false, id: '2012-crispr', source: null, room: 'salle-sante', speculative: false, museumId: 'crispr-2012', museumRoom: 'sante' },
  33  |             { key: 'c1', fake: true },
  34  |             { key: 'c2', fake: false, id: '2012-boson-higgs', source: null, room: 'salle-espace', speculative: false, museumRoom: 'espace' },
  35  |           ],
  36  |         },
  37  |       })
  38  |     }
  39  |     return route.fulfill({ status: 400, json: { error: 'Requête invalide.' } })
  40  |   })
  41  | }
  42  | 
  43  | /** Checks in the WebGL museum: a software GPU (CI, headless) renders its frames slowly. */
  44  | const slow3D = expect.configure({ timeout: 30_000 })
  45  | 
  46  | const visited = (page: Page) =>
  47  |   page.evaluate(() => JSON.parse(localStorage.getItem('musee-futur:visited') ?? '[]') as string[])
  48  | 
  49  | test('the museum navigation leads to the Casino du Temps: MNÉMO’s table in the rotunda', async ({ page, isMobile }) => {
  50  |   test.slow() // a WebGL museum, on a software GPU
  51  |   await page.goto('/salles')
  52  |   if (isMobile) await page.getByRole('button', { name: 'Menu' }).click()
  53  |   await page.getByRole('link', { name: 'Casino du Temps' }).first().click()
> 54  |   await expect(page).toHaveURL(/\/casino$/)
      |                      ^ Error: expect(page).toHaveURL(expected) failed
  55  |   await expect(page.getByRole('heading', { name: 'MNÉMO, le croupier du temps' })).toBeVisible({ timeout: 30_000 })
  56  |   // One page, one main: the museum's.
  57  |   await expect(page.locator('main')).toHaveCount(1)
  58  |   await expect(page.locator('#contenu')).toHaveCount(1)
  59  | })
  60  | 
  61  | test('every exhibit invites to play its year at the table', async ({ page }) => {
  62  |   test.slow() // the link opens the WebGL museum at the table
  63  |   await page.goto('/expo/crispr-2012')
  64  |   const link = page.getByRole('link', { name: /Défier MNÉMO/ })
  65  |   await expect(link).toHaveAttribute('href', '/casino?annee=2012')
  66  |   await link.click()
  67  |   await slow3D(page.getByText('Vous arrivez de')).toContainText('2012')
  68  | })
  69  | 
  70  | test('a real card revealed at the table restores that museum memory', async ({ page }) => {
  71  |   await mockApi(page)
  72  |   await page.goto('/casino?vue=2d')
  73  |   expect(await visited(page)).not.toContain('crispr-2012')
  74  | 
  75  |   await page.locator('#spin').click()
  76  |   await page.getByRole('button', { name: 'Passer l’animation' }).click()
  77  |   await page.getByText('Le faux', { exact: true }).click()
  78  |   await page.getByRole('button', { name: 'Démasquer cette carte' }).click()
  79  |   await expect(page.getByRole('heading', { name: /Bien vu/ })).toBeVisible()
  80  | 
  81  |   await expect.poll(() => visited(page)).toContain('crispr-2012')
  82  |   const link = page.getByRole('link', { name: 'Voir l’œuvre au musée →' })
  83  |   await expect(link).toHaveAttribute('href', '/expo/crispr-2012')
  84  |   await expect(page.getByRole('link', { name: 'Visiter la salle →' })).toHaveAttribute('href', '/salle/espace')
  85  | })
  86  | 
  87  | test('the museum’s 2D view keeps the casino a 2D page: no WebGL museum is loaded', async ({ page }) => {
  88  |   const chunks: string[] = []
  89  |   page.on('request', (r) => /GalleryScene|RouletteTable/.test(r.url()) && chunks.push(r.url()))
  90  |   await page.addInitScript(() => localStorage.setItem('musee-futur:a11y', JSON.stringify({ view2d: true })))
  91  |   await page.goto('/casino')
  92  |   await page.mouse.move(200, 200)
  93  |   await page.keyboard.press('Shift')
  94  |   await page.waitForTimeout(1500)
  95  |   await expect(page.locator('[data-wheel]')).toHaveAttribute('data-wheel', '2d')
  96  |   expect(chunks).toEqual([])
  97  | })
  98  | 
  99  | test('the museum’s “reduce motion” setting makes the spin instant', async ({ page }) => {
  100 |   await page.addInitScript(() => localStorage.setItem('musee-futur:a11y', JSON.stringify({ reduceMotion: true })))
  101 |   await page.goto('/casino?vue=2d')
  102 |   await page.locator('#spin').click()
  103 |   await expect(page.locator('#spin')).toHaveText('Relancer la bille', { timeout: 600 })
  104 | })
  105 | 
  106 | test('/casino seats the visitor at MNÉMO’s table in the rotunda; Échap gets up, Échap leaves the table', async ({ page }) => {
  107 |   test.slow() // a WebGL museum, on a software GPU
  108 |   await page.goto('/casino')
  109 |   const title = page.getByRole('heading', { name: 'MNÉMO, le croupier du temps' })
  110 |   await slow3D(title).toBeVisible()
  111 |   await slow3D(page.getByRole('button', { name: 'Lancer la bille' })).toBeVisible()
  112 |   await page.keyboard.press('Escape')
  113 |   await slow3D(title).toBeHidden()
  114 |   await slow3D(page.getByText('La Table du Temps', { exact: true }).first()).toBeVisible()
  115 |   await slow3D(page.getByRole('button', { name: /Jouer/ })).toBeVisible()
  116 |   await page.keyboard.press('Escape')
  117 |   await slow3D(page.getByRole('heading', { level: 1, name: 'La rotonde' })).toBeVisible()
  118 | 
  119 | })
  120 | 
```