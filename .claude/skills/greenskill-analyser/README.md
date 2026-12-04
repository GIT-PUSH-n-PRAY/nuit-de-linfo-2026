# GreenSkill Analyser

Une skill Claude d'**éco-conception du code** : elle repère les structures qui gaspillent du processeur, de la mémoire, des entrées-sorties ou du réseau, les corrige par le plus petit changement qui garde le même comportement, puis **mesure le gain**.

Défi Salvia Développement « GreenSkill », Nuit de l'Info 2026, équipe GIT PUSH n PRAY. Présentation : <https://nuit-info-2026-mnemo.vercel.app/defi-greenskill>.

## Installer (une étape)

Copier ce dossier `greenskill-analyser/` dans :
- `.claude/skills/` d'un projet (la skill sert à toute l'équipe, versionnée avec le code), ou
- `~/.claude/skills/` (pour tous vos projets).

Prérequis : Python 3.8 ou plus récent. Le scanner n'utilise que la bibliothèque standard, il n'y a rien à installer.

## Lancer

- **Automatiquement** : demander à Claude Code, en français ou en anglais, « réduis la consommation de ce code », « rends cette page plus légère », « optimise les FPS de la scène 3D », « fais un audit d'éco-conception », « make this greener »… La description de la skill contient ces déclencheurs.
- **Explicitement** : `/greenskill-analyser [chemin]`. Sans chemin, la skill prend les fichiers modifiés sur la branche, sinon `src/`.
- **Le scanner seul** (CI, pre-commit) : `python scripts/scan.py <chemin> --out greenskill-findings.json`.

## Comment elle travaille

1. **Scan** (`scripts/scan.py`) : un détecteur déterministe et rapide. Le lexer ignore les commentaires et suit la portée des boucles (accolades pour C#, JS/TS et PHP, l'arbre `ast` pour Python), la boucle de rendu (`useFrame`, `setAnimationLoop`) et le SQL dans les chaînes. Sortie : `greenskill-findings.json` (id, fichier, ligne, gravité, ressource).
2. **Confirmation** : Claude ne lit que les ±30 lignes autour de chaque candidat et le classe confirmé, faux positif ou à mesurer, à l'aide de la fiche du langage (`references/`). Chaque fiche donne pourquoi ça gaspille, un mauvais et un bon exemple, comment le détecter, les pièges à faux positifs, et la bonne pratique Green IT / RGESN correspondante.
3. **Correction** : le plus petit diff, proposé avant d'être appliqué, puis tests, typage et lint.
4. **Mesure** avant/après (`references/measuring.md`, harnais prêts dans `scripts/bench_template/` pour C#, JavaScript et Python). Aucun chiffre inventé : sans mesure, le rapport écrit « non mesuré ».
5. **Rapport** `GREENSKILL_REPORT.md` (`templates/report.md`).

Un faux positif vérifié se marque `// greenskill-ok GS-XX-NN: raison` (ou `#`, `--`, `{/* */}`) sur la ligne au-dessus : les scans suivants le comptent comme accepté et ne montrent que ce qui est nouveau.

## Règles

| Langage | Règles | Exemples |
|---|---|---|
| C# / .NET | GS-CS-01 à 10 | `string +=` en boucle → `StringBuilder` ; appel de web service ou requête EF Core dans une boucle → lot ; `new HttpClient()` par appel ; double énumération LINQ ; `IDisposable` sans `using` ; `Regex` recréée en boucle |
| JavaScript / TypeScript | GS-JS-01 à 10 | `fetch` en boucle ; lectures du DOM en boucle ; polling `setInterval` ; écouteurs `scroll`/`pointermove` sans `passive`/throttle ; import de bibliothèque entière ; `<img>` sans `loading`/dimensions ; copie profonde par JSON |
| three.js / react-three-fiber | GS-3D-01 à 12 | allocation dans la boucle de rendu ; parcours ou tri de la scène à chaque image ; boucle de rendu qui ne s'arrête jamais ; pas de qualité adaptative ; ressources GPU sans `dispose()` |
| Python | GS-PY-01 à 06 | `str +=` en boucle ; `requests` en boucle ; requête SQL en boucle (N+1) ; `in` sur une liste en boucle ; fichier lu en entier |
| PHP | GS-PHP-01 à 07 | requête SQL ou appel HTTP en boucle ; `count()` dans la condition d'un `for` ; `in_array` en boucle |
| SQL | GS-SQL-01 à 06 | `SELECT *` ; `LIKE '%…'` ou fonction sur une colonne filtrée ; colonne filtrée ou jointe sans index ; `ORDER BY RAND()` |
| Ressources web | GS-AS-01 à 06 | fichiers statiques lourds ou inutilisés ; pas de cache long ; gros bundles JS |

Les règles « manual » des fiches ne sont pas détectées par le scanner : Claude les vérifie dans les chemins chauds qu'il ouvre.

## Une skill sobre elle-même

- Chaque scan finit par une estimation du coût de l'audit en tokens (contexte des candidats + instructions) face à la lecture de tout le dépôt : sur ce musée, environ 13 000 contre 197 000 ; sur nopCommerce (641 000 lignes), 22 000 en passe `--severity high` contre 6,5 millions.

- Le scanner tourne avant le modèle : le dépôt du musée entier (≈ 200 fichiers, 19 600 lignes) en une seconde environ, sans dépendance.
- Le modèle ne lit que les lignes signalées (≈ 30 par candidat), jamais le dépôt entier : moins de tokens, donc moins de calcul.
- Les corrections sont adaptatives quand la qualité visible est en jeu (une scène 3D baisse sa résolution seulement si l'appareil peine), pour ne pas dégrader l'expérience des appareils capables.

## Contenu

```
greenskill-analyser/
├── SKILL.md                 déclencheurs + méthode (lu par Claude)
├── README.md                ce fichier
├── references/              une fiche par langage + la méthode de mesure
├── scripts/scan.py          le détecteur (Python 3, bibliothèque standard)
├── scripts/bench_template/  harnais de mesure C#, JavaScript, Python
└── templates/report.md      modèle de GREENSKILL_REPORT.md
```

Exemples métier (gestion locative) avant/après, avec tests et bancs d'essai : dossier `examples/` du dépôt <https://github.com/GIT-PUSH-n-PRAY/nuit-de-linfo-2026>.
