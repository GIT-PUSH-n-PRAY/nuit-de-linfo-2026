# GreenSkill Analyser

**Une skill pour Claude Code qui trouve le code qui gaspille, le corrige, et prouve le gain.**

Défi Salvia Développement « GreenSkill », Nuit de l'Info 2026, équipe GIT PUSH n PRAY. Licence MIT.
Vidéo, démo et preuves : <https://nuit-info-2026-mnemo.vercel.app/defi-greenskill>

## En 30 secondes

Vous demandez à Claude : « réduis la consommation de ce code ». La skill :

1. lance un scanner rapide (Python, sans dépendance) qui repère les gaspillages connus ;
2. fait lire à Claude seulement les lignes signalées, pas tout le projet ;
3. propose le plus petit correctif qui garde le même résultat ;
4. mesure avant et après, et écrit un rapport.

Exemple : le code du sujet Salvia.

```csharp
// Avant : un appel au web service par locataire, et tout le texte recopié à chaque tour
foreach (var t in tenants)
{
    var balance = await service.GetBalanceAsync(t.Id);
    csv += t.Id + ";" + t.Name + ";" + t.Lot + ";" + t.Rent + ";" + t.Charges + ";" + balance + "\n";
}

// Après : un seul appel pour tous les locataires, et un StringBuilder
var balances = await service.GetBalancesAsync(tenants.Select(t => t.Id).ToList());
var sb = new StringBuilder(32 + tenants.Count * 48);
foreach (var t in tenants)
    sb.Append(t.Id).Append(';').Append(t.Name).Append(';') /* … */ .Append(balances[t.Id]).Append('\n');
```

Mesuré, même sortie, 2 000 locataires : la mémoire allouée passe de **134,4 Mo à 901 Ko**. Pour 200 locataires, les appels au web service passent de **200 à 1**.

## Installer (1 minute)

