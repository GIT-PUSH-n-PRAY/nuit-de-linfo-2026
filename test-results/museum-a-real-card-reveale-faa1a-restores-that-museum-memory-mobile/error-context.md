# Instructions

- Following Playwright test failed.
- Explain why, be concise, respect Playwright best practices.
- Provide a snippet of code with the fix, if possible.

# Test info

- Name: museum.spec.ts >> a real card revealed at the table restores that museum memory
- Location: e2e\museum.spec.ts:70:1

# Error details

```
Test timeout of 30000ms exceeded.
```

```
Error: locator.click: Test timeout of 30000ms exceeded.
Call log:
  - waiting for getByRole('button', { name: 'Passer l’animation' })
    - locator resolved to <button type="button" class="_skip_ms9ch_142">Passer l’animation</button>
  - attempting click action
    - waiting for element to be visible, enabled and stable
    - element is not stable
  - retrying click action
    - waiting for element to be visible, enabled and stable
  - element was detached from the DOM, retrying

```

# Page snapshot

```yaml
- generic [ref=e3]:
  - link "Aller au contenu" [ref=e4] [cursor=pointer]:
    - /url: "#contenu"
  - banner:
    - generic [ref=e5]:
      - link "Musée du Futur" [ref=e6] [cursor=pointer]:
        - /url: /
      - generic [ref=e12]:
        - paragraph [ref=e19]:
          - generic [ref=e20]:
            - generic [ref=e21]: ":"
            - text: 00/20
        - button "Affichage" [ref=e23]
        - button "Menu" [ref=e28]
  - main [ref=e33]:
    - generic [ref=e34]:
      - generic [ref=e35]:
        - generic [ref=e36]:
          - link "MNÉMO" [ref=e37] [cursor=pointer]:
            - /url: /casino
          - navigation "Casino du Temps" [ref=e38]:
            - link "La table" [ref=e39] [cursor=pointer]:
              - /url: /casino
            - link "Mon carnet" [ref=e40] [cursor=pointer]:
              - /url: /casino/carnet
            - paragraph [ref=e41]:
              - generic [ref=e55]: 10 jetons
            - button "Son" [ref=e56] [cursor=pointer]
        - generic [ref=e60]:
          - region "Vos souvenirs de 2046 s’effacent. Je peux vous en rendre un." [ref=e61]:
            - heading "Vos souvenirs de 2046 s’effacent. Je peux vous en rendre un." [level=1] [ref=e62]
            - paragraph [ref=e63]: "Je suis MNÉMO. La bille choisit une année, je vous montre trois souvenirs : j’en ai inventé un. À vous de le démasquer."
            - paragraph [aria-hidden] [ref=e64]: La bille s’arrête sur 2029
            - generic [ref=e65]:
              - button "Relancer la bille" [active] [ref=e66] [cursor=pointer]
              - 'button "Hasard total : le hasard choisit une salle du musée et vous y emmène" [ref=e67] [cursor=pointer]':
                - text: Hasard total
                - generic [ref=e73]: ": le hasard choisit une salle du musée et vous y emmène"
              - paragraph [ref=e74]: Chaque année a 1 chance sur 41. Le bluff se cache dans 1 carte sur 3, et le démasquer paie 2 contre 1.
            - generic [ref=e75]:
              - generic [ref=e76]: Mémoire de 2046
              - meter "Mémoire de 2046" [ref=e77]
              - generic [aria-hidden] [ref=e79]: Souvenirs nets
          - generic:
            - img [aria-hidden]:
              - generic:
                - generic:
                  - generic: "2006"
                  - generic: "2007"
                  - generic: "2008"
                  - generic: "2009"
                  - generic: "2010"
                  - generic: "2011"
                  - generic: "2012"
                  - generic: "2013"
                  - generic: "2014"
                  - generic: "2015"
                  - generic: "2016"
                  - generic: "2017"
                  - generic: "2018"
                  - generic: "2019"
                  - generic: "2020"
                  - generic: "2021"
                  - generic: "2022"
                  - generic: "2023"
                  - generic: "2024"
                  - generic: "2025"
                  - generic: "2026"
                  - generic: "2027"
                  - generic: "2028"
                  - generic: "2029"
                  - generic: "2030"
                  - generic: "2031"
                  - generic: "2032"
                  - generic: "2033"
                  - generic: "2034"
                  - generic: "2035"
                  - generic: "2036"
                  - generic: "2037"
                  - generic: "2038"
                  - generic: "2039"
                  - generic: "2040"
                  - generic: "2041"
                  - generic: "2042"
                  - generic: "2043"
                  - generic: "2044"
                  - generic: "2045"
                  - generic: "2046"
          - status [ref=e80]: La bille s’arrête sur 2029. Trois souvenirs sont sur la table. Lequel MNÉMO a-t-il inventé ?
        - region "La table 2029" [ref=e81]:
          - generic [ref=e82]:
            - generic [ref=e83]:
              - heading "La table 2029" [level=2] [ref=e84]:
                - text: La table
                - generic [ref=e85]: "2029"
              - paragraph [ref=e86]: Deux souvenirs viennent des archives du musée. Le troisième, je l’ai inventé. Lequel ?
            - group "Quelle carte MNÉMO a-t-elle inventée ?" [ref=e87]:
              - list [ref=e89]:
                - listitem [ref=e90]:
                  - radio "A 2029 Santé CRISPR Résumé de la carte CRISPR, assez long pour un vrai catalogue. Une équipe · Berkeley, États-Unis" [ref=e91]
                  - generic [ref=e92] [cursor=pointer]:
                    - generic [ref=e93]:
                      - generic [ref=e94]: A
                      - generic [ref=e95]: "2029"
                      - generic [ref=e96]: Santé
                    - generic [ref=e97]: CRISPR
                    - generic [ref=e98]: Résumé de la carte CRISPR, assez long pour un vrai catalogue.
                    - generic [ref=e99]: Une équipe · Berkeley, États-Unis
                  - 'button "Lire en facile à lire : carte A" [ref=e100] [cursor=pointer]':
                    - text: Lire en facile à lire
                    - generic [ref=e103]: ": carte A"
                - listitem [ref=e104]:
                  - radio "B 2029 Santé Le faux Résumé de la carte Le faux, assez long pour un vrai catalogue. Une équipe · Berkeley, États-Unis" [ref=e105]
                  - generic [ref=e106] [cursor=pointer]:
                    - generic [ref=e107]:
                      - generic [ref=e108]: B
                      - generic [ref=e109]: "2029"
                      - generic [ref=e110]: Santé
                    - generic [ref=e111]: Le faux
                    - generic [ref=e112]: Résumé de la carte Le faux, assez long pour un vrai catalogue.
                    - generic [ref=e113]: Une équipe · Berkeley, États-Unis
                  - 'button "Lire en facile à lire : carte B" [ref=e114] [cursor=pointer]':
                    - text: Lire en facile à lire
                    - generic [ref=e117]: ": carte B"
                - listitem [ref=e118]:
                  - radio "C 2029 Santé Le boson Résumé de la carte Le boson, assez long pour un vrai catalogue. Une équipe · Berkeley, États-Unis" [ref=e119]
                  - generic [ref=e120] [cursor=pointer]:
                    - generic [ref=e121]:
                      - generic [ref=e122]: C
                      - generic [ref=e123]: "2029"
                      - generic [ref=e124]: Santé
                    - generic [ref=e125]: Le boson
                    - generic [ref=e126]: Résumé de la carte Le boson, assez long pour un vrai catalogue.
                    - generic [ref=e127]: Une équipe · Berkeley, États-Unis
                  - 'button "Lire en facile à lire : carte C" [ref=e128] [cursor=pointer]':
                    - text: Lire en facile à lire
                    - generic [ref=e131]: ": carte C"
            - generic [ref=e132]:
              - group "Votre mise" [ref=e133]:
                - generic [ref=e135]:
                  - generic [ref=e136]:
                    - radio "1 jeton" [checked] [ref=e137]
                    - generic [ref=e138] [cursor=pointer]:
                      - img [aria-hidden] [ref=e139]:
                        - generic [ref=e150]: "1"
                      - text: 1 jeton
                  - generic [ref=e151]:
                    - radio "2 jetons" [ref=e152]
                    - generic [ref=e153] [cursor=pointer]:
                      - img [aria-hidden] [ref=e154]:
                        - generic [ref=e165]: "2"
                      - text: 2 jetons
                  - generic [ref=e166]:
                    - radio "3 jetons" [ref=e167]
                    - generic [ref=e168] [cursor=pointer]:
                      - img [aria-hidden] [ref=e169]:
                        - generic [ref=e180]: "3"
                      - text: 3 jetons
              - generic "Cotes de la donne" [ref=e181]:
                - generic [ref=e182]:
                  - term [ref=e183]: Vous démasquez le faux
                  - definition [ref=e184]: "+2"
                - generic [ref=e185]:
                  - term [ref=e186]: MNÉMO vous trompe
                  - definition [ref=e187]: −1
                - generic [ref=e188]:
                  - term [ref=e189]: Au hasard, vous gagnez
                  - definition [ref=e190]: 1 fois sur 3
              - paragraph [ref=e191]: "Paiement 2 contre 1 : un pari juste, sans avantage pour la maison. Pas d’argent réel : les jetons se gagnent, ils ne s’achètent jamais, et votre réserve ne descend pas sous 3."
              - generic [ref=e192]:
                - button "Indice (−1 jeton)" [ref=e193] [cursor=pointer]
                - button "Démasquer cette carte" [disabled] [ref=e197]
              - paragraph [ref=e198]: Choisissez d’abord la carte que vous croyez inventée.
      - paragraph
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
  54  |   await expect(page).toHaveURL(/\/casino$/)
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
> 76  |   await page.getByRole('button', { name: 'Passer l’animation' }).click()
      |                                                                  ^ Error: locator.click: Test timeout of 30000ms exceeded.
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