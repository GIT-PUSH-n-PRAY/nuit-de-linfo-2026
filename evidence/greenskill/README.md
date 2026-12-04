# Preuves : GreenSkill Analyser

Chaque chiffre annoncé dans le [rapport](../../GREENSKILL_REPORT.md), sur la [page du défi](https://nuit-info-2026-mnemo.vercel.app/defi-greenskill) et dans la vidéo a ici sa preuve brute et la commande pour le refaire. Rien n'est estimé, sauf ce qui est écrit « estimation ».

Machine : portable Windows 11, GTX 1650 Ti Max-Q, .NET 8.0.428, Python 3.13.5, Node 22.17.1. Mesures du 4 décembre 2026, skill v1.3.0.

## En une minute

| Ce que nous affirmons | Preuve |
|---|---|
| Le scanner trouve les deux gaspillages du sujet Salvia : la concaténation en boucle et l'appel au web service par locataire | [scans/examples-csharp.txt](scans/examples-csharp.txt) |
| Corrigé, le relevé de 2 000 locataires alloue 901 Ko au lieu de 134,4 Mo, et 200 appels au web service deviennent 1, avec la même sortie | [benchmarks/csharp-loyers.txt](benchmarks/csharp-loyers.txt) |
| Sur nopCommerce (618 190 lignes de C#), le scan prend 17 s et désigne les fichiers à ouvrir d'abord | [scans/nopCommerce-high.txt](scans/nopCommerce-high.txt) |
| L'export des produits de nopCommerce fait 6 165 allers-retours à la base pour 2 000 produits ; corrigé, 6 | [benchmarks/nopcommerce-export.txt](benchmarks/nopcommerce-export.txt) |
| Un audit de nopCommerce avec la skill : 318 344 tokens et 0,25 $, contre 8 722 757 tokens et 1,88 $ sans (même modèle, même consigne) | [ab/RESULTATS.md](ab/RESULTATS.md) et les transcriptions complètes |
| Notre musée 3D : 24 → 57 images/s dans la rotonde, 1 936 → 898 appels de dessin | [docs/PERF.md](../../docs/PERF.md), [musee/](musee/) |

## 1. La skill trouve les gaspillages : sorties réelles du scanner

| Projet | Résultat | Preuve |
|---|---|---|
| Exemple C# du sujet (`examples/csharp`) | 4 fichiers en 11 ms → 4 candidats : GS-CS-01 (`csv +=`, l. 16), GS-CS-11 (`GetBalanceAsync(t.Id)` par locataire, l. 15), GS-CS-03 (`new HttpClient`, l. 31), GS-CS-04 (`Count() > 0`, l. 24) | [examples-csharp.txt](scans/examples-csharp.txt) |
| Tous les exemples « avant » (C#, JavaScript, Python, PHP, SQL) | 33 candidats, chacun attendu ; les versions corrigées n'en ont aucun (vérifié par `npm test`) | [examples.txt](scans/examples.txt), [tests/greenskill-scan.test.ts](../../tests/greenskill-scan.test.ts) |
| [nopCommerce](https://github.com/nopSolutions/nopCommerce), passe `--severity high` | 4 820 fichiers, 618 190 lignes en 17,3 s → 281 candidats ; `ExportManager.cs` en tête (27) | [nopCommerce-high.txt](scans/nopCommerce-high.txt) · [.json](scans/nopCommerce-high.json) |
| nopCommerce, toutes gravités | 1 214 candidats en 18,7 s | [nopCommerce-all.txt](scans/nopCommerce-all.txt) · [.json](scans/nopCommerce-all.json) |
| [eShopOnWeb](https://github.com/dotnet-architecture/eShopOnWeb) | 265 fichiers en 0,3 s → 22 candidats, dont le `new HttpClient` des sondes de santé | [eShopOnWeb.txt](scans/eShopOnWeb.txt) |
| [jellyfin-web](https://github.com/jellyfin/jellyfin-web) | 643 fichiers en 2,7 s → 260 candidats ; la boucle de la manette est un faux positif, écarté | [jellyfin-web.txt](scans/jellyfin-web.txt) |
| [react-three-next](https://github.com/pmndrs/react-three-next) | 16 fichiers → 4 candidats ; la cible de rendu jamais libérée est confirmée | [react-three-next.txt](scans/react-three-next.txt) |
| Ce dépôt | 197 fichiers, 19 838 lignes en 1,2 s ; 28 lignes déjà vérifiées et marquées `greenskill-ok` | [musee.txt](scans/musee.txt) |

Les projets open source sont clonés tels quels (`git clone --depth 1`), sans rien y préparer.

## 2. Chaque correction est mesurée : bancs d'essai

Chaque banc compare la version « avant » et la version corrigée sur la même entrée, et vérifie d'abord que **la sortie est identique** (première ligne de chaque journal : `identical output: True`).

| Mesure | Avant | Après | Journal | Refaire |
|---|---|---|---|---|
| C# : mémoire allouée pour le relevé de 2 000 locataires | 134,4 Mo | 901 Ko | [csharp-loyers.txt](benchmarks/csharp-loyers.txt) | `dotnet test examples/csharp/LoyerCalculator.Tests` puis `dotnet run -c Release --project examples/csharp/LoyerCalculator` |
| C# : appels au web service, 200 locataires | 200 | 1 | idem | idem |
| JavaScript : requêtes HTTP pour exporter 500 soldes | 500 | 1 | [js-balances.txt](benchmarks/js-balances.txt) | `node examples/js/bench-balances.mjs` |
| Python : appels HTTP + requêtes SQL, 300 quittances | 300 + 300 | 1 + 1 | [python-quittances.txt](benchmarks/python-quittances.txt) | `python examples/python/bench_quittances.py` |
| nopCommerce : allers-retours à la base pour exporter 2 000 produits, cache vide (reproduction) | 6 165 | 6 | [nopcommerce-export.txt](benchmarks/nopcommerce-export.txt) | `dotnet run -c Release --project examples/opensource/NopExportBench` |

Les durées (en ms) des journaux varient avec la charge de la machine. Les compteurs (appels, allers-retours, octets alloués) sont exacts et ne varient pas : ce sont eux que nous mettons en avant.

## 3. Le musée 3D (le code du sujet national)

| Mesure | Avant | Après | Preuve | Refaire |
|---|---|---|---|---|
| Rotonde immobile : images/s · p95 · appels de dessin | 24 · 48,7 ms · 1 936 | 57 · 20,9 ms · 898 | [docs/PERF.md](../../docs/PERF.md), [perf-run-rotonde-apres.json](musee/perf-run-rotonde-apres.json) | `npm run build`, `npx vite preview --port 4173`, `npm run perf -- high` |
| Entrée dans une aile : images/s · p95 | 1 · 2 771 ms | 44 · 27,8 ms | idem | idem |
| Page d'une œuvre, modèle 3D défilé hors écran : appels de dessin/s · CPU | 1 440 · 72 ms/s | 180 · 42 ms/s | [avant](musee/page-oeuvre-avant.json), [après](musee/page-oeuvre-apres.json) | `node evidence/greenskill/musee/page-oeuvre-sonde.mjs apres` (aperçu lancé) |
| Page d'une œuvre, mouvement réduit : appels de dessin/s · CPU | 1 237 · 47 ms/s | 0 · 0 | idem | idem |

## 4. Ce que coûte un audit : mesuré, pas estimé

Claude Code lancé sans interface (`claude -p`), Sonnet 5.5, même consigne en français, même copie du dépôt, lecture seule. Seule différence : la skill présente ou non. Script : [scripts/greenskill-ab.py](../../scripts/greenskill-ab.py).

| Projet | Version | Tokens traités | Coût API | Durée | Problèmes listés |
|---|---|---|---|---|---|
| nopCommerce | **avec la skill** | **318 344** | **0,25 $** | **2 min** | 18 |
| nopCommerce | sans | 8 722 757 | 1,88 $ | 7 min | 18 |
| eShopOnWeb | **avec la skill** | **334 266** | **0,17 $** | **51 s** | 12 |
| eShopOnWeb | sans | 503 975 | 0,41 $ | 66 s | 29 |

Le détail, la lecture honnête des résultats et la réponse complète de chaque audit : [ab/RESULTATS.md](ab/RESULTATS.md). Les transcriptions brutes (`ab/*.jsonl`) contiennent chaque appel d'outil et chaque réponse du modèle.

## 5. Ce que la mesure nous a appris

- **Le premier essai était biaisé contre nous, nous l'avons gardé.** Le terminal refusait la commande du scanner, et la skill a travaillé sans lui. Le résultat est plus cher que sans skill : [ab/v1-scanner-blocked/](ab/v1-scanner-blocked/). Nous avons corrigé le protocole, pas le résultat.
- **Le modèle seul a trouvé dans nopCommerce des problèmes que la skill avait manqués.** Deux familles : une `Regex` compilée à chaque appel (`Tokenizer.cs:108`), et `.Result` / `.Wait()` qui bloquent un fil (`PictureService.cs:472`, `OrderProcessingService.cs:1700`). La v1.3 les détecte désormais (règles GS-CS-07 et GS-CS-08). Ils figurent dans [nopCommerce-all.txt](scans/nopCommerce-all.txt).
- **Sur un petit projet, la skill gagne en coût, pas en nombre de constats.** Sur eShopOnWeb, le modèle seul liste plus de points secondaires (index, `AsNoTracking`, journaux). Les problèmes les plus coûteux sont trouvés des deux côtés.

## 6. Ce que nous ne prétendons pas

- Les correctifs PHP et SQL des exemples ne sont pas mesurés : pas de PHP ni de base chargée sur la machine. Le gain est vrai par construction (N requêtes deviennent 1), mais il n'est pas mesuré, et c'est écrit ainsi.
- Le `HttpClient` d'eShopOnWeb est confirmé en lisant le code, pas mesuré : il faudrait déployer l'application.
- L'énergie (en Wh) dans le rapport est une estimation, avec une fourchette large. Elle est marquée comme telle.
- Chaque audit A/B n'a été lancé qu'une fois. Les réponses d'un modèle varient d'une exécution à l'autre. L'écart sur nopCommerce (27 fois moins de tokens) dépasse de loin cette variation ; celui d'eShopOnWeb (1,5 fois) beaucoup moins.

## Tout refaire

```sh
# le scanner, sur ce dépôt et sur les exemples
python .claude/skills/greenskill-analyser/scripts/scan.py .
python .claude/skills/greenskill-analyser/scripts/scan.py examples/csharp

# les tests du scanner (règles attendues, versions corrigées propres, zip à jour)
npm test

# les bancs d'essai
dotnet test examples/csharp/LoyerCalculator.Tests
dotnet run -c Release --project examples/csharp/LoyerCalculator
node examples/js/bench-balances.mjs
python examples/python/bench_quittances.py
dotnet run -c Release --project examples/opensource/NopExportBench

# un projet open source
git clone --depth 1 https://github.com/nopSolutions/nopCommerce
python .claude/skills/greenskill-analyser/scripts/scan.py nopCommerce --severity high

# l'audit A/B (Claude Code installé, environ 2 $ pour les deux versions)
python scripts/greenskill-ab.py nopCommerce --work ab --model sonnet --budget 5
```
