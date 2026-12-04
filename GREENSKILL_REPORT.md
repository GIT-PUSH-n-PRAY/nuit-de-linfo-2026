# Rapport GreenSkill : Le Musée du Futur

Rapport produit par la skill [`greenskill-analyser`](.claude/skills/greenskill-analyser/) (défi Salvia Développement, Nuit de l'Info 2026) sur le code du sujet national, et sur les exemples métier de [`examples/`](examples/).

- **Date :** 4 décembre 2026 · **Périmètre :** le dépôt entier (`src/`, `scripts/`, `server/`, `examples/`, `public/`) · **Langages :** TypeScript/React/three.js, JavaScript, C#, Python, PHP, SQL, ressources web
- **Scan :** 197 fichiers, 19 593 lignes en 0,9 à 1,5 s selon la charge de la machine → 75 candidats : 26 vérifiés et acceptés dans le code (`greenskill-ok`), 23 dans les exemples « avant » (voulus), 21 fichiers statiques lourds, 5 restants, détaillés plus bas
- **Machine :** ordinateur portable Windows 11 avec GTX 1650 Ti Max-Q, .NET 8, Python 3.13, Chromium (Playwright)

## Résumé des gains mesurés

| Mesure | Avant | Après | Gain |
|---|---|---|---|
| Musée, rotonde immobile : images/s · appels de dessin | 24 ips · 1 936 | 57 ips · 898 | ×2,4 ips, −54 % appels |
| Musée, entrée dans une aile : images/s · p95 | 1 ips · 2 771 ms | 44 ips · 27,8 ms | gel supprimé |
| Musée, entrée dans une aile : appels de dessin | 1 717 | 424 | −75 % |
| Musée, devant une œuvre : images/s · p95 | 60 ips · 34,7 ms | 88 ips · 14,1 ms | p95 ÷ 2,5 |
| Page d'une œuvre, modèle 3D défilé hors écran : appels de dessin WebGL/s · CPU | 1 440 · 72 ms/s | 180 · 42 ms/s | −88 % · −42 % |
| Page d'une œuvre, mouvement réduit : appels de dessin/s · CPU | 1 237 · 47 ms/s | 0 · 0 ms/s | −100 % |
| C# : relevé CSV de 2 000 locataires, mémoire allouée | 134,4 Mo | 901 Ko | ÷ 153 |
| C# : temps de construction du CSV | 57,5 ms | 10,6 ms | ×5 |
| C# : appels au web service des soldes (200 locataires) | 200 | 1 | −99,5 % |
| JavaScript : requêtes HTTP pour exporter 500 soldes | 500 | 1 | −99,8 % |
| Python : appels HTTP + requêtes SQL pour 300 quittances | 300 + 300 | 1 + 1 | −99,7 % |

Seules des valeurs mesurées figurent ici : même machine, même entrée, avant puis après. Méthodes en fin de rapport.

## 1. Le musée (code du sujet national)

### Constats corrigés

| ID | Où | Ressource | Fréquence | Correction |
|---|---|---|---|---|
| GS-3D-03 | `src/components/three/ModelInspector.tsx:115` | GPU, CPU | chaque image | le modèle 3D d'une œuvre ne se dessine plus hors de l'écran ; en mouvement réduit, il ne se dessine que quand le visiteur le tourne |
| GS-3D-03 | `src/components/three/HolographicImage3D.tsx:161` | GPU, CPU | chaque image | le relief holographique s'arrête hors de l'écran |
| GS-JS-03 | `src/components/ExhibitInspector3D.tsx:48` | CPU (rendus React) | 7 fois/s | la vue 360° ne tourne seule que visible |
| GS-3D-06 | `src/three/GatedReflector.tsx` | GPU | chaque image | le sol miroir redessinait toute la scène à chaque image, de partout : seulement quand le sol est visible, une fois par plan |
| GS-3D-02 | `src/components/three/museum/GalleryScene.tsx:245` | CPU | chaque image | le parcours de toute la scène (≈ 5 % du CPU) ne tourne plus que pendant le chargement, puis deux fois par seconde |
| GS-3D-02 | `GalleryScene.tsx:90`, `MuseumScene.tsx:64` | CPU | chaque image | le tri des baies les plus proches ne tourne que quand le visiteur bouge, en place |
| GS-3D-01 | `GalleryScene.tsx:76` | RAM (GC) | chaque image | plus d'allocation dans la boucle de rendu : une entrée par baie, réutilisée |
| GS-3D-07 | `src/three/StaticBatch.tsx` | CPU, GPU | chaque image | 1 314 maillages statiques fusionnés par matériau : 1 936 → 898 appels de dessin dans la rotonde |
| GS-JS-10 | arbre 3D (`useNavSelect`) | CPU | au survol | survoler une œuvre re-rendait tout l'arbre 3D (≈ 290 textes) : chaque baie s'abonne à sa seule valeur |

### Détail du correctif du jour : le modèle 3D d'une œuvre

**Pourquoi ça gaspille.** La page `/expo/:id` montre l'œuvre en 3D en haut, l'histoire en dessous. Le `<Canvas>` de react-three-fiber dessine 60 images par seconde à une densité de pixels de 2, que le visiteur regarde le modèle ou lise le texte plus bas, et même en mouvement réduit, quand rien ne bouge.

**Correction** (`src/hooks/useOnScreen.ts`, `ModelInspector.tsx`) :
```diff
 export default function ModelInspector(props: ModelProps) {
   const reduced = useReducedMotion();
+  const [ref, onScreen] = useOnScreen<HTMLDivElement>();
+  const frameloop = !onScreen ? "never" : reduced ? "demand" : "always";
   return (
-    <div className="absolute inset-0">
-      <Canvas camera={…} dpr={[1, 2]} …>
+    <div ref={ref} className="absolute inset-0">
+      <Canvas frameloop={frameloop} camera={…} dpr={[1, 2]} …>
```
En mode « demand », OrbitControls demande une image à chaque mouvement, l'animation vers un point d'intérêt en demande jusqu'à l'arrivée, et les 30 premières images après le chargement sont dessinées pour que lumière et ombre s'installent. Même rendu à l'écran : rien ne change pour le visiteur qui regarde le modèle (67 → 68 ms CPU/s, 1 440 appels de dessin/s des deux côtés).

**Gain mesuré** (`/expo/webb-2022`, 1440×900 à DPR 2, médiane de 3 passages de 10 s, compteur de `drawElements`/`drawArrays` et `Performance.getMetrics`) :

| Scénario | Avant : appels/s · CPU | Après : appels/s · CPU |
|---|---|---|
| Modèle à l'écran | 1 438 · 67 ms/s | 1 440 · 68 ms/s |
| Défilé jusqu'au texte | 1 440 · 72 ms/s | **180 · 42 ms/s** (reste : le cosmos en fond) |
| Mouvement réduit | 1 237 · 47 ms/s | **0 · 0 ms/s** |

**Bonne pratique :** RGESN 2024, famille « Interface et expérience utilisateur » (limiter les animations et les traitements que l'utilisateur ne voit pas) ; Green IT, « 115 bonnes pratiques » : ne pas exécuter de traitement inutile côté client.

### Gains de fluidité du musée

Mesurés par `npm run perf -- high` (`scripts/perf-run.mjs`), parcours fixe dans un Chromium avec GPU, GTX 1650 Ti, 1920×1080, détails dans [`docs/PERF.md`](docs/PERF.md) :

| Phase | Avant ips / p95 / appels | Après ips / p95 / appels |
|---|---|---|
| Rotonde, immobile | 24 / 48,7 ms / 1 936 | 57 / 20,9 ms / 898 |
| Rotonde, en tournant | 20 / 69,4 ms / 2 249 | 28 / 34,6 ms / 939 |
| Entrée dans une aile | 1 / 2 771 ms / 1 717 | 44 / 27,8 ms / 424 |
| Devant une œuvre | 60 / 34,7 ms / 275 | 88 / 14,1 ms / 194 |
| Retour à la rotonde | 49 / 41,5 ms / 1 468 | 63 / 27,8 ms / 1 147 |

Les mêmes ips en moins de temps GPU par image : moins d'énergie par seconde de visite, et un musée qui reste fluide sur des machines plus modestes.

### Faux positifs (vérifiés, marqués `greenskill-ok` dans le code)

| ID | Où | Pourquoi c'est correct |
|---|---|---|
| GS-3D-01 | `MuseumScene.tsx:110` | une seule fois, à la première image (garde `started`) |
| GS-3D-01 | `GalleryScene.tsx:270` | une fois par changement stabilisé de la scène, pas par image |
| GS-3D-02 | `GalleryScene.tsx:245, 276, 316` | déjà conditionnés (chargement, mouvement, cache `??=`) |
| GS-3D-05 ×10 | `halo.ts`, `memoryMaterial.ts`, `CosmosCanvas.tsx`, `Wing.tsx`… | ressources partagées pour toute la visite ou vivant aussi longtemps que leur canvas ; libérées avec son contexte WebGL |
| GS-JS-03 | `MemoryMeter.tsx:23` | toutes les 5 s, et ne met l'état à jour que s'il change |
| GS-JS-04 | `routes/Timeline.tsx:133` | le gestionnaire sort aussitôt hors d'un glisser |
| GS-JS-07 | `ExhibitInspector3D.tsx:79` | visible dès l'arrivée, dimensionnée par son conteneur : `loading="lazy"` la retarderait |
| GS-JS-01 | `scripts/lib/gemini.mjs:21` | boucle de nouvel essai (une requête), pas une requête par élément |
| GS-JS-03 | `scripts/perf-run.mjs:126` | le banc de mesure simule une touche maintenue, exprès |
| GS-SQL-02, 04 | `src/defis/GreenSkillPage.tsx:17` | du texte qui décrit ces règles, aucune requête |
| GS-PY-05 | `scripts/greenskill-zip.py:27` | petits fichiers texte lus en entier pour normaliser les fins de ligne |

### Non corrigés, et pourquoi

| ID | Où | Raison |
|---|---|---|
| GS-3D-03 | `GalleryScene.tsx:405`, `MuseumScene.tsx:183` | le musée se parcourt en continu et ses souvenirs « s'effacent » avec une animation : un rendu à la demande casserait l'expérience. À la place : rendu des pièces visibles seulement (`culling.ts`), passes coûteuses conditionnées, qualité adaptative (`PerformanceMonitor`). Prochaine étape : `frameloop="demand"` quand le visiteur est immobile et qu'aucun souvenir ne s'anime |
| GS-3D-04 | `ModelInspector.tsx:115`, `HolographicImage3D.tsx:161` | DPR 2 sur un petit canvas, au premier plan de la page : choix de qualité. Ces canvas ne dessinent plus hors de l'écran |
| GS-AS-01 ×21 | `public/audio/*.mp3`, `public/hdr/*.hdr`, 7 `.glb` | déjà compressés (glb meshopt, textures WebP) et chargés à la demande ; prochaine étape possible : les HDR (1,4–1,6 Mo) en `.ktx2` ou en HDR 1k |
| GS-AS-04 | `dist/assets/events-*.js` (526 Ko) | le cœur de react-three-fiber, chargé seulement avec la première page 3D et mis en cache long (`vercel.json`) |

## 2. Les exemples métier (gestion locative)

Ils reprennent les deux exemples du sujet Salvia (concaténation de chaînes en boucle en C#, appels répétés à un web service dans une boucle), dans chaque langage. Chaque version « après » produit **exactement** la même sortie (vérifié par les tests et les bancs d'essai), et le scanner n'y trouve plus rien.

| Fichier | Constats | Correction | Mesure (avant → après) |
|---|---|---|---|
| `examples/csharp/LoyerCalculator/RentReport.cs` | GS-CS-01, 02, 03, 04 | `StringBuilder`, un appel groupé `GetBalancesAsync`, un `HttpClient` partagé, une seule énumération | mémoire 134,4 Mo → 901 Ko ; 57,5 → 10,6 ms ; 200 appels → 1 ; 1 601 → 7 ms avec 1 ms de latence simulée |
| `examples/js/balances.mjs` | GS-JS-01, 03 | un `fetch` groupé, `join` ; Server-Sent Events en pause quand l'onglet est caché au lieu d'un polling toutes les 500 ms | 500 requêtes → 1 ; 4 389 → 16 ms (2 ms de latence simulée, ≈ 8 ms réels sous Windows) |
| `examples/python/quittances.py` | GS-PY-01 à 05 | `Session` + un appel groupé, une requête `IN (…)`, `frozenset`, `"".join`, lecture ligne à ligne | 300 + 300 allers-retours → 1 + 1 ; 986 → 5,9 ms |
| `examples/php/quittances.php` | GS-PHP-01 à 04, GS-SQL-01 | une requête `IN (…)` + `FETCH_KEY_PAIR`, un appel groupé, `array_flip`/`isset`, `foreach` ; colonnes nommées | non mesuré (pas de PHP sur la machine) : N + 2 requêtes → 3, N appels HTTP → 1, par construction |
| `examples/sql/loyers.sql` | GS-SQL-01 à 04 | colonnes nommées, index sur les colonnes filtrées et jointes, colonne normalisée au lieu de `LOWER(…) LIKE '%…'`, intervalle au lieu de `YEAR(…)`, tirage par identifiant au lieu de `ORDER BY RAND()` | non mesuré (pas de base chargée) |

Reproduire : `dotnet test examples/csharp/LoyerCalculator.Tests` puis `dotnet run -c Release --project examples/csharp/LoyerCalculator` ; `node examples/js/bench-balances.mjs` ; `python examples/python/bench_quittances.py`.

## Comment cet audit est resté sobre

Le scanner (Python, bibliothèque standard, aucune dépendance) a lu les 197 fichiers sources du dépôt en une seconde environ. Claude n'a lu que les ±30 lignes autour de chaque candidat du code du musée, environ 1 000 lignes au lieu des 19 600 du projet. Les 26 constats vérifiés portent maintenant un commentaire `greenskill-ok` : le prochain audit ne relira que ce qui est nouveau. Le scanner est couvert par `tests/greenskill-scan.test.ts` (règles attendues sur chaque exemple, aucune sur les versions corrigées, marqueur `greenskill-ok`, durée).

## Méthodes de mesure

- **Musée, fluidité :** `npm run build`, `npx vite preview --port 4173`, `npm run perf -- high` ; Chromium avec le GPU dédié, parcours fixe, ips moyennes, p95 du temps d'image, appels de dessin d'une image entière (`docs/PERF.md`).
- **Page d'une œuvre :** sonde Playwright (`.perf-tmp/inspector-probe.mjs`, locale) : compteur des appels de dessin WebGL injecté avant le chargement, temps CPU du thread principal (`Performance.getMetrics` `TaskDuration`), 12 s de chargement puis 10 s de mesure, médiane de 3 passages.
- **C# :** `Stopwatch` + `GC.GetAllocatedBytesForCurrentThread`, Release, préchauffage JIT (`examples/csharp/LoyerCalculator/Program.cs`).
- **JavaScript, Python :** `scripts/bench_template/` de la skill (`performance.now`, `timeit`/`tracemalloc`), médiane de 5 passages, faux services comptant les appels.
