// Lookups over rooms and tours (content rules themselves live in exhibits.test.ts).
import { describe, expect, it } from "vitest";
import { makeExhibit } from "../test/factories";
import { exhibitsInRoom, getRoom, roomJump, rooms, roomYear } from "./rooms";
import { getTour, next, prev, stepOf, tours } from "./tours";

describe("rooms", () => {
  it("finds a room by id", () => {
    const first = rooms[0]!;
    expect(getRoom(first.id)).toBe(first);
  });

  it.each([undefined, "nowhere"])("returns undefined for %s", (id) => {
    expect(getRoom(id)).toBeUndefined();
  });

  it("filters any exhibit list by room", () => {
    const list = [makeExhibit({ id: "a", room: "sante" }), makeExhibit({ id: "b", room: "espace" })];
    expect(exhibitsInRoom("sante", list).map((e) => e.id)).toEqual(["a"]);
  });

  it.each(rooms.map((r) => [r.id]))("lands a jump into %s on the median year of its exhibits", (id) => {
    const years = exhibitsInRoom(id).map((e) => e.year).sort((a, b) => a - b);
    const year = roomYear(id);
    expect(years).toContain(year);
    expect(years.filter((y) => y < year).length).toBeLessThanOrEqual(years.filter((y) => y > year).length);
  });

  it("lands an empty room in 2026, and jumps in the room's nebula colour", () => {
    expect(roomYear("nowhere")).toBe(2026);
    const room = rooms[0]!;
    expect(roomJump(room)).toEqual({ year: roomYear(room.id), color: room.nebula[0] });
  });
});

describe("tours", () => {
  const tour = tours[0]!;
  const last = tour.exhibits[tour.exhibits.length - 1]!;

  it("finds a tour by id", () => {
    expect(getTour(tour.id)).toBe(tour);
    expect(getTour(undefined)).toBeUndefined();
  });

  it("gives the step of an exhibit, or -1", () => {
    expect(stepOf(tour.id, tour.exhibits[0]!)).toBe(0);
    expect(stepOf(tour.id, "not-in-tour")).toBe(-1);
    expect(stepOf("no-tour", tour.exhibits[0]!)).toBe(-1);
  });

  it("has no next step after the last exhibit", () => {
    expect(next(tour.id, last)).toBeUndefined();
  });

  it.each([next, prev])("%o returns undefined outside a tour", (step) => {
    expect(step("no-tour", last)).toBeUndefined();
    expect(step(tour.id, "not-in-tour")).toBeUndefined();
  });
});
