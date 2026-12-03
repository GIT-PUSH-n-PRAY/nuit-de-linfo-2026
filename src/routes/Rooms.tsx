import { Link } from "react-router";
import { cosmosStore } from "../context/cosmosStore";
import { useCosmos, useWarpLink } from "../hooks/useCosmos";
import { useVisited } from "../hooks/useVisited";
import { exhibitsInRoom, roomJump, rooms } from "../lib/rooms";
import { roomStyle } from "../components/roomStyle";
import type { Room } from "../lib/types";

function RoomCard({ room, index }: { room: Room; index: number }) {
  const { isVisited } = useVisited();
  const { focusRoom } = useCosmos();
  const warpLink = useWarpLink();
  const list = exhibitsInRoom(room.id);
  const restored = list.filter((e) => isVisited(e.id)).length;
  const to = `/salle/${room.id}`;
  const light = () => cosmosStore.set({ focusRoom: room.id });
  const dim = () => cosmosStore.get().focusRoom === room.id && cosmosStore.set({ focusRoom: null });

  return (
    <li style={roomStyle(room.id)}>
      <Link
        to={to}
        onClick={warpLink(to, roomJump(room))}
        onPointerEnter={light}
        onPointerLeave={dim}
        onFocus={light}
        onBlur={dim}
        className={`panel group pointer-events-auto flex items-start gap-4 rounded-2xl p-4 transition-[border-color,box-shadow] ${
          focusRoom === room.id ? "border-[var(--room)] shadow-[0_0_32px_color-mix(in_srgb,var(--room)_30%,transparent)]" : ""
        }`}
      >
        <span aria-hidden="true" className="mt-1 text-3xl">{room.emoji}</span>
        <span className="min-w-0 flex-1">
          <span className="hud-label block">Univers // {String(index + 1).padStart(2, "0")}</span>
          <span className="mt-1 block font-display text-xl font-bold leading-tight group-hover:underline">{room.name}</span>
          <span className="mt-1 block text-sm text-muted">{room.description}</span>
          <span className="mt-3 flex items-center gap-3 text-sm">
            <span aria-hidden="true" className="h-1 w-20 overflow-hidden rounded-full bg-ink/10">
              <span className="block h-full rounded-full bg-gold" style={{ width: `${(restored / list.length) * 100}%` }} />
            </span>
            <span className="font-mono text-xs text-muted">
              {restored}/{list.length} souvenirs restaurés
            </span>
          </span>
        </span>
      </Link>
    </li>
  );
}

/** /salles: the five universes. The HTML list is the real navigation; the worlds behind it echo it. */
export function Rooms() {
  const warpLink = useWarpLink();
  return (
    <div className="px-4 pb-10 pt-24 sm:px-6">
      <div className="mx-auto max-w-7xl">
        <div className="pointer-events-auto max-w-[27rem]">
          <p className="hud-label">Constellation // 5 univers</p>
          <h1 className="mt-3 text-5xl font-extrabold sm:text-6xl">Les cinq univers</h1>
          <p className="mt-3 text-lg text-muted">
            Quarante ans de réussites, en cinq mondes. Survolez-en un pour l'éclairer, entrez dans celui qui vous attire :
            il n'y a pas d'ordre imposé.
          </p>
        </div>

        {/* on small screens the constellation shows above the list */}
        <div aria-hidden="true" className="h-[34vh] lg:hidden" />

        <ul className="mt-6 grid max-w-[27rem] gap-3" aria-label="Les cinq salles">
          {rooms.map((room, i) => (
            <RoomCard key={room.id} room={room} index={i} />
          ))}
          <li>
            <Link
              to="/frise"
              onClick={warpLink("/frise", { color: "#FBBF24" })}
              className="panel group pointer-events-auto flex items-center gap-4 rounded-2xl border-dashed p-4"
            >
              <span aria-hidden="true" className="grid size-9 place-items-center rounded-full bg-gold/20 text-gold">●</span>
              <span>
                <span className="block font-display text-lg font-bold group-hover:underline">L'atrium : la frise du temps</span>
                <span className="block text-sm text-muted">Toutes les œuvres de 2006 à 2046, dans l'ordre.</span>
              </span>
            </Link>
          </li>
        </ul>
      </div>
    </div>
  );
}
