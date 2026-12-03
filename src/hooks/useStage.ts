import { useMatches } from "react-router";
import { getExhibit } from "../lib/exhibits";
import { getRoom } from "../lib/rooms";

/**
 * What the cosmos behind the interface should show on this page. Each route declares it in
 * its router `handle`; pages without one (défis…) get the quiet starfield.
 */
export type Stage = "portal" | "constellation" | "room" | "exhibit" | "timeline" | "hall" | "casino" | "content";

/** Routes that bring their own full-screen WebGL scene: the cosmos pauses underneath. */
export const COVERED_STAGES: readonly Stage[] = ["timeline", "hall", "room", "casino"];

export const DEFAULT_NEBULA: [string, string] = ["#38BDF8", "#8B5CF6"];

export function useStage() {
  const matches = useMatches();
  const last = matches[matches.length - 1];
  const stage = (last?.handle as { stage?: Stage } | undefined)?.stage ?? "content";
  const params = last?.params ?? {};

  const roomId = params.roomId ?? getExhibit(params.exhibitId)?.room;
  const room = getRoom(roomId);
  const nebula: [string, string] = room?.nebula ?? DEFAULT_NEBULA;

  return { stage, roomId: room?.id ?? null, nebula, covered: COVERED_STAGES.includes(stage) };
}
