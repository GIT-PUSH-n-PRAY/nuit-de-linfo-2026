// Défi Salvia Développement « GreenSkill » : the page that presents the eco-design skill to the jury.
// Plain HTML on purpose (no canvas, no image, no extra request): the page practises what the skill checks.
import { useEffect } from "react";

const REPO = "https://github.com/GIT-PUSH-n-PRAY/nuit-de-linfo-2026";
const SKILL = `${REPO}/tree/main/.claude/skills/greenskill-analyser`;
const REPORT = `${REPO}/blob/main/GREENSKILL_REPORT.md`;
const EXAMPLES = `${REPO}/tree/main/examples`;

const RULES: { lang: string; ids: string; what: string }[] = [
  { lang: "C# / .NET", ids: "GS-CS-01 à 10", what: "concaténation de chaînes en boucle (StringBuilder), appel de web service ou requête EF Core dans une boucle, new HttpClient à chaque appel, double énumération LINQ, IDisposable sans using, Regex recréée en boucle" },
  { lang: "JavaScript / TypeScript", ids: "GS-JS-01 à 10", what: "fetch dans une boucle, lecture du DOM ou de la mise en page en boucle, polling par setInterval, écouteurs scroll/pointermove sans passive ni throttle, import de bibliothèque entière, images sans lazy ni dimensions" },
  { lang: "three.js / react-three-fiber", ids: "GS-3D-01 à 12", what: "allocation dans la boucle de rendu, parcours ou tri de la scène à chaque image, boucle de rendu qui ne s'arrête jamais, pas de qualité adaptative, ressources GPU jamais libérées" },
  { lang: "Python", ids: "GS-PY-01 à 06", what: "str += en boucle, requests dans une boucle, requête SQL dans une boucle (N+1), recherche dans une liste en boucle, fichier lu en entier" },
  { lang: "PHP", ids: "GS-PHP-01 à 07", what: "requête SQL ou appel HTTP dans une boucle, count() dans la condition d'un for, in_array en boucle" },
  // greenskill-ok: this line describes SQL patterns, it runs none
  { lang: "SQL", ids: "GS-SQL-01 à 06", what: "SELECT *, filtre qui ne peut pas utiliser d'index (LIKE '%…', fonction sur une colonne), colonne filtrée sans index, ORDER BY RAND()" },
  { lang: "Ressources web", ids: "GS-AS-01 à 06", what: "fichiers statiques trop lourds ou inutilisés, pas de cache long, gros bundles JavaScript" },
];

