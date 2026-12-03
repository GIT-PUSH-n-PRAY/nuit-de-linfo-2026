import { useVisited } from "../hooks/useVisited";

// TODO(team): replace with your real names and roles
const TEAM = [
  { name: "Prénom Nom", role: "Développement, routeur et déploiement" },
  { name: "Prénom Nom", role: "Salles, frise et souvenirs qui s'effacent" },
  { name: "Prénom Nom", role: "Hall 3D" },
  { name: "Prénom Nom", role: "Modélisation 3D avec Blender" },
  { name: "Prénom Nom", role: "Contenus, images, voix et sous-titres" },
];

export function About() {
  const { progress, reset } = useVisited();

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-4xl font-extrabold sm:text-5xl">À propos du musée</h1>
      <p className="mt-4 text-lg">
        Le Musée du Futur a été imaginé et construit en une nuit, pendant la Nuit de l'Info 2026, la 20ᵉ édition.
        Le sujet nous demandait un musée des réussites de l'Humanité entre 2006 et 2046,
        « ouvert à toutes et tous, accessible au plus grand nombre ».
      </p>

      <section aria-labelledby="equipe" className="mt-10">
        <h2 id="equipe" className="text-2xl font-bold">L'équipe</h2>
        <ul className="mt-4 divide-y divide-nuit/10 border-y border-nuit/10">
          {TEAM.map((m, i) => (
            <li key={i} className="flex flex-col py-3 sm:flex-row sm:justify-between">
              <span className="font-semibold">{m.name}</span>
              <span className="text-gris">{m.role}</span>
            </li>
          ))}
        </ul>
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
          <li>le hall 3D est un bonus : tout ce qu'il montre est aussi accessible dans les salles.</li>
        </ul>
        <p className="mt-3">
          Un problème d'accès ? Dites-le-nous : c'est un défaut du musée, pas de votre côté.
        </p>
      </section>

      <section aria-labelledby="credits" className="mt-10">
        <h2 id="credits" className="text-2xl font-bold">Crédits</h2>
        <dl className="mt-4 grid gap-x-6 gap-y-3 sm:grid-cols-[12rem_1fr]">
          <dt className="font-semibold">Images et vidéos</dt>
          <dd>Générées avec Dreamina (CapCut) et Higgsfield, à partir de nos propres descriptions.</dd>
          <dt className="font-semibold">Voix de l'audioguide</dt>
          <dd>Synthèse vocale Microsoft Edge (voix fr-FR-DeniseNeural), via l'outil libre edge-tts.</dd>
          <dt className="font-semibold">Hall 3D</dt>
          <dd>Modélisé dans Blender avec l'aide de MCP for Blender ; affiché avec three.js et React Three Fiber.</dd>
          <dt className="font-semibold">Textes</dt>
          <dd>
            Écrits par l'équipe, avec l'aide de Claude (Anthropic). Les pièces « Authentique » s'appuient sur des faits publics ;
            les « Souvenirs du futur » et leurs inventeurs sont imaginaires.
          </dd>
          <dt className="font-semibold">Polices</dt>
          <dd>Atkinson Hyperlegible Next (Braille Institute) et Bricolage Grotesque, sous licence SIL Open Font.</dd>
        </dl>
      </section>

      <section aria-labelledby="memoire" className="mt-10">
        <h2 id="memoire" className="text-2xl font-bold">Votre mémoire</h2>
        <p className="mt-3">
          Vous avez restauré {progress.visited} souvenir{progress.visited > 1 ? "s" : ""} sur {progress.total}.
          Ces informations restent dans votre navigateur.
        </p>
        <button type="button" onClick={reset} className="btn-secondary mt-4" disabled={progress.visited === 0}>
          Tout oublier et recommencer la visite
        </button>
      </section>
    </div>
  );
}
