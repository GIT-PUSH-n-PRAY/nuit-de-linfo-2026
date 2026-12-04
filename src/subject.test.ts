// The brief of La Nuit de l'Info 2026 ("La Nuit de l'Info 2026 - Sujet.pdf"), as checks: however the
// museum grows, it must keep answering it.
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { PROPS } from "./data/props";
import { exhibits } from "./lib/exhibits";
import { exhibitsInRoom, rooms } from "./lib/rooms";
import { tours } from "./lib/tours";

const routes = readFileSync("src/router.tsx", "utf8");
const pub = (url: string) => existsSync(`public${url}`);

describe("« votre musée des réussites de l'Humanité »", () => {
  it("tells what happened between 2006 and 2046, from both ends", () => {
    const years = exhibits.map((e) => e.year);
    expect(Math.min(...years)).toBeGreaterThanOrEqual(2006);
    expect(Math.min(...years)).toBeLessThanOrEqual(2010);
    expect(Math.max(...years)).toBeLessThanOrEqual(2046);
    expect(Math.max(...years)).toBeGreaterThanOrEqual(2040);
  });

  it("shows real achievements (up to 2026) and the future the travellers glimpsed, in every room", () => {
    for (const room of rooms) {
      const list = exhibitsInRoom(room.id);
      expect(list.some((e) => e.real), room.id).toBe(true);
      expect(list.some((e) => !e.real), room.id).toBe(true);
    }
  });

  it("names who made each one: savants, inventors, collectives, engaged teams", () => {
    for (const e of exhibits) expect(e.inventor.trim().length, e.id).toBeGreaterThan(2);
  });

  it("keeps a room for happy accidents and Lépine-style inventions", () => {
    expect(rooms.some((r) => /hasard/i.test(r.name) && /lépine/i.test(r.description))).toBe(true);
  });
});

describe("« visites guidées, salles thématiques, collections insolites, expositions permanentes ou éphémères »", () => {
  it("has thematic rooms, each with its exhibits", () => {
    expect(rooms.length).toBeGreaterThanOrEqual(4);
    for (const room of rooms) expect(exhibitsInRoom(room.id).length, room.id).toBeGreaterThanOrEqual(3);
  });

  it("offers guided tours of existing exhibits", () => {
    expect(tours.length).toBeGreaterThanOrEqual(2);
    const ids = new Set(exhibits.map((e) => e.id));
    for (const t of tours) for (const id of t.exhibits) expect(ids.has(id), `${t.id}: ${id}`).toBe(true);
  });

  it("shows an unusual collection of period objects in every room", () => {
    for (const room of rooms) {
      expect(PROPS[room.id].length, room.id).toBeGreaterThan(0);
      for (const p of PROPS[room.id]) expect(pub(p.model), p.model).toBe(true);
    }
  });

  it("has a permanent collection and an ephemeral exhibition", () => {
    for (const path of ['"salles"', '"hall-3d"', '"frise"', '"visites"', '"expo-temporaire"']) expect(routes).toContain(`path: ${path}`);
  });
});

describe("« un musée ouvert à toutes et tous, accessible au plus grand nombre »", () => {
  it("has an accessible guided tour", () => {
    expect(tours.some((t) => t.accessible)).toBe(true);
  });

  it("describes every picture and narrates every exhibit", () => {
    for (const e of exhibits) {
      expect(e.imageAlt.length, e.id).toBeGreaterThan(10);
      expect(pub(e.image), e.image).toBe(true);
      expect(pub(e.audio ?? `/audio/${e.id}.mp3`), `${e.id} audio guide`).toBe(true);
    }
  });

  it("keeps a 2D view of the 3D hall for visitors without WebGL or who prefer it", () => {
    const hall = readFileSync("src/routes/Hall3D.tsx", "utf8");
    expect(hall).toMatch(/view2d \|\| !hasWebGL\(\)\) return <HallList/);
  });
});
