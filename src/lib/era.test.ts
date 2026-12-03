import { describe, expect, it } from "vitest";
import { WINGS, wingOf } from "./era";

describe("wings of the museum", () => {
  it.each([
    [2006, "archives"],
    [2026, "archives"],
    [2027, "observatoire"],
    [2046, "observatoire"],
  ])("%i belongs to the %s wing", (year, wing) => {
    expect(wingOf(year)).toBe(wing);
  });

  it("names both wings with their years", () => {
    expect(WINGS.archives.years).toBe("2006–2026");
    expect(WINGS.observatoire.years).toBe("2027–2046");
  });
});