1. Téléchargez [greenskill-analyser.zip](https://nuit-info-2026-mnemo.vercel.app/greenskill-analyser.zip) et dézippez-le dans le dossier `.claude/skills/` de votre projet :

   ```
   votre-projet/
   └── .claude/
       └── skills/
           └── greenskill-analyser/   ← ce dossier
   ```

   Ou bien dans `~/.claude/skills/` pour l'avoir dans tous vos projets.
2. C'est tout. Il faut seulement Python 3.8 ou plus récent, sans rien installer avec pip.

Pour vérifier : `python .claude/skills/greenskill-analyser/scripts/scan.py .` affiche les candidats du projet.

## L'utiliser

| Vous voulez… | Tapez dans Claude Code |
|---|---|
| un audit complet | « réduis la consommation de ce code », ou `/greenskill-analyser` |
| un dossier précis | `/greenskill-analyser src/Services` |
| une page web plus légère | « rends cette page plus légère » |
| une scène 3D plus fluide | « optimise les FPS de la scène 3D » |
| la même chose en anglais | « make this code greener » |

Claude montre chaque correctif avant de l'appliquer, et ne touche à rien d'autre.

## Ce que vous obtenez

1. Les problèmes confirmés, avec le fichier et la ligne. Les faux positifs sont écartés, avec la raison.
2. Les correctifs, un petit diff à la fois.
3. Les mesures avant/après, ou « non mesuré » : jamais un chiffre inventé.
4. Un rapport `GREENSKILL_REPORT.md`, avec le coût de l'audit en tokens.

Sortie réelle du scanner sur l'exemple du sujet :

```
GreenSkill scan v1.3.0: 4 files, 184 lines in 11.2 ms -> 4 candidates
[high  ] GS-CS-01 LoyerCalculator/RentReport.cs:16
          csv += t.Id + ";" + t.Name + ";" + t.Lot + ";" + t.Rent + ";" + t.Charges + ";" + balance + "\n";
[high  ] GS-CS-03 LoyerCalculator/RentReport.cs:31
          using var http = new HttpClient();
[high  ] GS-CS-11 LoyerCalculator/RentReport.cs:15  [per-item call GetBalanceAsync]
          var balance = await service.GetBalanceAsync(t.Id);
[medium] GS-CS-04 LoyerCalculator/RentReport.cs:24
          if (late.Count() > 0)
```

## L'intégrer dans votre équipe

**1. Versionnez-la avec le code.** Le dossier `.claude/skills/greenskill-analyser/` va dans le dépôt : toute l'équipe a la même version.

**2. Bloquez les nouveaux gaspillages en intégration continue.** Le scanner suffit, sans Claude ni clé d'API. Il renvoie une erreur s'il reste un problème de gravité « high » non vérifié.

GitHub Actions, fichier `.github/workflows/greenskill.yml` :

```yaml
name: GreenSkill
on: [pull_request]
jobs:
  scan:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: "3.12"
      - run: python .claude/skills/greenskill-analyser/scripts/scan.py src --fail-on high
```

GitLab CI, Azure DevOps, Jenkins : la même commande, `python .claude/skills/greenskill-analyser/scripts/scan.py src --fail-on high`.

**3. Avant chaque commit (facultatif).** Fichier `.git/hooks/pre-commit` :

```sh
#!/bin/sh
python .claude/skills/greenskill-analyser/scripts/scan.py src --fail-on high
```

**4. Un faux positif ?** Marquez la ligne une fois, avec la raison, sur la ligne du dessus :

```csharp
// greenskill-ok GS-CS-01: trois éléments au plus, chemin froid
```

Les scans suivants le comptent comme accepté et ne montrent que ce qui est nouveau. Le marqueur s'écrit aussi avec `#`, `--` ou `{/* */}` selon le langage.

## Lire un résultat

`[high  ] GS-CS-11 LoyerCalculator/RentReport.cs:15  [per-item call GetBalanceAsync]`

- **high, medium, low** : la gravité. Commencez par high.
- **GS-CS-11** : la règle. Sa fiche, dans `references/` (ici `patterns-csharp.md`), explique pourquoi c'est un gaspillage, et montre un mauvais et un bon exemple.
- **RentReport.cs:15** : le fichier et la ligne.
- **[…]** : une précision. Ici, l'appel est fait une fois par élément de la boucle.

Sur un gros projet, `--severity high` n'affiche que l'essentiel, et le scanner liste les fichiers par lesquels commencer. Le résultat complet est dans `greenskill-findings.json`.

## Les règles

| Langage | Règles | Ce qu'elles trouvent |
|---|---|---|
| C# / .NET | GS-CS-01 à 12 | `string +=` en boucle ; appel de web service ou requête en boucle (N+1), y compris un `await` par élément ; `new HttpClient()` par appel ; double énumération LINQ ; `IDisposable` sans `using` ; `Regex` recréée ou recompilée à chaque appel ; `.Result` / `.Wait()` ; table entière chargée avant de filtrer |
| JavaScript / TypeScript | GS-JS-01 à 11 | `fetch` ou `await` par élément dans une boucle ; lectures du DOM en boucle ; polling `setInterval` ; écouteurs `scroll`/`pointermove` sans `passive` ; import de bibliothèque entière ; `<img>` sans `loading` ni dimensions ; copie profonde par JSON |
| three.js / react-three-fiber | GS-3D-01 à 12 | allocation dans la boucle de rendu ; parcours ou tri de la scène à chaque image ; boucle de rendu qui ne s'arrête jamais ; pas de qualité adaptative ; ressources GPU jamais libérées |
| Python | GS-PY-01 à 06 | `str +=` en boucle ; `requests` en boucle ; requête SQL en boucle ; `in` sur une liste en boucle ; fichier lu en entier |
| PHP | GS-PHP-01 à 07 | requête SQL ou appel HTTP en boucle ; `count()` dans la condition d'un `for` ; `in_array` en boucle |
| SQL | GS-SQL-01 à 06 | `SELECT *` ; `LIKE '%…'` ou fonction sur une colonne filtrée ; colonne filtrée sans index ; `ORDER BY RAND()` |
| Ressources web | GS-AS-01 à 06 | fichiers lourds ou inutilisés ; pas de cache long ; gros bundles JavaScript |

Les règles marquées « manual » dans les fiches ne sont pas détectées par le scanner : Claude les vérifie dans les chemins chauds qu'il ouvre.

## Questions fréquentes

**Est-ce que ça modifie mon code tout seul ?** Non. Claude propose chaque correctif et attend votre accord.

**Combien coûte un audit ?** Le scanner est gratuit et local. L'audit par Claude a été mesuré avec le même modèle et la même consigne. Sur nopCommerce (618 000 lignes de C#), il a coûté 318 000 tokens et 0,25 $ avec la skill, contre 8,7 millions de tokens et 1,88 $ sans. Le détail est dans les [preuves](https://github.com/GIT-PUSH-n-PRAY/greenskill-analyser/tree/main/evidence/greenskill).

**Quels langages ?** C# / .NET, JavaScript / TypeScript (React, three.js), Python, PHP, SQL, et les ressources web (images, bundles).

**Et si le scanner se trompe ?** C'est prévu. Claude lit le contexte de chaque candidat et écarte les faux positifs en le disant. Exemple : sur jellyfin-web, une boucle de 20 ms qui ne tourne que lorsqu'une manette est branchée.

**Mon code part-il quelque part ?** Le scanner ne fait aucun appel réseau. L'audit passe par Claude Code, comme n'importe quelle session.

## Contenu du dossier

```
greenskill-analyser/
├── SKILL.md                 la méthode et les déclencheurs (lu par Claude)
├── README.md                ce fichier
├── LICENSE                  licence MIT
├── references/              une fiche par langage, et la méthode de mesure
├── scripts/scan.py          le scanner (Python 3, bibliothèque standard)
├── scripts/bench_template/  harnais de mesure pour C#, JavaScript et Python
└── templates/report.md      le modèle de GREENSKILL_REPORT.md
```

Exemples avant/après de gestion locative, tests, bancs d'essai et preuves : <https://github.com/GIT-PUSH-n-PRAY/greenskill-analyser>.
