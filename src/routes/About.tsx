import { Link } from "react-router";
import credits from "../data/credits.json";
import { useVisited } from "../hooks/useVisited";

const KINDS = [
  { kind: "model", label: "Modèles 3D" },
  { kind: "texture", label: "Matériaux PBR" },
  { kind: "hdri", label: "Lumière (HDRI)" },
  { kind: "audio", label: "Voix" },
] as const;

// the project's four contributors, with what each built (from the repository's history)
const TEAM = [
  { name: "Marouane Benabdelkader", role: "Hall 3D, défi Data Detective et déploiement" },
  { name: "Kacem Abdelbaki", role: "Idées et choix de conception, Hall 3D, tests et qualité" },
  { name: "Mohamed Dhia Ben Salah", role: "Casino du Temps (MNÉMO) et éco-conception GreenSkill" },
  { name: "Daniel Abou Orm", role: "Visite guidée avec Nova, Coffee Shop Litha, contenus et médias" },
];

export function About() {
  const { progress, reset } = useVisited();

  return (
    <div className="mx-auto max-w-3xl px-4 pb-10 pt-24">
      <h1 className="text-4xl font-extrabold sm:text-5xl">À propos du musée</h1>
      <p className="mt-4 text-lg">
        Le Musée du Futur a été imaginé et construit en une nuit, pendant la Nuit de l'Info 2026, la 20ᵉ édition.
        Le sujet nous demandait un musée des réussites de l'Humanité entre 2006 et 2046,
        « ouvert à toutes et tous, accessible au plus grand nombre ».
      </p>

      <section aria-labelledby="equipe" className="mt-10">
        <h2 id="equipe" className="text-2xl font-bold">L'équipe</h2>
        <ul className="mt-4 divide-y divide-line border-y border-line">
          {TEAM.map((m, i) => (
            <li key={i} className="flex flex-col py-3 sm:flex-row sm:justify-between">
              <span className="font-semibold">{m.name}</span>
              <span className="text-muted">{m.role}</span>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="sobriete" className="mt-10">
        <h2 id="sobriete" className="text-2xl font-bold">Un musée sobre</h2>
        <p className="mt-4">
          Le code du musée a été audité et allégé avec GreenSkill, notre outil d'éco-conception (défi Salvia Développement) :
          la 3D ne dessine que ce qui se voit, et le mouvement réduit coupe les animations.{" "}
          <Link to="/defi-greenskill" className="underline">Voir la méthode et les gains mesurés</Link>.
        </p>
      </section>

      <section aria-labelledby="accessibilite" className="mt-10">
        <h2 id="accessibilite" className="text-2xl font-bold">Déclaration d'accessibilité</h2>
        <p className="mt-3">
          Nous visons le niveau AA des règles WCAG 2.1. Concrètement :
        </p>
        <ul className="mt-3 list-disc space-y-1 pl-6">
          <li>tout le musée se visite au clavier, avec un repère visible sur l'élément actif ;</li>
          <li>chaque image a une description, chaque vidéo a des sous-titres en français ;</li>
          <li>chaque histoire peut être écoutée, avec un audioguide enregistré ou la voix de votre appareil ;</li>
          <li>le bouton « Affichage » permet d'agrandir le texte, de renforcer le contraste, d'espacer les lettres et de couper les animations ;</li>
          <li>l'effet de brouillage ne clignote jamais plus de trois fois par seconde, et disparaît si vous avez demandé moins d'animations ;</li>
          <li>la 3D est un bonus : le bouton « Vue 2D » la retire entièrement, et tout ce qu'elle montre est aussi dans les salles ;</li>
          <li>les sauts dans l'hyperespace et les mouvements de caméra s'arrêtent si vous demandez moins d'animations.</li>
        </ul>
        <p className="mt-3">
          Un problème d'accès ? Dites-le-nous : c'est un défaut du musée, pas de votre côté.
        </p>
      </section>

      <section aria-labelledby="credits" className="mt-10">
        <h2 id="credits" className="text-2xl font-bold">Crédits</h2>
        <dl className="mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-[12rem_1fr]">
          <dt className="font-semibold">Conception et développement</dt>
          <dd>{TEAM.map((m) => m.name).join(", ")}, l'équipe Git Push & Pray.</dd>
          <dt className="font-semibold">Images</dt>
          <dd>Générées avec Gemini (Google AI Studio) à partir de nos propres descriptions, dans un style de photo de musée commun.</dd>
          <dt className="font-semibold">Vidéos et orbites 360°</dt>
          <dd>Vidéos générées avec Dreamina (CapCut), découpées en images par ffmpeg pour les vues à 360°.</dd>
          <dt className="font-semibold">Voix de l'audioguide</dt>
          <dd>Synthèse vocale Gemini (Google AI Studio) ; la voix de votre appareil prend le relais si un fichier manque.</dd>
          <dt className="font-semibold">3D</dt>
          <dd>
            Les deux ailes du musée, le couloir du temps et l'inspecteur d'objets sont construits avec three.js et React Three Fiber,
            à partir des ressources libres listées ci-dessous, optimisées avec glTF Transform.
          </dd>
          <dt className="font-semibold">Textes</dt>
          <dd>
            Écrits par l'équipe, avec l'aide de Claude (Anthropic). Les « Archives authentiques » s'appuient sur des faits publics ;
            les « Souvenirs du futur » et leurs inventeurs sont imaginaires.
          </dd>
          <dt className="font-semibold">Polices</dt>
          <dd>Fraunces (Undercase Type), Space Grotesk (Florian Karsten), IBM Plex Mono (IBM) et Atkinson Hyperlegible Next (Braille Institute), sous licence SIL Open Font.</dd>
        </dl>
      </section>

      <section aria-labelledby="ressources" className="mt-10">
        <h2 id="ressources" className="text-2xl font-bold">Ressources 3D libres</h2>
        <p className="mt-3 text-muted">
          Toutes dans le domaine public (CC0) ou d'usage libre. Merci à leurs auteurs et autrices.
        </p>
        {KINDS.map(({ kind, label }) => (
          <div key={kind} className="mt-5">
            <h3 className="font-bold">{label}</h3>
            <ul className="mt-2 divide-y divide-line border-y border-line">
              {credits
                .filter((c) => c.kind === kind)
                .map((c) => (
                  <li key={c.file} className="flex flex-col gap-0.5 py-2 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
                    <span>
                      <a href={c.url} className="font-semibold underline">
                        {c.title}
                      </a>{" "}
                      <span className="text-muted">
                        par {c.author}, {c.source}, {c.license}
                      </span>
                    </span>
                    <span className="text-sm text-muted sm:text-right">{c.usedFor}</span>
                  </li>
                ))}
            </ul>
          </div>
        ))}
      </section>

      <section aria-labelledby="memoire" className="mt-10">
        <h2 id="memoire" className="text-2xl font-bold">Votre mémoire</h2>
        <p className="mt-3">
          Vous avez restauré {progress.visited} souvenir{progress.visited > 1 ? "s" : ""} sur {progress.total}.
          Ces informations restent dans votre navigateur.
        </p>
        <button type="button" onClick={reset} className="btn-ghost mt-4" disabled={progress.visited === 0}>
          Tout oublier et recommencer la visite
        </button>
      </section>
    </div>
  );
}
