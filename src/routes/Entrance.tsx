import { Link } from "react-router";
import { VideoPlayer } from "../components/VideoPlayer";
import { MoonPhase } from "../components/MemoryProgress";
import { DecodingText } from "../components/DecodingText";
import { useVisited } from "../hooks/useVisited";
import { exhibits } from "../lib/exhibits";

export function Entrance() {
  const { progress } = useVisited();
  const started = progress.visited > 0;
  const realCount = exhibits.filter((e) => e.real).length;

  return (
    <>
      <section className="on-dark relative overflow-hidden bg-nuit text-cartel">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 pb-16 pt-12 md:grid-cols-[1.1fr_1fr] md:items-center md:pt-20">
          <div>
            <h1 className="min-h-[2em] font-display text-5xl font-extrabold leading-[0.95] sm:text-6xl lg:text-7xl">
              <DecodingText text="Le Musée du Futur" />
            </h1>
            <p className="mt-4 font-display text-2xl text-lune sm:text-3xl">2006 – 2046</p>
            <div className="mt-8 max-w-xl space-y-4 text-lg text-mur">
              <p>
                J'ai tapé n'importe quoi dans le prompt d'une obscure IA, et je me suis retrouvée en 2046.
                J'y ai vu ce que l'Humanité avait réussi : des inventions géniales, des découvertes,
                des hasards heureux.
              </p>
              <p>
                Je suis revenue en 2026 avec quinze souvenirs. Ils commencent déjà à s'effacer.
                Aidez-moi à les garder : chaque salle que vous visitez en restaure un peu.
              </p>
            </div>
            <div className="mt-10 flex flex-wrap gap-3">
              <Link to="/salles" viewTransition className="btn-moon">
                {started ? "Reprendre la visite" : "Commencer la visite"}
              </Link>
              <Link
                to="/visites"
                viewTransition
                className="btn-secondary border-lune text-lune hover:bg-nuit-2"
              >
                Choisir une visite guidée
              </Link>
            </div>
          </div>

          <div className="relative">
            <VideoPlayer
              src="/media/intro.mp4"
              captions="/media/intro.vtt"
              poster="/media/intro-poster.jpg"
              label="Vidéo d'introduction : le voyage de 2026 à 2046 et le retour"
              className="aspect-video rounded-lg shadow-2xl ring-1 ring-white/15"
              fallback={
                <div aria-hidden="true" className="mx-auto hidden w-fit md:block">
                  <MoonPhase fraction={Math.max(0.08, progress.total ? progress.visited / progress.total : 0)} size={380} />
                </div>
              }
            />
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14" aria-labelledby="comment-visiter">
        <h2 id="comment-visiter" className="text-3xl font-bold">Comment visiter</h2>
        <div className="mt-6 grid gap-8 md:grid-cols-3">
          <div>
            <h3 className="text-xl font-bold">Des souvenirs qui s'effacent</h3>
            <p className="mt-2 text-gris">
              Les pièces que vous n'avez pas encore vues sont floues. Ouvrez-les pour les restaurer :
              la lune, en haut de la page, se remplit au fil de la visite.
            </p>
          </div>
          <div>
            <h3 className="text-xl font-bold">Vrai ou à venir</h3>
            <p className="mt-2 text-gris">
              {realCount} pièces sont <strong className="text-encre">authentiques</strong> : elles ont eu lieu entre 2006 et 2026.
              Les autres sont des <strong className="text-encre">souvenirs du futur</strong>, ce que j'ai vu en 2046.
            </p>
          </div>
          <div>
            <h3 className="text-xl font-bold">Un musée ouvert à toutes et tous</h3>
            <p className="mt-2 text-gris">
              Chaque histoire peut être écoutée. Le bouton « Affichage » agrandit le texte, renforce
              le contraste ou coupe les animations. Tout se visite au clavier.
            </p>
          </div>
        </div>
      </section>
    </>
  );
}
