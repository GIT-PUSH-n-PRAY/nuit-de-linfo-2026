import toursData from "../data/tours.json";
import { TourSchema, type Tour } from "./types";

export const tours: Tour[] = TourSchema.array().parse(toursData);

export const getTour = (id: string | undefined): Tour | undefined =>
  tours.find((t) => t.id === id);

export function stepOf(tourId: string, exhibitId: string): number {
  return getTour(tourId)?.exhibits.indexOf(exhibitId) ?? -1;
}

export function next(tourId: string, exhibitId: string): string | undefined {
  const tour = getTour(tourId);
  const i = stepOf(tourId, exhibitId);
  return tour && i >= 0 ? tour.exhibits[i + 1] : undefined;
}

export function prev(tourId: string, exhibitId: string): string | undefined {
  const tour = getTour(tourId);
  const i = stepOf(tourId, exhibitId);
  return tour && i > 0 ? tour.exhibits[i - 1] : undefined;
}
