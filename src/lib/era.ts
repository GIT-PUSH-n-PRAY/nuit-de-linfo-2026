import { PRESENT } from "./timeline";

/** The museum's two wings: what has happened (2006–2026) and what might (2027–2046). */
export type Wing = "archives" | "observatoire";

export const wingOf = (year: number): Wing => (year <= PRESENT ? "archives" : "observatoire");

export const WINGS: Record<Wing, { name: string; years: string }> = {
  archives: { name: "L'Aile des Archives", years: "2006–2026" },
  observatoire: { name: "L'Observatoire Prospectif", years: "2027–2046" },
};
