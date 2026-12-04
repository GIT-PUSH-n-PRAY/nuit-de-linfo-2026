# Rapport GreenSkill : Le Musée du Futur

Rapport produit par la skill [`greenskill-analyser`](.claude/skills/greenskill-analyser/) (défi Salvia Développement, Nuit de l'Info 2026) sur le code du sujet national, sur les exemples métier de [`examples/`](examples/), et sur quatre projets open source (section 3), avec le coût en tokens de chaque audit face au gain obtenu (section 4).

> **En bref.** GreenSkill Analyser est une skill pour Claude Code. Un scanner sans dépendance repère les gaspillages ; Claude confirme chaque cas en ne lisant que les lignes signalées, corrige par le plus petit diff, puis mesure.
> - **Sujet Salvia :** les deux gaspillages de l'exemple sont détectés et corrigés. Mémoire allouée : 134,4 Mo → 901 Ko. Appels au web service : 200 → 1.
> - **Open source :** l'export des produits de nopCommerce passe de 6 165 allers-retours à la base à 6. Le scanner lit ses 618 190 lignes en 17 s.
> - **Coût mesuré d'un audit :** sur nopCommerce, 318 344 tokens (0,25 $) avec la skill, contre 8 722 757 (1,88 $) sans, avec le même modèle et la même consigne.
> - **Notre musée 3D :** 24 → 57 images/s dans la rotonde, 1 936 → 898 appels de dessin.
> - **Preuves :** chaque chiffre a son journal brut, avec la commande pour le refaire, dans [`evidence/greenskill/`](evidence/greenskill/).

- **Date :** 4 décembre 2026 · **Périmètre :** le dépôt entier (`src/`, `scripts/`, `server/`, `examples/`, `public/`) · **Langages :** TypeScript/React/three.js, JavaScript, C#, Python, PHP, SQL, ressources web
- **Scan (skill v1.3.0) :** 197 fichiers, 19 838 lignes en 1,2 s → 59 candidats, plus 28 lignes déjà vérifiées et marquées `greenskill-ok` : 33 dans les exemples « avant » (voulus), 22 fichiers statiques lourds, 4 restants, détaillés plus bas ([sortie du scan](evidence/greenskill/scans/musee.txt))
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
| C# : temps de construction du CSV | 22,1 ms | 5,0 ms | ×4 |
| C# : appels au web service des soldes (200 locataires) | 200 | 1 | −99,5 % |
| JavaScript : requêtes HTTP pour exporter 500 soldes | 500 | 1 | −99,8 % |
| Python : appels HTTP + requêtes SQL pour 300 quittances | 300 + 300 | 1 + 1 | −99,7 % |
| nopCommerce (open source) : allers-retours à la base pour exporter 2 000 produits, cache vide (reproduction) | 6 165 | 6 | −99,9 % |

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
| GS-JS-11 | `scripts/fetch-ambientcg.mjs`, `scripts/perf-run.mjs` | trois conversions d'images locales dans un script ponctuel ; des passages de mesure qui ne doivent pas se chevaucher |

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
| `examples/csharp/LoyerCalculator/RentReport.cs` | GS-CS-01, 03, 04, 11 (l'appel par locataire, signalé par le scanner depuis la v1.3) | `StringBuilder`, un appel groupé `GetBalancesAsync`, un `HttpClient` partagé, une seule énumération | mémoire 134,4 Mo → 901 Ko ; 22,1 → 5,0 ms ; 200 appels → 1 ; 2 374 → 10 ms avec 1 ms de latence simulée par appel |
| `examples/js/balances.mjs` | GS-JS-01, 03 | un `fetch` groupé, `join` ; Server-Sent Events en pause quand l'onglet est caché au lieu d'un polling toutes les 500 ms | 500 requêtes → 1 ; 6 393 → 16 ms (2 ms de latence simulée par requête, davantage en réalité avec le minuteur de Windows) |
| `examples/python/quittances.py` | GS-PY-01 à 05 | `Session` + un appel groupé, une requête `IN (…)`, `frozenset`, `"".join`, lecture ligne à ligne | 300 + 300 allers-retours → 1 + 1 ; 960 → 6,3 ms |
| `examples/php/quittances.php` | GS-PHP-01 à 04, GS-SQL-01 | une requête `IN (…)` + `FETCH_KEY_PAIR`, un appel groupé, `array_flip`/`isset`, `foreach` ; colonnes nommées | non mesuré (pas de PHP sur la machine) : N + 2 requêtes → 3, N appels HTTP → 1, par construction |
| `examples/sql/loyers.sql` | GS-SQL-01 à 04 | colonnes nommées, index sur les colonnes filtrées et jointes, colonne normalisée au lieu de `LOWER(…) LIKE '%…'`, intervalle au lieu de `YEAR(…)`, tirage par identifiant au lieu de `ORDER BY RAND()` | non mesuré (pas de base chargée) |

Journaux de ces mesures : [`evidence/greenskill/benchmarks/`](evidence/greenskill/benchmarks/). Les durées varient avec la charge de la machine ; les compteurs (appels, allers-retours, octets alloués) sont exacts. Reproduire : `dotnet test examples/csharp/LoyerCalculator.Tests` puis `dotnet run -c Release --project examples/csharp/LoyerCalculator` ; `node examples/js/bench-balances.mjs` ; `python examples/python/bench_quittances.py`.

## 3. Projets open source

Le défi demande de montrer la skill sur des projets open source. Nous l'avons lancée, sans rien y préparer, sur quatre dépôts publics clonés tels quels (`git clone --depth 1`, versions du 4 décembre 2026), puis appliqué la méthode : confirmer chaque candidat dans son contexte, corriger, mesurer.

Sorties complètes des scans : [`evidence/greenskill/scans/`](evidence/greenskill/scans/).

| Projet | Langages | Taille scannée | Durée du scan | Candidats | Tokens lus par la skill (estimés) | Tokens pour tout lire |
|---|---|---|---|---|---|---|
| [nopCommerce](https://github.com/nopSolutions/nopCommerce) `59c20be` (e-commerce ASP.NET Core, GPL-3.0) | C#, JS, SQL | 4 820 fichiers, 618 190 lignes (tests exclus) | 17 s | 1 214 (281 « high ») | 172 500 (passe « high ») | 6 268 000 |
| [eShopOnWeb](https://github.com/dotnet-architecture/eShopOnWeb) `4da8212` (application de référence Microsoft, MIT) | C#, Razor | 265 fichiers, 9 442 lignes | 0,3 s | 22 | 16 100 | 78 800 |
| [jellyfin-web](https://github.com/jellyfin/jellyfin-web) `7a551eb` (lecteur multimédia, GPL-2.0) | JS/TS | 643 fichiers, 82 925 lignes | 2,7 s | 260 | 48 300 | 713 800 |
| [react-three-next](https://github.com/pmndrs/react-three-next) `bb29a61` (modèle Next.js + three.js, MIT) | React, three.js | 16 fichiers, 694 lignes | 0,03 s | 4 | 5 100 | 5 600 |

### nopCommerce : l'export des produits fait une requête par produit (CONFIRMÉ)

`src/Libraries/Nop.Services/ExportImport/ExportManager.cs` : pour **chaque** produit exporté, `GetCategoriesAsync` (l. 289), `GetManufacturersAsync` (l. 320) et `GetProductTagsAsync` (l. 376) interrogent la base pour les liens du produit, puis chaque catégorie, fabricant ou étiquette, et construisent « a;b;c; » avec `string +=`. Le scanner a signalé les `+=` (GS-CS-01, l. 297 à 391). C'est en lisant leur contexte (étape 4 de la skill : regarder au-delà du scanner) que Claude a trouvé le vrai problème : un N+1 (GS-CS-05) caché derrière des appels de service que le scanner ne reconnaissait pas. **Depuis la v1.3, le scanner le trouve seul :** la règle GS-CS-11 (un appel `await` qui reçoit l'élément de la boucle) signale `ExportManager.cs:296` (`GetCategoryByIdAsync`) et `:327` (`GetManufacturerByIdAsync`), et classe `ExportManager.cs` en tête des fichiers à ouvrir (27 candidats « high »).

**Correction proposée :** charger les liens de tous les produits exportés en une requête par type. nopCommerce a déjà `ICategoryService.GetProductCategoryIdsAsync(int[] productIds)` pour les catégories ; il faut la même méthode pour les fabricants et les étiquettes (`WHERE ProductId IN (...)`). Puis `StringBuilder`/`string.Join` en une passe.

**Mesure** sur une reproduction ([`examples/opensource/NopExportBench`](examples/opensource/NopExportBench/Program.cs)) : la même structure de boucles et la même sortie (vérifiée identique), avec un faux service qui compte les allers-retours à la base, 2 000 produits, cache vide (premier export après un redémarrage ou un vidage du cache) :

| Mesure | Avant | Après |
|---|---|---|
| Allers-retours à la base | 6 165 | 6 |
| Durée avec 1 ms simulée par aller-retour | 66 s | 0,08 s |
| Mémoire allouée (cache chaud) | 4,0 Mo | 2,6 Mo |
| Temps CPU (cache chaud) | 2,7 ms | 3,5 ms |

La durée est surestimée : sous Windows, `Task.Delay(1 ms)` attend environ 11 ms. Avec une vraie latence de 1 ms, ce serait de l'ordre de 6 s contre 6 ms. Le chiffre fiable est le nombre d'allers-retours. Le remplacement des `+=` seul ne gagne rien de mesurable en CPU : chaque produit n'a que 1 à 4 catégories. C'est le piège « petite boucle » de la fiche GS-CS-01, et la skill le dit au lieu de vanter un faux gain.

**Autres verdicts (extrait) :**

| ID | Où | Verdict |
|---|---|---|
| GS-CS-01 | `Orders/OrderProcessingService.cs:2134` (et 4 copies) | faux positif : construit un message d'erreur, seulement en cas d'échec |
| GS-CS-02 | `Data/DataProviders/BaseDataProvider.cs:344` | mal classé : pas un appel HTTP mais une suppression en base par entité dans une boucle (N+1, GS-CS-05) ; une suppression groupée `WHERE Id IN (...)` irait mieux |
| GS-CS-02 | `Web/Factories/ProductModelFactory.cs:1001` | faux positif : lecture d'un cache mémoire |
| GS-CS-07 | `Installation/InstallationLocalizationService.cs:156` | code froid : une fois, à l'installation |
| GS-CS-07 | `Messages/Tokenizer.cs:108, 110` | confirmé : deux `Regex` compilées (`RegexOptions.Compiled`) à chaque sujet et corps d'e-mail. Trouvé d'abord par l'audit sans skill (section 4) ; détecté depuis la v1.3 |
| GS-CS-08 | `Media/PictureService.cs:472, 571, 618`, `Orders/OrderProcessingService.cs:1700-1712` | confirmé : `.Wait()` / `.Result` bloquent un fil pendant l'écriture des miniatures et la prise de commande (sous un `Mutex`). Même origine, détecté depuis la v1.3 |

### eShopOnWeb : un `HttpClient` neuf à chaque sonde de santé (CONFIRMÉ, non mesuré)

`src/Web/HealthChecks/ApiHealthCheck.cs:24` et `HomePageHealthCheck.cs:25` : chaque vérification de santé, appelée à intervalle régulier par l'orchestrateur, crée un `HttpClient` jamais libéré (une connexion TCP et TLS neuve, et des sockets qui s'accumulent en `TIME_WAIT`, GS-CS-03), et télécharge tout le catalogue pour y chercher un nom de produit. Correction : `IHttpClientFactory` injecté, et un point de terminaison de santé léger. Non mesuré : il faudrait déployer l'application et son orchestrateur.

### jellyfin-web et react-three-next : la confirmation écarte les faux positifs

- jellyfin-web, `src/scripts/gamepadtokey.js:376`, `setInterval(runInputLoop, 20)` : **faux positif**. La boucle ne démarre que si une manette est branchée et la fenêtre active, et s'arrête sinon. 223 `+=` sur des chaînes (GS-JS-06, faible) construisent du HTML : V8 les optimise, gain négligeable, non corrigés.
- react-three-next, `src/templates/hooks/usePostprocess.jsx:6` : **confirmé**. La cible de rendu, la géométrie et le matériau du post-traitement ne sont jamais libérés (GS-3D-05) : chaque fois que le composant qui utilise le hook est démonté (une autre page, par exemple), ils restent en mémoire GPU. Correction : `useEffect(() => () => { renderTarget.dispose(); screen.geometry.dispose(); screen.material.dispose() }, [...])`. `Scene.jsx:11`, rendu continu (GS-3D-03) : voulu, les exemples tournent en permanence.
- Ce passage a aussi amélioré la skill : sur ces projets réels, deux faux positifs du scanner (une fonction de rendu d'une ligne dans du code sans point-virgule) et une avalanche de GS-SQL-03 dans les scripts de migration de nopCommerce (17 966 → 324) ont été corrigés. Le scan complet de nopCommerce prend aujourd'hui 17 à 19 s (89 s avant ces corrections).

## 4. Coût en tokens contre gain obtenu

**Coût d'un audit, mesuré.** Nous avons lancé le même audit avec et sans la skill : Claude Code sans interface (`claude -p`), Sonnet 5.5, la même consigne en français (« Réduis la consommation de ce code… ne modifie aucun fichier »), la même copie du dépôt, les mêmes outils en lecture seule. Seule différence : le dossier de la skill. Script : [`scripts/greenskill-ab.py`](scripts/greenskill-ab.py) ; transcriptions complètes et réponses : [`evidence/greenskill/ab/`](evidence/greenskill/ab/RESULTATS.md).

| Projet | Version | Tokens traités | Coût API | Durée | Problèmes listés |
|---|---|---|---|---|---|
| nopCommerce (618 190 lignes) | **avec la skill** | **318 344** | **0,25 $** | **2 min** | 18 |
| nopCommerce | sans | 8 722 757 | 1,88 $ | 7 min | 18 |
| eShopOnWeb (265 fichiers) | **avec la skill** | **334 266** | **0,17 $** | **51 s** | 12 |
| eShopOnWeb | sans | 503 975 | 0,41 $ | 66 s | 29 |

- **Sur un gros projet, la skill change d'échelle :** autant de problèmes listés pour 27 fois moins de tokens, 7,6 fois moins cher, 3,5 fois plus vite. Sans elle, le modèle a fait 82 tours et relu 8,5 millions de tokens de contexte.
- **Sur un petit projet, elle gagne en coût, pas en nombre de constats :** 2,5 fois moins cher, et les problèmes les plus coûteux sont trouvés des deux côtés. Le modèle seul liste plus de points secondaires.
- **La mesure a amélioré la skill.** Sur nopCommerce, l'audit sans skill a trouvé deux familles qu'elle avait manquées (`Regex` compilée à chaque appel, `.Result` / `.Wait()`). La v1.3 les détecte (GS-CS-07, GS-CS-08).
- **Limites :** une exécution par version (les réponses d'un modèle varient), et le premier essai, biaisé parce que le terminal refusait le scanner, est gardé dans les preuves.

**Ce que le scanner estime.** Le scanner l'estime lui-même à la fin de chaque scan (4 caractères par token, l'ordre de grandeur du tokenizer de Claude sur du code) : ce que coûte la lecture du contexte des candidats, plus les instructions (SKILL.md et les fiches utiles), face à la lecture de tout le dépôt. S'y ajoute ce que Claude écrit (diffs et rapport).

| Audit | Lu par la skill | Écrit (estimé) | Total | Sans scanner (tout lire) |
|---|---|---|---|---|
| Ce musée | 12 900 | ≈ 5 000 (rapport + diffs) | ≈ 18 000 | ≈ 197 000 |
| nopCommerce, passe « high » | 172 500 | ≈ 8 000 | ≈ 180 000 | ≈ 6 270 000 (plus que le contexte du modèle) |
| eShopOnWeb | 16 100 | ≈ 5 000 | ≈ 21 000 | ≈ 79 000 |

L'estimation ne compte que ce que la skill fait lire. Le total mesuré (plus haut) est plus élevé : chaque conversation Claude Code coûte déjà 21 623 tokens d'instructions et d'outils, et le contexte est relu à chaque tour. C'est le total mesuré qui fait foi. Le scanner divise le coût par 5 à 11 sur un projet moyen, et rend possible un projet comme nopCommerce, qu'aucun modèle ne peut lire en entier. Sur un tout petit projet (react-three-next, 16 fichiers), les instructions dominent : la skill coûte autant que tout lire, et un humain irait aussi vite.

**Gain.** L'audit se paie une fois, le gain revient à chaque exécution :

| Correction | Coût de l'audit | Gain mesuré | Fréquence |
|---|---|---|---|
| Musée, modèle 3D hors écran | ≈ 18 000 tokens (tout l'audit) | −1 260 appels de dessin et −30 ms de CPU par seconde | chaque seconde où un visiteur lit le texte d'une œuvre |
| Musée, mouvement réduit | (le même audit) | −1 237 appels de dessin et −47 ms de CPU par seconde | chaque seconde passée sur une œuvre |
| nopCommerce, export | 318 344 tokens, 0,25 $ (audit complet, mesuré) | −6 159 allers-retours à la base | chaque export à froid, dans chaque boutique |

**Rentabilité, en ordre de grandeur (estimation, pas une mesure).** Les estimations publiées de l'énergie d'inférence d'un grand modèle varient beaucoup selon le modèle et le matériel. Prenons une fourchette large de 0,1 à 1 Wh pour 1 000 tokens traités : l'audit du musée coûterait de 2 à 18 Wh. Côté gain, 30 ms de CPU par seconde, c'est 3 % d'un cœur. Pour un cœur de portable autour de 10 W, environ 0,3 W par visiteur, sans compter le GPU (non mesuré). L'audit serait remboursé après 7 à 60 heures de lecture cumulées sur les pages d'œuvres, soit quelques jours pour un site de musée fréquenté. Pour nopCommerce, utilisé par des dizaines de milliers de boutiques, un audit mesuré à 318 000 tokens (0,25 $) fait l'économie de 6 159 requêtes à chaque export à froid, dans chaque boutique qui met à jour.

D'où les règles de la skill : scanner d'abord, ne lire que le contexte, commencer par `--severity high` sur un gros projet, ne pas corriger le code froid ni les petites boucles (le gain ne paierait pas les tokens), et écrire « non mesuré » plutôt qu'un gain inventé.

## Comment cet audit est resté sobre

Le scanner (Python, bibliothèque standard, aucune dépendance) a lu les 197 fichiers sources du dépôt en une seconde environ. Claude n'a lu que les ±30 lignes autour de chaque candidat du code du musée, environ 1 000 lignes au lieu des 19 800 du projet. Les 28 constats vérifiés portent maintenant un commentaire `greenskill-ok` : le prochain audit ne relira que ce qui est nouveau. Le scanner est couvert par `tests/greenskill-scan.test.ts` (règles attendues sur chaque exemple, aucune sur les versions corrigées, marqueur `greenskill-ok`, durée).

## Méthodes de mesure

- **Musée, fluidité :** `npm run build`, `npx vite preview --port 4173`, `npm run perf -- high` ; Chromium avec le GPU dédié, parcours fixe, ips moyennes, p95 du temps d'image, appels de dessin d'une image entière (`docs/PERF.md`).
- **Page d'une œuvre :** sonde Playwright (`.perf-tmp/inspector-probe.mjs`, locale) : compteur des appels de dessin WebGL injecté avant le chargement, temps CPU du thread principal (`Performance.getMetrics` `TaskDuration`), 12 s de chargement puis 10 s de mesure, médiane de 3 passages.
- **C# :** `Stopwatch` + `GC.GetAllocatedBytesForCurrentThread`, Release, préchauffage JIT (`examples/csharp/LoyerCalculator/Program.cs`).
- **JavaScript, Python :** `scripts/bench_template/` de la skill (`performance.now`, `timeit`/`tracemalloc`), médiane de 5 passages, faux services comptant les appels.
