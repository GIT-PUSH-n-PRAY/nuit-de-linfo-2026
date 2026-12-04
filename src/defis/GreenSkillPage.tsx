// Défi Salvia Développement « GreenSkill » : the page that presents the eco-design skill to the jury.
// Plain HTML on purpose (no canvas, no script-driven media): the page practises what the skill checks.
// The demo video loads nothing but its small poster until the visitor presses Play (preload="none").
import { useEffect } from "react";

// The skill's own public repository: the solution submitted for the défi (skill, examples, tests, evidence, report).
const REPO = "https://github.com/GIT-PUSH-n-PRAY/greenskill-analyser";
const SKILL = `${REPO}/tree/main/.claude/skills/greenskill-analyser`;
const README = `${REPO}#readme`;
const REPORT = `${REPO}/blob/main/GREENSKILL_REPORT.md`;
const EXAMPLES = `${REPO}/tree/main/examples`;
const EVIDENCE = `${REPO}/tree/main/evidence/greenskill`;
const EV = `${REPO}/blob/main/evidence/greenskill`;
const LICENSE = `${REPO}/blob/main/LICENSE`;
const VIDEO = "/greenskill/greenskill-demo.mp4";

const RULES: { lang: string; ids: string; what: string }[] = [
  { lang: "C# / .NET", ids: "GS-CS-01 à 12", what: "concaténation de chaînes en boucle (StringBuilder), appel de web service ou requête dans une boucle, y compris un await par élément (N+1), new HttpClient à chaque appel, double énumération LINQ, IDisposable sans using, Regex recréée ou recompilée à chaque appel, .Result / .Wait(), table entière chargée avant de filtrer" },
  { lang: "JavaScript / TypeScript", ids: "GS-JS-01 à 11", what: "fetch ou await par élément dans une boucle, lecture du DOM ou de la mise en page en boucle, polling par setInterval, écouteurs scroll/pointermove sans passive ni throttle, import de bibliothèque entière, images sans lazy ni dimensions" },
  { lang: "three.js / react-three-fiber", ids: "GS-3D-01 à 12", what: "allocation dans la boucle de rendu, parcours ou tri de la scène à chaque image, boucle de rendu qui ne s'arrête jamais, pas de qualité adaptative, ressources GPU jamais libérées" },
  { lang: "Python", ids: "GS-PY-01 à 06", what: "str += en boucle, requests dans une boucle, requête SQL dans une boucle (N+1), recherche dans une liste en boucle, fichier lu en entier" },
  { lang: "PHP", ids: "GS-PHP-01 à 07", what: "requête SQL ou appel HTTP dans une boucle, count() dans la condition d'un for, in_array en boucle" },
  // greenskill-ok: this line describes SQL patterns, it runs none
  { lang: "SQL", ids: "GS-SQL-01 à 06", what: "SELECT *, filtre qui ne peut pas utiliser d'index (LIKE '%…', fonction sur une colonne), colonne filtrée sans index, ORDER BY RAND()" },
  { lang: "Ressources web", ids: "GS-AS-01 à 06", what: "fichiers statiques trop lourds ou inutilisés, pas de cache long, gros bundles JavaScript" },
];

