import { Link, useParams } from "react-router";
import { ExhibitCard3D } from "../components/ExhibitCard3D";
import { MuseumExperience } from "../components/MuseumExperience";
import { roomStyle } from "../components/roomStyle";
import { useWarpLink } from "../hooks/useCosmos";
import { hasWebGL, useView2D } from "../hooks/useReducedMotion";
import { useVisited } from "../hooks/useVisited";
import { exhibitsInRoom, getRoom, roomJump, rooms } from "../lib/rooms";
import type { Room as RoomData } from "../lib/types";
import { NotFound } from "./NotFound";

/** The five universes as a row of chips: each one a ChronoJump to that room. */
function RoomSelector({ current }: { current: RoomData }) {
  const warpLink = useWarpLink();
  return (
    <nav aria-label="Changer de salle" className="mt-3">
      <ul className="flex flex-wrap gap-1.5">
        {rooms.map((r) => (
          <li key={r.id} style={roomStyle(r.id)}>
            <Link
              to={`/salle/${r.id}`}
              onClick={warpLink(`/salle/${r.id}`, roomJump(r))}
              aria-current={r.id === current.id ? "page" : undefined}
              className="flex h-9 items-center gap-1.5 rounded-full border border-line px-3 text-sm font-semibold hover:border-[var(--room)] aria-[current=page]:border-[var(--room)] aria-[current=page]:bg-ink/10"
            >
              <span aria-hidden="true">{r.emoji}</span>
              <span className="sr-only sm:not-sr-only">{r.name}</span>
            </Link>
          </li>
        ))}
        <li>
          <Link to="/salles" viewTransition className="flex h-9 items-center rounded-full px-3 text-sm font-semibold text-accent underline">
            Constellation
          </Link>
        </li>
      </ul>
    </nav>
  );
}

/** The room without WebGL: its exhibits as cards. */
function RoomGrid({ room }: { room: RoomData }) {
  const { isVisited } = useVisited();
  const warpLink = useWarpLink();
  const list = exhibitsInRoom(room.id);
  const restored = list.filter((e) => isVisited(e.id)).length;
  const i = rooms.indexOf(room);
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
            <span>{room.name}</span>
          </h1>
          <p className="mt-4 max-w-2xl text-xl text-muted">{room.description}</p>
        </header>
        <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" aria-label={`Œuvres de la salle ${room.name}`}>
          {list.map((e) => (
            <li key={e.id}>
              <ExhibitCard3D exhibit={e} />
            </li>
          ))}
        </ul>
        {nextRoom && (
          <p className="mt-12">
            <Link to={`/salle/${nextRoom.id}`} onClick={warpLink(`/salle/${nextRoom.id}`, roomJump(nextRoom))} className="btn-primary">
              Univers suivant : {nextRoom.name} →
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}

export function Room() {
  const { roomId } = useParams();
  const room = getRoom(roomId);
  const view2d = useView2D();
  const { isVisited } = useVisited();
  if (!room) return <NotFound />;
  if (view2d || !hasWebGL()) return <RoomGrid room={room} />;

  const list = exhibitsInRoom(room.id);
  const restored = list.filter((e) => isVisited(e.id)).length;
  const i = rooms.indexOf(room);
  return (
    <div style={roomStyle(room.id)}>
      <MuseumExperience
        key={room.id}
        exhibits={list}
        label={`Univers // ${String(i + 1).padStart(2, "0")} — ${restored}/${list.length} souvenirs restaurés`}
        title={
          <>
            <span aria-hidden="true">{room.emoji} </span>
            {room.name}
          </>
        }
        intro={room.description}
        accent={room.nebula[0]}
      >
        <RoomSelector current={room} />
      </MuseumExperience>
    </div>
  );
}
