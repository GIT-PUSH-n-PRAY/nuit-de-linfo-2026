import { describe, expect, it } from "vitest";
import { cameraFor, hallExhibits, IMG_Y, proceduralSlots, R, roomAngle } from "./hallLayout";

describe("hall layout", () => {
  const slots = proceduralSlots();

  it("places every hall exhibit exactly once", () => {
    expect(slots.map((s) => s.exhibit.id).sort()).toEqual(hallExhibits.map((e) => e.id).sort());
  });

  it("puts holograms on the circle at eye height, facing the centre", () => {
    for (const { position, facing } of slots) {
      expect(Math.hypot(position.x, position.z)).toBeCloseTo(R);
      expect(position.y).toBe(IMG_Y);
      expect(facing.x).toBeCloseTo(-position.x / R);
      expect(facing.z).toBeCloseTo(-position.z / R);
    }
  });

  it("keeps the middle room opposite the entrance", () => {
    expect(roomAngle(2)).toBeCloseTo(Math.PI);
  });

  it("frames a slot from in front, looking at it", () => {
    const slot = slots[0]!;
    const cam = cameraFor(slot);
    expect(cam.target.equals(slot.position)).toBe(true);
    expect(Math.hypot(cam.position.x, cam.position.z)).toBeLessThan(R);
    expect(slot.position.y).toBe(IMG_Y); // cameraFor must not mutate the slot
  });
});
