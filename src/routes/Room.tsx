import { Link, useParams } from "react-router";
import { ExhibitCard } from "../components/ExhibitCard";
import { roomVar } from "../components/roomStyle";
import { getRoom, exhibitsInRoom, rooms } from "../lib/rooms";
import { NotFound } from "./NotFound";

export function Room() {
  const { roomId } = useParams();
  const room = getRoom(roomId);
  if (!room) return <NotFound />;

  const list = exhibitsInRoom(room.id);
  const i = rooms.indexOf(room);
  const nextRoom = rooms[(i + 1) % rooms.length];

  return (
    <>
      <section className="on-dark text-cartel" style={{ background: roomVar(room.id) }}>
        <div className="mx-auto max-w-7xl px-4 py-10">
          <p>
            <Link to="/salles" viewTransition className="font-semibold underline">Plan du musée</Link>
          </p>
          <h1 className="mt-4 flex items-center gap-3 text-4xl font-extrabold sm:text-5xl">
            <span aria-hidden="true">{room.emoji}</span>
            {room.name}
          </h1>
          <p className="mt-3 max-w-2xl text-lg text-cartel/90">{room.description}</p>
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 py-10">
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3" aria-label={`Pièces de la salle ${room.name}`}>
          {list.map((e) => (
            <li key={e.id}>
              <ExhibitCard exhibit={e} />
            </li>
          ))}
        </ul>

        {nextRoom && (
          <p className="mt-12">
            <Link to={`/salle/${nextRoom.id}`} viewTransition className="btn-secondary">
              Salle suivante : {nextRoom.name}
            </Link>
          </p>
        )}
      </div>
    </>
  );
}
