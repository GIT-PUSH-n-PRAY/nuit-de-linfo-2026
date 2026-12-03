import { Link, useParams } from "react-router";
import { ExhibitCard3D } from "../components/ExhibitCard3D";
import { roomStyle } from "../components/roomStyle";
import { useWarpLink } from "../hooks/useCosmos";
import { useVisited } from "../hooks/useVisited";
import { exhibitsInRoom, getRoom, rooms } from "../lib/rooms";
import { NotFound } from "./NotFound";

export function Room() {
  const { roomId } = useParams();
  const room = getRoom(roomId);
  const warpLink = useWarpLink();
  const { isVisited } = useVisited();
  if (!room) return <NotFound />;

  const list = exhibitsInRoom(room.id);
  const restored = list.filter((e) => isVisited(e.id)).length;
  const i = rooms.indexOf(room);
  const prevRoom = rooms[(i - 1 + rooms.length) % rooms.length];
  const nextRoom = rooms[(i + 1) % rooms.length];

  return (
    <div className="px-4 pb-10 pt-24 sm:px-6" style={roomStyle(room.id)}>
      <div className="mx-auto max-w-7xl">
        <p>
          <Link to="/salles" viewTransition className="hud-label hover:text-ink">
            ← Constellation
          </Link>
        </p>
        <header className="mt-6 max-w-3xl">
          <p className="hud-label">
            Univers // {String(i + 1).padStart(2, "0")} — {restored}/{list.length} souvenirs restaurés
          </p>
          <h1 className="mt-3 flex flex-wrap items-center gap-x-4 text-5xl font-extrabold sm:text-7xl">
            <span aria-hidden="true">{room.emoji}</span>
            <span className="drop-shadow-[0_0_28px_color-mix(in_srgb,var(--room)_55%,transparent)]">{room.name}</span>
          </h1>
          <p className="mt-4 max-w-2xl text-xl text-muted">{room.description}</p>
        </header>

        <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-label={`Œuvres de la salle ${room.name}`}>
          {list.map((e) => (
            <li key={e.id}>
              <ExhibitCard3D exhibit={e} />
            </li>
          ))}
        </ul>

        <nav aria-label="Autres salles" className="mt-12 flex flex-wrap gap-3">
          {prevRoom && (
            <Link to={`/salle/${prevRoom.id}`} onClick={warpLink(`/salle/${prevRoom.id}`, prevRoom.nebula[0])} className="btn-ghost">
              ← {prevRoom.name}
            </Link>
          )}
          {nextRoom && (
            <Link to={`/salle/${nextRoom.id}`} onClick={warpLink(`/salle/${nextRoom.id}`, nextRoom.nebula[0])} className="btn-primary">
              Univers suivant : {nextRoom.name} →
            </Link>
          )}
        </nav>
      </div>
    </div>
  );
}
