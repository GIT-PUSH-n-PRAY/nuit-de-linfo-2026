import type { Exhibit } from "../lib/types";

/** A valid exhibit; override only what the test is about. */
export function makeExhibit(overrides: Partial<Exhibit> = {}): Exhibit {
  return {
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
    ...overrides,
  };
}
