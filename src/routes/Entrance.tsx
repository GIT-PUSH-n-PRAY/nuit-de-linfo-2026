import { Link } from "react-router";
import { DecodingText } from "../components/DecodingText";
import { VideoPlayer } from "../components/VideoPlayer";
import { useWarpLink } from "../hooks/useCosmos";
import { useVisited } from "../hooks/useVisited";
import { exhibits } from "../lib/exhibits";

export function Entrance() {
  const { progress } = useVisited();
  const warpLink = useWarpLink();
  const started = progress.visited > 0;
  const realCount = exhibits.filter((e) => e.real).length;

  return (
    <section className="relative flex min-h-dvh items-center px-4 pb-14 pt-28 sm:px-6">
      {/* keeps the text legible over the brightest parts of the nebula */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_80%_at_20%_50%,rgb(4_6_12_/_0.72),transparent_70%)]" />
      <div className="relative mx-auto grid w-full max-w-7xl gap-10 lg:grid-cols-[1.15fr_1fr] lg:items-center">
        <div className="rise">
          <p className="hud-label">Transmission reçue // 2046 → 2026</p>
          <h1 className="mt-4 min-h-[2em] text-[clamp(2.6rem,5.6vw,5.25rem)] font-extrabold leading-[0.95]">
            <DecodingText text="Le Musée du Futur" />
          </h1>
          <p className="mt-3 font-display text-2xl font-bold text-gold tabular-nums sm:text-3xl">2006 — 2046</p>

          <div className="mt-7 max-w-xl space-y-4 text-lg text-muted">
            <p>
              J'ai tapé n'importe quoi dans le prompt d'une obscure IA, et je me suis retrouvée en 2046.
              J'y ai vu ce que l'Humanité avait réussi : des inventions géniales, des découvertes, des hasards heureux.
            </p>
            <p>
              Je suis revenue en 2026 avec quinze souvenirs. <strong className="text-ink">Ils commencent déjà à s'effacer.</strong>{" "}
              Traversez le portail : chaque œuvre que vous ouvrez en restaure un.
            </p>
          </div>

          <div className="mt-9 flex flex-wrap items-center gap-3">
            <Link to="/salles" onClick={warpLink("/salles", { color: "#38BDF8" })} className="btn-glow">
              {started ? "Reprendre le voyage" : "Traverser le portail"}
            </Link>
            <Link to="/visites" viewTransition className="btn-ghost">
              Visite guidée
            </Link>
            <Link to="/hall-3d" viewTransition className="btn-ghost">
              Hall 3D
            </Link>
          </div>

          <ul className="mt-12 grid max-w-3xl gap-3 sm:grid-cols-3">
            <li className="panel rounded-2xl p-4">
              <p className="font-semibold">Des souvenirs qui s'effacent</p>
              <p className="mt-1 text-sm text-muted">
                Les œuvres jamais vues ont perdu leurs couleurs. L'anneau doré, en haut, se remplit au fil de la visite.
              </p>
            </li>
            <li className="panel rounded-2xl p-4">
              <p className="font-semibold">Vrai ou à venir</p>
              <p className="mt-1 text-sm text-muted">
                {realCount} archives authentiques (2006–2026), et des souvenirs du futur vus en 2046.
              </p>
            </li>
            <li className="panel rounded-2xl p-4">
              <p className="font-semibold">Ouvert à toutes et tous</p>
              <p className="mt-1 text-sm text-muted">
                Tout s'écoute et se visite au clavier. « Affichage » agrandit le texte ou passe en vue 2D.
              </p>
            </li>
          </ul>
        </div>

        {/* the portal itself is drawn by the cosmos behind; the intro video appears here once produced */}
        <div className="lg:pl-8">
          <VideoPlayer
            src="/media/intro.mp4"
            captions="/media/intro.vtt"
            poster="/media/intro-poster.jpg"
            label="Vidéo d'introduction : le voyage de 2026 à 2046 et le retour"
            className="glass aspect-video rounded-3xl"
          />
        </div>
      </div>
    </section>
  );
}
