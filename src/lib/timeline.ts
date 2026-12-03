import { exhibits } from "./exhibits";
import type { Exhibit } from "./types";

export const FIRST_YEAR = 2006;
export const LAST_YEAR = 2046;
export const PRESENT = 2026;

export interface TimelineStop {
  exhibit: Exhibit;
  /** position on the time axis: the year, nudged when two exhibits share it */
  at: number;
  /** alternating sides of the path */
  side: 1 | -1;
}

/** Exhibits in time order, with a distinct position each (exhibits are already sorted by year). */
export function timelineStops(list: Exhibit[] = exhibits): TimelineStop[] {
  const seen = new Map<number, number>();
  return list.map((exhibit, i) => {
    const dup = seen.get(exhibit.year) ?? 0;
    seen.set(exhibit.year, dup + 1);
    return { exhibit, at: exhibit.year + dup * 0.5, side: i % 2 === 0 ? -1 : 1 };
  });
}

export const clampYear = (y: number) => Math.min(LAST_YEAR, Math.max(FIRST_YEAR, y));

/** The stop nearest to a position in time, if one is close enough to be "in front of you". */
export function stopNear(stops: TimelineStop[], at: number, within = 1.2): number {
  let best = -1;
  let dist = Infinity;
  stops.forEach((s, i) => {
    const d = Math.abs(s.at - at);
    if (d < dist) {
      dist = d;
      best = i;
    }
  });
  return dist <= within ? best : -1;
}

export function eraOf(year: number) {
  return year === PRESENT ? "Présent" : year < PRESENT ? "Archive authentique" : "Souvenir du futur";
}
