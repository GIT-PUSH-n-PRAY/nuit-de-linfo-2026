import roomsData from "../data/rooms.json";
import { exhibits } from "./exhibits";
import { RoomSchema, type Exhibit, type Room } from "./types";

export const rooms: Room[] = RoomSchema.array().parse(roomsData);

export const getRoom = (id: string | undefined): Room | undefined =>
  rooms.find((r) => r.id === id);

export const exhibitsInRoom = (roomId: string, list: Exhibit[] = exhibits): Exhibit[] =>
  list.filter((e) => e.room === roomId);