const GAINS: { what: string; before: string; after: string; proof: string }[] = [
  { what: "C# : relevé CSV de 2 000 locataires, mémoire allouée", before: "134,4 Mo", after: "901 Ko (÷ 153)", proof: `${EV}/benchmarks/csharp-loyers.txt` },
  { what: "C# : appels au web service des soldes (200 locataires)", before: "200", after: "1", proof: `${EV}/benchmarks/csharp-loyers.txt` },
  { what: "JavaScript : requêtes HTTP pour exporter 500 soldes", before: "500", after: "1", proof: `${EV}/benchmarks/js-balances.txt` },
  { what: "Python : appels HTTP + requêtes SQL pour 300 quittances", before: "300 + 300", after: "1 + 1", proof: `${EV}/benchmarks/python-quittances.txt` },
  { what: "nopCommerce (open source) : allers-retours à la base pour exporter 2 000 produits, cache vide (reproduction)", before: "6 165", after: "6", proof: `${EV}/benchmarks/nopcommerce-export.txt` },
  { what: "Musée : rotonde, images par seconde (GTX 1650 Ti)", before: "24 ips", after: "57 ips", proof: `${REPO}/blob/main/docs/PERF.md` },
  { what: "Musée : appels de dessin en entrant dans une aile", before: "1 717", after: "424", proof: `${REPO}/blob/main/docs/PERF.md` },
  { what: "Musée : page d'une œuvre, modèle 3D hors de l'écran (appels de dessin WebGL par seconde)", before: "1 440", after: "180", proof: `${EVIDENCE}/musee` },
  { what: "Musée : page d'une œuvre en mouvement réduit (appels de dessin par seconde)", before: "1 237", after: "0", proof: `${EVIDENCE}/musee` },
];

const AB: { project: string; arm: string; tokens: string; cost: string; time: string; found: string; skill?: boolean }[] = [
  { project: "nopCommerce (618 000 lignes)", arm: "avec la skill", tokens: "318 344", cost: "0,25 $", time: "2 min", found: "18", skill: true },
  { project: "nopCommerce (618 000 lignes)", arm: "sans", tokens: "8 722 757", cost: "1,88 $", time: "7 min", found: "18" },
  { project: "eShopOnWeb (265 fichiers)", arm: "avec la skill", tokens: "334 266", cost: "0,17 $", time: "51 s", found: "12", skill: true },
  { project: "eShopOnWeb (265 fichiers)", arm: "sans", tokens: "503 975", cost: "0,41 $", time: "66 s", found: "29" },
];

const PROOFS: { label: string; href: string; what: string }[] = [
  { label: "Sorties réelles du scanner", href: `${EVIDENCE}/scans`, what: "exemples, ce dépôt, nopCommerce, eShopOnWeb, jellyfin-web, react-three-next (texte et JSON)" },
  { label: "Journaux des bancs d'essai", href: `${EVIDENCE}/benchmarks`, what: "C#, JavaScript, Python, nopCommerce : même sortie avant et après, puis la mesure" },
  { label: "Audits avec et sans la skill", href: `${EV}/ab/RESULTATS.md`, what: "tokens, coût, durée, et la réponse complète de chaque audit ; transcriptions brutes" },
  { label: "Mesures du musée 3D", href: `${REPO}/blob/main/docs/PERF.md`, what: "images par seconde, p95, appels de dessin, phase par phase" },
  { label: "Tests du scanner", href: `${REPO}/blob/main/tests/test_scan.py`, what: "règles attendues sur chaque exemple, versions corrigées sans candidat, règles v1.3 (python -m unittest)" },
];

const pill = "inline-block rounded-full px-4 py-2 font-semibold shadow-[inset_0_0_0_1px_var(--color-line)]";

