// The guided tour's itinerary: where Nova (the guide robot) stands at each stop, and where the
// visitor's camera stands to see both Nova and what Nova talks about. Built from the museum plan,
// so a new exhibit joins the tour by itself (its commentary comes from script.json).
//
// Order: a welcome next to the kiosk, then each wing in turn (a word at its doorway, then its
// exhibits along the timeline, 2006 → 2046), then MNÉMO's table, and goodbye.
import {
  ART_X,
  FRONT,
  fromBay,
  fromWing,
  GUIDE_STATION,
  MNEMO_STATION,
  PLINTH_R,
  yawTowards,
  type MuseumPlan,
  type Pose,
} from "../../three/museumPlan";
import { getExhibit } from "../../lib/exhibits";
import { getRoom } from "../../lib/rooms";
import type { RoomId } from "../../lib/types";

export type StopKind = "welcome" | "wing" | "exhibit" | "station" | "farewell";

export interface Stop {
  /** key of the commentary (script.json, cues.json) and of the audio files */
  id: string;
  kind: StopKind;
  /** the exhibit it presents */
  exhibit?: string;
  /** the wing it is in (-1: the rotunda) */
  wing: number;
  /** where Nova stands, and the way it faces (three.js rotation.y of a model looking down +z) */
  robot: { x: number; z: number; ry: number };
  /** where the visitor stands, and looks */
  view: Pose;
}

/** rotation.y that turns a model facing +z towards (bx, bz) */
export const faceTowards = (ax: number, az: number, bx: number, bz: number) => Math.atan2(bx - ax, bz - az);

const at = (p: { x: number; z: number }) => ({ x: p.x, z: p.z });

function stand(robot: { x: number; z: number }, view: { x: number; z: number }, look: { x: number; z: number }, pitch: number): Pick<Stop, "robot" | "view"> {
  return {
    robot: { ...robot, ry: faceTowards(robot.x, robot.z, view.x, view.z) },
    view: { x: view.x, z: view.z, yaw: yawTowards(view.x, view.z, look.x, look.z), pitch },
  };
}

/** Where Nova waits before the tour, and goes back to after it: beside the kiosk. */
export function homeOf(): { x: number; z: number; ry: number } {
  const g = GUIDE_STATION;
  const r = Math.hypot(g.x, g.z);
  const a = Math.atan2(g.x, -g.z) + 0.16;
  const x = (r - 0.9) * Math.sin(a);
  const z = -(r - 0.9) * Math.cos(a);
  return { x, z, ry: faceTowards(x, z, 0, 0) };
}

export function buildStops(plan: MuseumPlan): Stop[] {
  const stops: Stop[] = [];
  const g = GUIDE_STATION;
  const r = Math.hypot(g.x, g.z);
  const a = Math.atan2(g.x, -g.z);
  const ring = (radius: number, angle: number) => ({ x: radius * Math.sin(angle), z: -radius * Math.cos(angle) });

  // welcome: beside the kiosk, turned towards the visitor, who sees both
  const robot0 = ring(r - 1.1, a + 0.17);
  const view0 = ring(r - 4.9, a + 0.06);
  stops.push({ id: "welcome", kind: "welcome", wing: -1, ...stand(robot0, view0, { x: (robot0.x + g.x) / 2, z: (robot0.z + g.z) / 2 }, -0.1) });

  for (const w of plan.wings) {
    // at the doorway: Nova a few steps into the room, the visitor on the threshold looking down it
    const robot = at(fromWing(w, 0.85, -FRONT - 4.4));
    const view = at(fromWing(w, -0.25, -FRONT - 1.2));
    stops.push({ id: `wing-${w.room}`, kind: "wing", wing: w.index, ...stand(robot, view, at(fromWing(w, 0.2, -FRONT - 9)), -0.02) });
    for (const b of w.bays) {
      // beside the vitrine, on the label's side, the visitor back in the middle of the room
      const robotB = at(fromBay(b, ART_X + 1.6, 0, 2.9));
      const viewB = at(fromBay(b, ART_X + 0.45, 0, 5.6));
      const lookB = at(fromBay(b, ART_X + 0.55, 0, 0));
      // level: the picture above and Nova, head to toe, beside it
      stops.push({ id: b.exhibit.id, kind: "exhibit", exhibit: b.exhibit.id, wing: w.index, ...stand(robotB, viewB, lookB, 0) });
    }
  }

  const m = MNEMO_STATION;
  const robotM = { x: m.x + 1.05, z: m.z - 0.95 };
  const viewM = { x: m.x - 0.35, z: m.z - 3.7 };
  stops.push({ id: "mnemo", kind: "station", wing: -1, ...stand(robotM, viewM, { x: m.x + 0.45, z: m.z }, -0.1) });
  stops.push({ id: "farewell", kind: "farewell", wing: -1, ...stand(robotM, viewM, { x: robotM.x, z: robotM.z }, -0.06) });
  return stops;
}

/**
 * Nova walks straight lines, through the doorways (museumPlan.route). In the rotunda a straight
 * line may cross the plinth in its centre: this adds a waypoint that goes round it.
 */
export function aroundPlinth(a: { x: number; z: number }, b: { x: number; z: number }): { x: number; z: number }[] {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const len2 = dx * dx + dz * dz;
  if (len2 < 1e-6) return [];
  const t = Math.max(0, Math.min(1, -(a.x * dx + a.z * dz) / len2));
  const cx = a.x + dx * t;
  const cz = a.z + dz * t;
  const d = Math.hypot(cx, cz);
  const clear = PLINTH_R + 0.9;
  if (d >= clear || t <= 0 || t >= 1) return [];
  // push the closest point out, on its own side of the centre (or to the left of the way when dead on)
  const nx = d > 1e-3 ? cx / d : -dz / Math.sqrt(len2);
  const nz = d > 1e-3 ? cz / d : dx / Math.sqrt(len2);
  return [{ x: nx * (clear + 0.3), z: nz * (clear + 0.3) }];
}

/** What the tour bar shows for a stop. */
export function stopLabel(s: Stop | undefined): string {
  if (!s) return "";
  if (s.kind === "welcome") return "Bienvenue";
  if (s.kind === "farewell") return "Au revoir";
  if (s.kind === "station") return "La Table du Temps";
  if (s.kind === "wing") return getRoom(s.id.replace(/^wing-/, "") as RoomId)?.name ?? "";
  const e = getExhibit(s.exhibit);
  return e ? `${e.title}, ${e.year}` : "";
}
