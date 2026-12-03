import { describe, expect, it } from "vitest";
import { makeExhibit } from "../test/factories";
import { clampYear, eraOf, FIRST_YEAR, LAST_YEAR, stopNear, timelineStops } from "./timeline";

describe("timelineStops", () => {
  const list = [
    makeExhibit({ id: "a-2010", year: 2010 }),
    makeExhibit({ id: "b-2010", year: 2010 }),
    makeExhibit({ id: "c-2030", year: 2030 }),
  ];

  it("nudges exhibits that share a year so each stop has its own position", () => {
    expect(timelineStops(list).map((s) => s.at)).toEqual([2010, 2010.5, 2030]);
  });

  it("alternates sides of the path", () => {
    expect(timelineStops(list).map((s) => s.side)).toEqual([-1, 1, -1]);
  });

  it("uses the museum exhibits by default", () => {
    expect(timelineStops().length).toBeGreaterThan(0);
  });
});

describe("clampYear", () => {
  it.each([
    [1990, FIRST_YEAR],
    [2020, 2020],
    [2100, LAST_YEAR],
  ])("clamps %i to %i", (input, expected) => {
    expect(clampYear(input)).toBe(expected);
  });
});

describe("stopNear", () => {
  const stops = timelineStops([
    makeExhibit({ id: "a-2010", year: 2010 }),
    makeExhibit({ id: "b-2020", year: 2020 }),
  ]);

  it.each([
    [2010.4, 0],
    [2019, 1],
    [2015, -1],
  ])("at %d returns stop %i", (at, expected) => {
    expect(stopNear(stops, at)).toBe(expected);
  });

  it("honours a custom distance", () => {
    expect(stopNear(stops, 2015, 5)).toBe(0);
  });

  it("returns -1 when there are no stops", () => {
    expect(stopNear([], 2020)).toBe(-1);
  });
});

describe("eraOf", () => {
  it.each([
    [2026, "Présent"],
    [2012, "Archive authentique"],
    [2040, "Souvenir du futur"],
  ])("labels %i as %s", (year, label) => {
    expect(eraOf(year)).toBe(label);
  });
});
