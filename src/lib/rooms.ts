import roomsData from "../data/rooms.json";
import { exhibits } from "./exhibits";
import { RoomSchema, type Exhibit, type Room } from "./types";

export const rooms: Room[] = RoomSchema.array().parse(roomsData);

export const getRoom = (id: string | undefined): Room | undefined =>
  rooms.find((r) => r.id === id);

export const exhibitsInRoom = (roomId: string, list: Exhibit[] = exhibits): Exhibit[] =>
  list.filter((e) => e.room === roomId);

/**
 * The year a ChronoJump lands on when entering a room: the median year of its exhibits,
 * so most rooms open in the archives and the few future-heavy ones in the observatory.
 */
export function roomYear(roomId: string): number {
  const years = exhibitsInRoom(roomId)
    .map((e) => e.year)
    .sort((a, b) => a - b);
  return years[Math.floor((years.length - 1) / 2)] ?? 2026;
}

/** Jump options for a room link: its median year and its nebula colour. */
export const roomJump = (room: Room) => ({ year: roomYear(room.id), color: room.nebula[0] });
