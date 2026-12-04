// The /frise corridor: the museum gallery laid out on a time axis. Depth is time (YEAR_M metres a
// year), so walking is travelling through the years: the classical archives up to the 2026
// gateway, the observatory after it. Exhibits hang at their own year, alternating walls.
import { wingOf, type Wing } from "../lib/era";
import { FIRST_YEAR, LAST_YEAR, PRESENT, type TimelineStop } from "../lib/timeline";
import { ENTRY_Z, STEP, type MuseumLayout, type Station } from "./museumLayout";

export const YEAR_M = 3.8;
/** the camera walks this far before the year it is "at", so that year's exhibit is in view */
export const LEAD = 4;
const Z0 = ENTRY_Z - 6.5;

export const zOfYear = (year: number) => Z0 - (year - FIRST_YEAR) * YEAR_M;
export const yearOfZ = (z: number) => FIRST_YEAR + (Z0 - z) / YEAR_M;
/** camera depth for a year on the scrubber, and back */
export const cameraZ = (year: number) => zOfYear(year) + LEAD;
export const cameraYear = (z: number) => yearOfZ(z - LEAD);

export function chronoLayout(stops: TimelineStop[]): MuseumLayout {
  const stations: Station[] = stops.map((s) => ({
    exhibit: s.exhibit,
    wing: wingOf(s.exhibit.year),
    side: s.side,
    z: zOfYear(s.at),
    artY: s.exhibit.model3d ? 3.25 : 2.55,
  }));
  // the gateway stands half a year after 2026, so 2026 itself is still in the archives
  const threshold = zOfYear(PRESENT + 0.5);
  const endZ = zOfYear(LAST_YEAR) - 5;
  const segments = [
    { wing: "archives" as Wing, zStart: ENTRY_Z, zEnd: threshold },
    { wing: "observatoire" as Wing, zStart: threshold, zEnd: endZ },
  ];
  // a column every STEP along both walls, never behind an exhibit or inside the gateway
  const columns: { z: number; wing: Wing }[] = [];
  for (let z = ENTRY_Z - 2.5; z > endZ + 1; z -= STEP * 1.25) {
    if (stations.some((s) => Math.abs(s.z - z) < 2.1)) continue;
    if (Math.abs(z - threshold) < 1.6) continue;
    columns.push({ z, wing: z > threshold ? "archives" : "observatoire" });
  }
  return { stations, segments, threshold, endZ, columns };
}
