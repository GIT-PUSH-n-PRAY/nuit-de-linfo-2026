import { ExhibitSchema, type Exhibit } from "./types";

export function parseExhibits(modules: Record<string, unknown>): Exhibit[] {
  return Object.entries(modules)
    .map(([path, data]) => {
      const parsed = ExhibitSchema.safeParse(data);
      if (!parsed.success) {
        throw new Error(`Invalid exhibit ${path}: ${parsed.error.message}`);
      }
      const fileId = path.split("/").pop()?.replace(/\.json$/, "");
      if (parsed.data.id !== fileId) {
        throw new Error(`Exhibit id "${parsed.data.id}" does not match its file name ${path}`);
      }
      return parsed.data;
    })
    .sort((a, b) => a.year - b.year || a.id.localeCompare(b.id));
}

const modules = import.meta.glob("../data/exhibits/*.json", {
  eager: true,
  import: "default",
});

export const exhibits: Exhibit[] = parseExhibits(modules);

const byId = new Map(exhibits.map((e) => [e.id, e]));

export const getExhibit = (id: string | undefined): Exhibit | undefined =>
  id ? byId.get(id) : undefined;

/** Exhibits sharing the room or a tag, closest in time first. */
export function relatedExhibits(exhibit: Exhibit, limit = 3): Exhibit[] {
  return exhibits
    .filter((e) => e.id !== exhibit.id)
    .map((e) => ({
      e,
      score:
        (e.room === exhibit.room ? 2 : 0) +
        e.tags.filter((t) => exhibit.tags.includes(t)).length * 3 -
        Math.abs(e.year - exhibit.year) / 40,
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ e }) => e);
}
