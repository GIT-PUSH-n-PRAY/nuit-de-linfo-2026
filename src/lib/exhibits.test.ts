import { existsSync, statSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { exhibits, getExhibit, parseExhibits, relatedExhibits } from "./exhibits";
import { rooms, exhibitsInRoom } from "./rooms";
import { tours, next, prev } from "./tours";
import { searchExhibits } from "./search";

const valid = {
  id: "test-2030",
  title: "Test",
  year: 2030,
  room: "climat",
  inventor: "Moi",
  summary: "Résumé.",
  story: "Histoire.",
  image: "/media/test-2030.webp",
  imageAlt: "Une image",
  tags: [],
  real: false,
};

describe("exhibit content", () => {
  it("has 15 to 20 exhibits", () => {
    expect(exhibits.length).toBeGreaterThanOrEqual(15);
    expect(exhibits.length).toBeLessThanOrEqual(20);
  });

  it("has unique ids", () => {
    expect(new Set(exhibits.map((e) => e.id)).size).toBe(exhibits.length);
  });

  it("puts 3 or 4 exhibits in every room", () => {
    for (const room of rooms) {
      const n = exhibitsInRoom(room.id).length;
      expect(n, room.id).toBeGreaterThanOrEqual(3);
      expect(n, room.id).toBeLessThanOrEqual(4);
    }
  });

  it("keeps stories between 80 and 150 words", () => {
    for (const e of exhibits) {
      const words = e.story.split(/\s+/).filter(Boolean).length;
      expect(words, e.id).toBeGreaterThanOrEqual(80);
      expect(words, e.id).toBeLessThanOrEqual(150);
    }
  });

  it("marks only exhibits up to 2026 as real", () => {
    for (const e of exhibits) {
      if (e.real) expect(e.year, e.id).toBeLessThanOrEqual(2026);
      else expect(e.year, e.id).toBeGreaterThan(2026);
    }
  });

  it("uses each hall slot at most once", () => {
    const slots = exhibits.flatMap((e) => (e.hallSlot ? [e.hallSlot] : []));
    expect(new Set(slots).size).toBe(slots.length);
  });

  it("is sorted by year", () => {
    const years = exhibits.map((e) => e.year);
    expect(years).toEqual([...years].sort((a, b) => a - b));
  });
});

describe("parseExhibits", () => {
  it("rejects an id that does not match the file name", () => {
    expect(() => parseExhibits({ "../data/exhibits/autre.json": valid })).toThrow(/does not match/);
  });

  it("rejects a video without captions", () => {
    const bad = { ...valid, video: "/media/test.mp4" };
    expect(() => parseExhibits({ "../data/exhibits/test-2030.json": bad })).toThrow(/captions/);
  });

  it("keeps extra keys added by défi modules", () => {
    const [e] = parseExhibits({ "../data/exhibits/test-2030.json": { ...valid, defiScore: 42 } });
    expect(e).toMatchObject({ defiScore: 42 });
  });
});

describe("tours", () => {
  it("only reference existing exhibits", () => {
    for (const t of tours) for (const id of t.exhibits) expect(getExhibit(id), `${t.id} → ${id}`).toBeDefined();
  });

  it("has an express tour with one exhibit per room", () => {
    const express = tours.find((t) => t.id === "express");
    const roomsVisited = express?.exhibits.map((id) => getExhibit(id)?.room);
    expect(new Set(roomsVisited).size).toBe(rooms.length);
  });

  it("navigates next and previous", () => {
    const [first, second] = tours[0]!.exhibits;
    expect(next(tours[0]!.id, first!)).toBe(second);
    expect(prev(tours[0]!.id, second!)).toBe(first);
    expect(prev(tours[0]!.id, first!)).toBeUndefined();
  });
});

describe("search and related", () => {
  it("finds by inventor, ignoring accents", () => {
    expect(searchExhibits("charpentier").map((e) => e.id)).toContain("crispr-2012");
    expect(searchExhibits("ocean").map((e) => e.id)).toContain("carte-des-abysses-2033");
  });

  it("returns nothing for an empty query", () => {
    expect(searchExhibits("  ")).toEqual([]);
  });

  it("suggests related exhibits, never the exhibit itself", () => {
    const e = getExhibit("crispr-2012")!;
    const related = relatedExhibits(e);
    expect(related).toHaveLength(3);
    expect(related.map((r) => r.id)).not.toContain(e.id);
  });
});

describe("3D models", () => {
  it("gives each exhibit its own model, present and under 2 MB", () => {
    for (const e of exhibits) {
      if (!e.model3d) continue;
      expect(e.model3d).toBe(`/models/exhibits/${e.id}.glb`);
      const file = `public${e.model3d}`;
      expect(existsSync(file), file).toBe(true);
      expect(statSync(file).size, file).toBeLessThan(2 * 1024 * 1024);
    }
  });
});
