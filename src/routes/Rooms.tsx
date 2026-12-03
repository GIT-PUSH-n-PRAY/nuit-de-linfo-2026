import { Link } from "react-router";
import { rooms, exhibitsInRoom } from "../lib/rooms";
import { useVisited } from "../hooks/useVisited";
import { roomVar } from "../components/roomStyle";
import type { Room } from "../lib/types";

// Floor plan on wide screens: three rooms on top, two below around the central atrium (the timeline).
const AREA: Record<string, string> = {
  climat: "md:[grid-area:a]",
  sante: "md:[grid-area:b]",
  espace: "md:[grid-area:c]",
  societe: "md:[grid-area:d]",
  inventions: "md:[grid-area:e]",
};

function RoomTile({ room }: { room: Room }) {
  const { isVisited } = useVisited();
  const list = exhibitsInRoom(room.id);
  const restored = list.filter((e) => isVisited(e.id)).length;

  return (
    <li className={AREA[room.id]}>
      <Link
        to={`/salle/${room.id}`}
        viewTransition
        className="on-dark group flex h-full min-h-48 flex-col justify-between gap-6 p-5 text-cartel"
        style={{ background: roomVar(room.id) }}
      >
        <span>
          <span aria-hidden="true" className="text-4xl">{room.emoji}</span>
          <span className="mt-2 block font-display text-2xl font-bold leading-tight group-hover:underline">
            {room.name}
          </span>
          <span className="mt-2 block max-w-md text-cartel/90">{room.description}</span>
        </span>
        <span className="text-sm font-semibold">
          {restored}/{list.length} souvenirs restaurés
        </span>
      </Link>
    </li>
  );
}

export function Rooms() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10">
      <h1 className="text-4xl font-extrabold sm:text-5xl">Le plan du musée</h1>
      <p className="mt-3 max-w-2xl text-lg text-gris">
        Cinq salles, quarante ans de réussites. Entrez dans celle qui vous attire : il n'y a pas d'ordre imposé.
      </p>

      <ul
        className="mt-8 grid gap-3 md:grid-cols-3 md:[grid-template-areas:'a_b_c'_'d_f_e']"
        aria-label="Les cinq salles"
      >
        {rooms.map((room) => (
          <RoomTile key={room.id} room={room} />
        ))}
        <li className="md:[grid-area:f]">
          <Link
            to="/frise"
            viewTransition
            className="group flex h-full min-h-48 flex-col justify-center border-4 border-dashed border-nuit/40 p-5 text-center hover:border-nuit"
          >
            <span className="font-display text-2xl font-bold group-hover:underline">L'atrium : la frise</span>
            <span className="mt-2 text-gris">Toutes les pièces, de 2006 à 2046, dans l'ordre du temps.</span>
          </Link>
        </li>
      </ul>
    </div>
  );
}