const GAINS: { what: string; before: string; after: string }[] = [
  { what: "C# : relevé CSV de 2 000 locataires, mémoire allouée", before: "134,4 Mo", after: "901 Ko (÷ 153)" },
  { what: "C# : appels au web service des soldes (200 locataires)", before: "200", after: "1" },
  { what: "JavaScript : requêtes HTTP pour exporter 500 soldes", before: "500", after: "1" },
  { what: "Python : appels HTTP + requêtes SQL pour 300 quittances", before: "300 + 300", after: "1 + 1" },
  { what: "Musée : page d'une œuvre, modèle 3D hors de l'écran (appels de dessin WebGL par seconde)", before: "1 440", after: "180" },
  { what: "Musée : page d'une œuvre en mouvement réduit (appels de dessin par seconde)", before: "1 237", after: "0" },
  { what: "nopCommerce (open source) : allers-retours à la base pour exporter 2 000 produits, cache vide (reproduction)", before: "6 165", after: "6" },
  { what: "Musée : rotonde, images par seconde (GTX 1650 Ti)", before: "24 ips", after: "57 ips" },
  { what: "Musée : appels de dessin en entrant dans une aile", before: "1 717", after: "424" },
];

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
      </p>
      <ul className="mt-6 flex flex-wrap gap-3">
        <li>
          <a className="inline-block rounded-full bg-ink px-4 py-2 font-semibold text-void" href="/greenskill-analyser.zip" download>
            Télécharger la skill (.zip, 37 Ko)
          </a>
        </li>
        <li>
          <a className="inline-block rounded-full px-4 py-2 font-semibold shadow-[inset_0_0_0_1px_var(--color-line)]" href={SKILL}>
            Le code de la skill
          </a>
        </li>
        <li>
          <a className="inline-block rounded-full px-4 py-2 font-semibold shadow-[inset_0_0_0_1px_var(--color-line)]" href={REPORT}>
            Le rapport d'audit du musée
          </a>
        </li>
      </ul>

      <section aria-labelledby="gs-utiliser" className="mt-12">
        <h2 id="gs-utiliser" className="text-2xl font-bold">L'installer et la lancer</h2>
        <ol className="mt-4 list-decimal space-y-3 pl-6">
          <li>
            Décompresser le dossier <code>greenskill-analyser</code> dans <code>.claude/skills/</code> du projet (ou dans{" "}
            <code>~/.claude/skills/</code> pour tous vos projets). Python 3 suffit : aucune dépendance à installer.
          </li>
          <li>
            Dans Claude Code, demander simplement <em>« réduis la consommation de ce code »</em>, <em>« rends cette page plus légère »</em>{" "}
            ou <em>« optimise les FPS »</em> : la skill se déclenche toute seule.
          </li>
          <li>
            Ou l'appeler explicitement : <code>/greenskill-analyser src/</code> (sans chemin : les fichiers modifiés sur la branche).
          </li>
        </ol>
      </section>

      <section aria-labelledby="gs-methode" className="mt-12">
        <h2 id="gs-methode" className="text-2xl font-bold">Comment elle travaille</h2>
        <ol className="mt-4 list-decimal space-y-3 pl-6">
          <li>
            <strong>Un scanner d'abord.</strong> Un script Python (bibliothèque standard seulement) parcourt le projet et signale les
            candidats : le musée entier (153 fichiers, 15 800 lignes) en moins d'une seconde.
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
        <p className="mt-4">
          La skill est sobre elle-même : le scanner coûte moins d'une seconde de processeur, et le modèle lit environ 30 lignes par
          candidat au lieu de tout le dépôt.
        </p>
      </section>

      <section aria-labelledby="gs-gains" className="mt-12">
        <h2 id="gs-gains" className="text-2xl font-bold">Gains mesurés</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <caption className="sr-only">Mesures avant et après correction, sur la même machine</caption>
            <thead>
              <tr className="border-b border-line">
                <th scope="col" className="py-2 pr-4">Mesure</th>
                <th scope="col" className="py-2 pr-4">Avant</th>
                <th scope="col" className="py-2">Après</th>
              </tr>
            </thead>
            <tbody>
              {GAINS.map((g) => (
                <tr key={g.what} className="border-b border-line">
                  <th scope="row" className="py-2 pr-4 font-normal">{g.what}</th>
                  <td className="py-2 pr-4">{g.before}</td>
                  <td className="py-2 font-semibold">{g.after}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-sm text-muted">
          Méthode, machine et détail de chaque correction dans le <a className="underline" href={REPORT}>rapport</a>. Les exemples
          « avant / après » et leurs bancs d'essai sont dans <a className="underline" href={EXAMPLES}>examples/</a>.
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
            <strong>nopCommerce</strong> (e-commerce C#, 641 000 lignes, scanné en 15 s) : l'export des produits interroge la base pour
            chaque produit. Un chargement groupé fait passer de 6 165 à 6 allers-retours pour 2 000 produits.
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
        <h2 id="gs-tokens" className="text-2xl font-bold">Coût en tokens contre gain</h2>
        <p className="mt-4">
          Chaque scan estime ce que l'audit va coûter en tokens. L'audit de ce musée : environ 18 000 tokens, contre 197 000 pour lire tout
          le dépôt. nopCommerce : 23 500, contre 6,5 millions, que personne ne pourrait faire lire à un modèle. L'audit se paie une fois,
          le gain revient à chaque visite ou à chaque export. La skill ne corrige donc ni le code qui ne tourne qu'une fois, ni les
          petites boucles : là, le gain ne rembourserait pas les tokens.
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
      </section>
    </div>
  );
}
