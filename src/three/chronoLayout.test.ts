import { describe, expect, it } from "vitest";
import { FIRST_YEAR, LAST_YEAR, PRESENT, timelineStops } from "../lib/timeline";
import { cameraYear, cameraZ, chronoLayout, LEAD, YEAR_M, yearOfZ, zOfYear } from "./chronoLayout";
import { ENTRY_Z } from "./museumLayout";

describe("time axis", () => {
  it.each([FIRST_YEAR, 2017.5, PRESENT, LAST_YEAR])("year %d ↔ depth round-trips", (year) => {
    expect(yearOfZ(zOfYear(year))).toBeCloseTo(year);
    expect(cameraYear(cameraZ(year))).toBeCloseTo(year);
  });

  it("goes YEAR_M metres deeper each year, with the camera LEAD metres behind", () => {
    expect(zOfYear(2020) - zOfYear(2021)).toBeCloseTo(YEAR_M);
    expect(cameraZ(2020) - zOfYear(2020)).toBeCloseTo(LEAD);
    expect(zOfYear(FIRST_YEAR)).toBeLessThan(ENTRY_Z);
  });
});

describe("chronoLayout", () => {
  const stops = timelineStops();
  const layout = chronoLayout(stops);

  it("hangs each exhibit at its own year, on its own side", () => {
    layout.stations.forEach((station, i) => {
      expect(station.z).toBeCloseTo(zOfYear(stops[i]!.at));
      expect(station.side).toBe(stops[i]!.side);
      expect(station.wing).toBe(station.exhibit.year <= PRESENT ? "archives" : "observatoire");
    });
  });

  it("puts the gateway half a year after 2026, between the two wings", () => {
    expect(layout.threshold).toBeCloseTo(zOfYear(PRESENT + 0.5));
    expect(layout.segments).toEqual([
      { wing: "archives", zStart: ENTRY_Z, zEnd: layout.threshold },
      { wing: "observatoire", zStart: layout.threshold, zEnd: layout.endZ },
    ]);
    expect(layout.endZ).toBeLessThan(zOfYear(LAST_YEAR));
  });

  it("keeps columns away from exhibits and out of the gateway", () => {
    expect(layout.columns.length).toBeGreaterThan(0);
    for (const c of layout.columns) {
      for (const s of layout.stations) expect(Math.abs(s.z - c.z)).toBeGreaterThanOrEqual(2.1);
      expect(Math.abs(c.z - layout.threshold!)).toBeGreaterThanOrEqual(1.6);
      expect(c.wing).toBe(c.z > layout.threshold! ? "archives" : "observatoire");
    }
  });

  it("raises the artwork above a 3D vitrine", () => {
    // every exhibit has a model since V4: compare with a copy that has none
    const [first] = stops;
    const flatStop = { ...first!, exhibit: { ...first!.exhibit, model3d: undefined } };
    const withModel = chronoLayout([first!]).stations[0]!;
    const flat = chronoLayout([flatStop]).stations[0]!;
    expect(withModel.artY).toBeGreaterThan(flat.artY);
  });
});