export function GreenSkillPage() {
  useEffect(() => {
    const previous = document.title;
    document.title = "GreenSkill, l'éco-conception du code – Le Musée du Futur";
    return () => {
      document.title = previous;
    };
  }, []);

  return (
    <div className="mx-auto max-w-3xl px-4 pb-16 pt-24">
      <p className="text-sm font-semibold uppercase tracking-wider text-muted">Défi Salvia Développement · Nuit de l'Info 2026</p>
      <h1 className="mt-2 text-4xl font-extrabold sm:text-5xl">GreenSkill Analyser</h1>
      <p className="mt-4 text-lg">
        Une compétence (« skill ») pour Claude qui repère le code qui gaspille du processeur, de la mémoire, des entrées-sorties ou
        du réseau, le corrige par le plus petit changement possible, puis <strong>mesure le gain</strong>. Nous l'avons appliquée au
        code de ce musée, à quatre projets open source et à des exemples métier de gestion locative en C#, JavaScript, Python, PHP et SQL.
        Chaque chiffre de cette page a sa preuve brute.
      </p>
      <ul className="mt-6 flex flex-wrap gap-3">
        <li>
          <a className="inline-block rounded-full bg-ink px-4 py-2 font-semibold text-void" href="/greenskill-analyser.zip" download>
            Télécharger la skill (.zip, 44 Ko)
          </a>
        </li>
        <li>
          <a className={pill} href={REPO}>
            Le dépôt GitHub
          </a>
        </li>
        <li>
          <a className={pill} href={README}>
            Le guide (README)
          </a>
        </li>
        <li>
          <a className={pill} href={REPORT}>
            Le rapport d'audit
          </a>
        </li>
        <li>
          <a className={pill} href={EVIDENCE}>
            Les preuves
          </a>
        </li>
      </ul>

      <section aria-labelledby="gs-video" className="mt-12">
        <h2 id="gs-video" className="text-2xl font-bold">La démonstration en 2 minutes 47</h2>
        <video
          className="mt-4 aspect-video w-full rounded-lg bg-void shadow-[inset_0_0_0_1px_var(--color-line)]"
          controls
          preload="none"
          poster="/greenskill/greenskill-demo.webp"
          width={1280}
          height={720}
        >
          <source src={VIDEO} type="video/mp4" />
          <track kind="captions" src="/greenskill/greenskill-demo.vtt" srcLang="fr" label="Français" default />
        </video>
        <p className="mt-2 text-sm text-muted">
          Voix et sous-titres en français. <a className="underline" href={VIDEO} download>Télécharger la vidéo (MP4)</a>.
        </p>
      </section>

      <section aria-labelledby="gs-utiliser" className="mt-12">
        <h2 id="gs-utiliser" className="text-2xl font-bold">L'intégrer en 3 étapes</h2>
        <ol className="mt-4 list-decimal space-y-4 pl-6">
          <li>
            <strong>Installer.</strong> Copier le dossier{" "}
            <a className="underline" href={SKILL}>
              <code>greenskill-analyser</code>
            </a>{" "}
            du dépôt (ou décompresser le .zip) dans <code>.claude/skills/</code> du projet, pour toute l'équipe, ou dans{" "}
            <code>~/.claude/skills/</code> pour tous vos projets. Python 3 suffit : aucune dépendance à installer.
          </li>
          <li>
            <strong>Demander.</strong> Dans Claude Code : <em>« réduis la consommation de ce code »</em>,{" "}
            <em>« rends cette page plus légère »</em> ou <em>« optimise les FPS »</em>. La skill se déclenche toute seule. Ou
            explicitement : <code>/greenskill-analyser src/</code>. Claude montre chaque correctif avant de l'appliquer.
          </li>
          <li>
            <strong>Garder le code sobre.</strong> En intégration continue (GitHub Actions, GitLab, Azure DevOps), sans Claude ni clé
            d'API, le scanner bloque les nouveaux gaspillages :
            <pre tabIndex={0} className="mt-2 overflow-x-auto rounded-md bg-void p-3 text-sm shadow-[inset_0_0_0_1px_var(--color-line)]">
              <code>python .claude/skills/greenskill-analyser/scripts/scan.py src --fail-on high</code>
            </pre>
            Le fichier de CI prêt à copier est dans le <a className="underline" href={README}>guide</a>.
          </li>
        </ol>
      </section>

      <section aria-labelledby="gs-methode" className="mt-12">
        <h2 id="gs-methode" className="text-2xl font-bold">Comment elle travaille</h2>
        <ol className="mt-4 list-decimal space-y-3 pl-6">
          <li>
            <strong>Un scanner d'abord.</strong> Un script Python (bibliothèque standard seulement) parcourt le projet et signale les
            candidats : le musée entier (197 fichiers, 19 800 lignes) en à peu près une seconde, nopCommerce (618 000 lignes) en 17 s.
          </li>
          <li>
            <strong>Claude confirme dans le contexte.</strong> Il ne lit que les lignes signalées, et classe chaque candidat :
            confirmé, faux positif ou à mesurer, à l'aide d'une fiche par langage (pourquoi ça gaspille, mauvais et bon exemple,
            pièges à faux positifs, bonne pratique Green IT ou RGESN correspondante).
          </li>
          <li>
            <strong>Le plus petit correctif</strong> qui garde le même comportement, puis les tests, le typage et le lint.
          </li>
          <li>
            <strong>Des chiffres mesurés, jamais inventés</strong> : micro-benchmarks, allocations, nombre de requêtes, images par
            seconde, appels de dessin. Sans mesure, le rapport l'écrit.
          </li>
          <li>
            <strong>Un rapport</strong> <code>GREENSKILL_REPORT.md</code> pour l'équipe. Un faux positif vérifié se marque d'un
            commentaire <code>greenskill-ok</code> : le scan suivant ne montre que ce qui est nouveau.
          </li>
        </ol>
      </section>

      <section aria-labelledby="gs-gains" className="mt-12">
        <h2 id="gs-gains" className="text-2xl font-bold">Gains mesurés</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Mesures avant et après correction, sur la même machine, avec le lien vers chaque preuve</caption>
            <thead>
              <tr className="border-b border-line">
                <th scope="col" className="py-2 pr-4">Mesure</th>
                <th scope="col" className="py-2 pr-4">Avant</th>
                <th scope="col" className="py-2 pr-4">Après</th>
                <th scope="col" className="py-2">Preuve</th>
              </tr>
            </thead>
            <tbody>
              {GAINS.map((g) => (
                <tr key={g.what} className="border-b border-line">
                  <th scope="row" className="py-2 pr-4 font-normal">{g.what}</th>
                  <td className="py-2 pr-4">{g.before}</td>
                  <td className="py-2 pr-4 font-semibold">{g.after}</td>
                  <td className="py-2">
                    <a className="underline" href={g.proof}>
                      journal
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-sm text-muted">
          Chaque banc vérifie d'abord que la sortie est identique avant et après. Méthode, machine et détail de chaque correction dans
          le <a className="underline" href={REPORT}>rapport</a> ; les exemples « avant / après » sont dans{" "}
          <a className="underline" href={EXAMPLES}>examples/</a>.
        </p>
      </section>

      <section aria-labelledby="gs-oss" className="mt-12">
        <h2 id="gs-oss" className="text-2xl font-bold">Sur des projets open source</h2>
        <p className="mt-4">
          Lancée telle quelle sur quatre dépôts publics, la skill a trouvé et confirmé de vrais gaspillages, et écarté ses propres faux
          positifs :
        </p>
        <ul className="mt-4 list-disc space-y-2 pl-6">
          <li>
            <strong>nopCommerce</strong> (e-commerce C#, 618 000 lignes, scanné en 17 s) : l'export des produits interroge la base pour
            chaque catégorie de chaque produit. Un chargement groupé fait passer de 6 165 à 6 allers-retours pour 2 000 produits. Depuis
            la v1.3, le scanner signale ce N+1 lui-même.
          </li>
          <li>
            <strong>eShopOnWeb</strong> (application de référence Microsoft) : chaque sonde de santé crée un <code>HttpClient</code> neuf
            et télécharge tout le catalogue.
          </li>
          <li>
            <strong>react-three-next</strong> (modèle three.js) : la cible de rendu du post-traitement n'est jamais libérée.
          </li>
          <li>
            <strong>jellyfin-web</strong> : la boucle de 20 ms de la manette, signalée, est écartée après lecture : elle ne tourne que manette
            branchée.
          </li>
        </ul>
      </section>

      <section aria-labelledby="gs-tokens" className="mt-12">
        <h2 id="gs-tokens" className="text-2xl font-bold">Coût en tokens contre gain : mesuré</h2>
        <p className="mt-4">
          Nous avons lancé le même audit avec et sans la skill : Claude Code, le même modèle (Sonnet 5.5), la même consigne en
          français, la même copie du dépôt, en lecture seule.
        </p>
        <div className="mt-4 overflow-x-auto" tabIndex={0} role="region" aria-label="Coût mesuré d'un audit, avec et sans la skill">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Coût mesuré d'un audit, avec et sans la skill</caption>
            <thead>
              <tr className="border-b border-line">
                <th scope="col" className="py-2 pr-4">Projet</th>
                <th scope="col" className="py-2 pr-4">Version</th>
                <th scope="col" className="py-2 pr-4">Tokens traités</th>
                <th scope="col" className="py-2 pr-4">Coût</th>
                <th scope="col" className="py-2 pr-4">Durée</th>
                <th scope="col" className="py-2">Problèmes listés</th>
              </tr>
            </thead>
            <tbody>
              {AB.map((r) => (
                <tr key={r.project + r.arm} className={`border-b border-line ${r.skill ? "font-semibold" : ""}`}>
                  <th scope="row" className="py-2 pr-4 font-normal">{r.project}</th>
                  <td className="py-2 pr-4">{r.arm}</td>
                  <td className="py-2 pr-4">{r.tokens}</td>
                  <td className="py-2 pr-4">{r.cost}</td>
                  <td className="py-2 pr-4">{r.time}</td>
                  <td className="py-2">{r.found}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-4">
          Sur un gros projet, la skill trouve autant de problèmes pour <strong>27 fois moins de tokens</strong>. Sur un petit, elle coûte
          2,5 fois moins, et le modèle seul liste plus de points secondaires. L'audit se paie une fois ; le gain revient à chaque visite
          ou à chaque export. La skill ne corrige donc ni le code qui ne tourne qu'une fois, ni les petites boucles : là, le gain ne
          rembourserait pas les tokens. <a className="underline" href={`${EV}/ab/RESULTATS.md`}>Résultats complets et transcriptions</a>.
        </p>
      </section>

      <section aria-labelledby="gs-preuves" className="mt-12">
        <h2 id="gs-preuves" className="text-2xl font-bold">Les preuves</h2>
        <p className="mt-4">
          Tout est vérifiable et se refait avec une commande, décrite à côté de chaque preuve :
        </p>
        <ul className="mt-4 list-disc space-y-2 pl-6">
          {PROOFS.map((p) => (
            <li key={p.label}>
              <a className="underline" href={p.href}>
                {p.label}
              </a>{" "}
              : {p.what}.
            </li>
          ))}
        </ul>
        <p className="mt-4">
          Ce que nous ne prétendons pas : les correctifs PHP et SQL ne sont pas mesurés (ni PHP ni base sur la machine), le{" "}
          <code>HttpClient</code> d'eShopOnWeb est confirmé à la lecture sans être mesuré, et l'énergie en Wh du rapport est une
          estimation. C'est écrit à chaque fois. <a className="underline" href={EVIDENCE}>Index des preuves</a>.
        </p>
      </section>

      <section aria-labelledby="gs-regles" className="mt-12">
        <h2 id="gs-regles" className="text-2xl font-bold">Ce qu'elle détecte</h2>
        <dl className="mt-4 divide-y divide-line border-y border-line">
          {RULES.map((r) => (
            <div key={r.lang} className="py-3">
              <dt className="font-semibold">
                {r.lang} <span className="font-normal text-muted">({r.ids})</span>
              </dt>
              <dd className="mt-1">{r.what}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-4 text-sm text-muted">
          Open source, sous <a className="underline" href={LICENSE}>licence MIT</a>.
        </p>
      </section>
    </div>
  );
}
