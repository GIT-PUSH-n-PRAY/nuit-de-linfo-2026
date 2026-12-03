import { describe, expect, it } from "vitest";
import { exhibits } from "../lib/exhibits";
import { makeExhibit } from "../test/factories";
import {
  ENTRY_Z,
  EYE,
  HALF_WIDTH,
  museumLayout,
  stationView,
  walkView,
  wingAt,
  type MuseumLayout,
} from "./museumLayout";

const past = (id: string, year: number) => makeExhibit({ id, year, real: true });
const future = (id: string, year: number) => makeExhibit({ id, year });

describe("museumLayout", () => {
  const layout = museumLayout(exhibits);

  it("hangs every exhibit once, in time order, further away the later it is", () => {
    expect(layout.stations).toHaveLength(exhibits.length);
    const years = layout.stations.map((s) => s.exhibit.year);
    expect(years).toEqual([...years].sort((a, b) => a - b));
    const zs = layout.stations.map((s) => s.z);
    zs.slice(1).forEach((z, i) => expect(z).toBeLessThan(zs[i]!));
  });

  it("alternates the left and right walls", () => {
    layout.stations.forEach((s, i) => expect(s.side).toBe(i % 2 === 0 ? -1 : 1));
  });

  it("hangs artworks higher above a 3D vitrine", () => {
    // every exhibit has a model since V4: compare with a copy that has none
    const withModel = museumLayout([exhibits[0]!]).stations[0]!;
    const flat = museumLayout([{ ...exhibits[0]!, model3d: undefined }]).stations[0]!;
    expect(exhibits[0]!.model3d).toBeDefined();
    expect(withModel.artY).toBeGreaterThan(flat.artY);
  });

  it("opens the 2026 gateway between the archives and the observatory", () => {
    expect(layout.threshold).not.toBeNull();
    const lastArchive = layout.stations.filter((s) => s.wing === "archives").at(-1)!;
    const firstFuture = layout.stations.find((s) => s.wing === "observatoire")!;
    expect(layout.threshold!).toBeLessThan(lastArchive.z);
    expect(layout.threshold!).toBeGreaterThan(firstFuture.z);
    expect(layout.segments.map((s) => s.wing)).toEqual(["archives", "observatoire"]);
  });

  it("covers the whole corridor with segments, from the entrance to the far wall", () => {
    expect(layout.segments[0]!.zStart).toBe(ENTRY_Z);
    expect(layout.segments.at(-1)!.zEnd).toBe(layout.endZ);
    expect(layout.segments[0]!.zEnd).toBe(layout.segments[1]!.zStart);
  });

  it("puts columns inside the walls, never in the gateway, each depth once", () => {
    for (const c of layout.columns) {
      expect(c.z).toBeLessThanOrEqual(ENTRY_Z - 0.5);
      expect(c.z).toBeGreaterThanOrEqual(layout.endZ + 0.5);
      expect(Math.abs(c.z - layout.threshold!)).toBeGreaterThanOrEqual(1.4);
      expect(c.wing).toBe(c.z > layout.threshold! ? "archives" : "observatoire");
    }
    const keys = layout.columns.map((c) => Math.round(c.z * 10));
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("has no gateway for a single-wing room, and all its columns belong to that wing", () => {
    const single = museumLayout([future("a-2030", 2030), future("b-2040", 2040), future("c-2045", 2045)]);
    expect(single.threshold).toBeNull();
    expect(single.segments).toHaveLength(1);
    expect(single.columns.length).toBeGreaterThan(0);
    expect(single.columns.every((c) => c.wing === "observatoire")).toBe(true);
  });

  it("sorts its input and handles an empty gallery", () => {
    const sorted = museumLayout([past("b-2010", 2010), past("a-2010", 2010), past("c-2008", 2008)]);
    expect(sorted.stations.map((s) => s.exhibit.id)).toEqual(["c-2008", "a-2010", "b-2010"]);
    const empty = museumLayout([]);
    expect(empty.stations).toEqual([]);
    expect(empty.segments).toEqual([]);
  });
});

describe("wingAt", () => {
  const layout = museumLayout(exhibits);
  const archives = layout.segments[0]!;
  const observatory = layout.segments[1]!;

  it.each([
    ["inside the archives", (archives.zStart + archives.zEnd) / 2, "archives"],
    ["inside the observatory", (observatory.zStart + observatory.zEnd) / 2, "observatoire"],
    ["in front of the entrance", ENTRY_Z + 5, "archives"],
    ["behind the far wall", layout.endZ - 5, "observatoire"],
  ])("is right %s", (_label, z, wing) => {
    expect(wingAt(layout, z)).toBe(wing);
  });

  it("defaults to the archives for an empty layout", () => {
    const empty: MuseumLayout = { stations: [], segments: [], threshold: null, endZ: 0, columns: [] };
    expect(wingAt(empty, -3)).toBe("archives");
  });
});

describe("camera views", () => {
  const layout = museumLayout(exhibits);

  it("looks at a station from across the corridor, slightly towards the entrance", () => {
    for (const s of layout.stations) {
      const { position, target } = stationView(s);
      expect(Math.sign(position.x)).toBe(-s.side);
      expect(target.x).toBeCloseTo(s.side * (HALF_WIDTH - 1.2));
      expect(position.z).toBeGreaterThan(s.z);
      expect(target.z).toBe(s.z);
      // a 3D vitrine is looked at lower than a framed artwork
      expect(target.y).toBe(s.exhibit.model3d ? 2.2 : s.artY - 0.15);
    }
  });

  it("walks at eye height, looking down the corridor", () => {
    const { position, target } = walkView(-10);
    expect(position.toArray()).toEqual([0, EYE, -10]);
    expect(target.z).toBeLessThan(position.z);
  });
});
