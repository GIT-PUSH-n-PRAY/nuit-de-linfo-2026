import Fuse from "fuse.js";
import { exhibits } from "./exhibits";
import type { Exhibit } from "./types";

const fuse = new Fuse(exhibits, {
  keys: [
    { name: "title", weight: 3 },
    { name: "inventor", weight: 2 },
    { name: "tags", weight: 2 },
    { name: "summary", weight: 1 },
  ],
  threshold: 0.35,
  ignoreLocation: true,
  ignoreDiacritics: true,
});

export function searchExhibits(query: string): Exhibit[] {
  const q = query.trim();
  if (!q) return [];
  return fuse.search(q).map((r) => r.item);
}
