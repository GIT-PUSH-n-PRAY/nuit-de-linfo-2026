// The museum's design system: one set of tokens per theme (room) and per era.
// Archives (≤ 2026) borrow from real 19th–20th-century galleries: painted plaster, wainscoting,
// laylights, brass. The Prospective bays (2027+) are what those rooms become: the same palette
// pushed into living walls, felt, perforated metal and lines of light.
// Read by the WebGL galleries (materials, lights, labels) and by the HTML interface (CSS vars).
import type { CSSProperties } from "react";
import type { RoomId } from "../lib/types";
import { FONTS } from "./fonts";

export type Era = "archives" | "future";
export const eraOf = (year: number): Era => (year <= 2026 ? "archives" : "future");

/** Relative luminance (0–1) of a #rrggbb colour. */
export function luminance(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const lin = (v: number) => {
    const x = v / 255;
    return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255);
}

/** Ink that reads on a surface of this colour: near-black on light ones, near-white on dark ones. */
export const inkOn = (hex: string) => (luminance(hex) > 0.18 ? "#1d1710" : "#f3f6fb");

/** A PBR finish: maps at `${map}_{color|normal|rough}.webp`, tinted by `color`, tiled every `tile` metres. */
export interface Finish {
  map: string;
  color: string;
  tile: number;
  /** use only the relief of the map, not its colour (a tinted plaster, a coloured felt…) */
  reliefOnly?: boolean;
  normalScale?: number;
  roughness?: number;
  metalness?: number;
}

export type CeilingKind = "laylight" | "beams" | "stars" | "lines";

export interface EraTokens {
  wall: Finish;
  /** lower wall panelling up to `dadoHeight` */
  dado?: Finish;
  dadoHeight?: number;
  /** a panel behind each exhibit (moss, felt, tiles…) */
  feature?: Finish;
  floor: Finish;
  /** how much the floor mirrors the room (0–1) */
  floorMirror: number;
  ceiling: { color: string; kind: CeilingKind };
  /** frames, rails, plinth caps */
  trim: { color: string; metalness: number; roughness: number };
  accent: string;
  /** colour temperature of the spotlights */
  light: string;
  fog: string;
  /** the wall label (tombstone) beside each exhibit */
  label: { card: string; ink: string; muted: string; rule: string };
  font: string;
  /** one sentence for the 2D pages and the drawer: what this part of the room looks like */
  motif: string;
}

export interface ThemeTokens {
  id: RoomId;
  /** the colour of the room's band in the rotunda and of its doorway */
  band: string;
  archives: EraTokens;
  future: EraTokens;
}

const T = "/textures/themes";
const CLASSIC = "/textures/classic";
const FUTURE = "/textures/future";

const brass = { color: "#b39462", metalness: 0.85, roughness: 0.5 };
const nickel = { color: "#c9ccd1", metalness: 1, roughness: 0.35 };
const titanium = { color: "#b9c2cc", metalness: 1, roughness: 0.4 };
const copper = { color: "#c07a4a", metalness: 1, roughness: 0.4 };

const cream = { card: "#f4efe6", ink: "#1d1710", muted: "#5b4f40", rule: "#b08d3c" };
const dark = (accent: string) => ({ card: "#0b111c", ink: "#f3f6fb", muted: "#a3b1c6", rule: accent });

const oakParquet: Finish = { map: `${CLASSIC}/floor`, color: "#a08a72", tile: 2.4 };
const oakPanel: Finish = { map: `${T}/oak`, color: "#8a6a48", tile: 1.6 };

export const THEMES: Record<RoomId, ThemeTokens> = {
  climat: {
    id: "climat",
    band: "#34d399",
    archives: {
      wall: { map: `${T}/plaster`, color: "#aebc9b", tile: 3, reliefOnly: true, normalScale: 0.6 },
      dado: oakPanel,
      dadoHeight: 1.15,
      floor: oakParquet,
      floorMirror: 0.25,
      ceiling: { color: "#e9e3d4", kind: "laylight" },
      trim: brass,
      accent: "#34d399",
      light: "#fff1d6",
      fog: "#1b2019",
      label: cream,
      font: FONTS.archives,
      motif: "Plâtre vert sauge, lambris de chêne et laiton, comme un cabinet de sciences naturelles.",
    },
    future: {
      wall: { map: `${T}/slats`, color: "#d9c8a6", tile: 2.2 },
      feature: { map: `${T}/moss`, color: "#ffffff", tile: 1.6 },
      floor: { map: `${T}/concrete`, color: "#b9c2b4", tile: 3, roughness: 0.6 },
      floorMirror: 0.45,
      ceiling: { color: "#1d2420", kind: "lines" },
      trim: titanium,
      accent: "#34d399",
      light: "#effff5",
      fog: "#0d1712",
      label: dark("#34d399"),
      font: FONTS.future,
      motif: "Murs végétaux et lames de bois clair, sous des lignes de lumière émeraude.",
    },
  },
  sante: {
    id: "sante",
    band: "#22d3ee",
    archives: {
      wall: { map: `${T}/plaster`, color: "#cfe0d8", tile: 3, reliefOnly: true, normalScale: 0.5 },
      dado: { map: `${T}/tiles`, color: "#ffffff", tile: 1.2 },
      dadoHeight: 1.5,
      floor: { map: `${T}/terrazzo`, color: "#e8e4dc", tile: 2.4, roughness: 0.45 },
      floorMirror: 0.35,
      ceiling: { color: "#f1f3ef", kind: "laylight" },
      trim: nickel,
      accent: "#22d3ee",
      light: "#f4f8ff",
      fog: "#1a2023",
      label: cream,
      font: FONTS.archives,
      motif: "Céladon et carreaux blancs d'un ancien amphithéâtre de médecine, sol en terrazzo.",
    },
    future: {
      wall: { map: `${T}/concrete`, color: "#eef2f5", tile: 3, normalScale: 0.4 },
      floor: { map: `${T}/marble_white`, color: "#dfe6ea", tile: 3, roughness: 0.3 },
      floorMirror: 0.6,
      ceiling: { color: "#e7edf1", kind: "lines" },
      trim: titanium,
      accent: "#22d3ee",
      light: "#f2fbff",
      fog: "#16202a",
      label: dark("#22d3ee"),
      font: FONTS.future,
      motif: "Panneaux blancs et lignes de lumière cyan d'un laboratoire de demain.",
    },
  },
  espace: {
    id: "espace",
    band: "#a5b4fc",
    archives: {
      wall: { map: `${T}/plaster`, color: "#27355e", tile: 3, reliefOnly: true, normalScale: 0.6 },
      dado: { ...oakPanel, color: "#5b4330" },
      dadoHeight: 1.1,
      floor: { ...oakParquet, color: "#6e5a46" },
      floorMirror: 0.3,
      ceiling: { color: "#0d1430", kind: "stars" },
      trim: brass,
      accent: "#a5b4fc",
      light: "#fff1d6",
      fog: "#0c1124",
      label: cream,
      font: FONTS.archives,
      motif: "Bleu nuit d'un vieil observatoire, plafond étoilé, instruments en laiton.",
    },
    future: {
      wall: { map: `${T}/marble_black`, color: "#9aa3c7", tile: 3, roughness: 0.25 },
      floor: { map: `${FUTURE}/floor`, color: "#3b4160", tile: 3.2 },
      floorMirror: 0.8,
      ceiling: { color: "#080b18", kind: "lines" },
      trim: titanium,
      accent: "#8b5cf6",
      light: "#ecf0ff",
      fog: "#06081a",
      label: dark("#a78bfa"),
      font: FONTS.future,
      motif: "Marbre noir et sol miroir, comme une plongée vers les abysses ou les étoiles.",
    },
  },
  societe: {
    id: "societe",
    band: "#f472b6",
    archives: {
      wall: { map: `${T}/brick_terracotta`, color: "#d9b8a4", tile: 2.4 },
      dado: oakPanel,
      dadoHeight: 0.95,
      floor: oakParquet,
      floorMirror: 0.25,
      ceiling: { color: "#efe4d6", kind: "laylight" },
      trim: brass,
      accent: "#f472b6",
      light: "#fff0dc",
      fog: "#21181a",
      label: cream,
      font: FONTS.archives,
      motif: "Brique terre cuite et bois chaud, une main courante en laiton tout le long.",
    },
    future: {
      wall: { map: `${T}/felt`, color: "#c98aa3", tile: 1.8, reliefOnly: true },
      feature: { map: `${T}/felt`, color: "#e3a868", tile: 1.8, reliefOnly: true },
      floor: { map: `${T}/concrete`, color: "#c7b4ad", tile: 3, roughness: 0.6 },
      floorMirror: 0.4,
      ceiling: { color: "#24181f", kind: "lines" },
      trim: titanium,
      accent: "#f472b6",
      light: "#fff4f8",
      fog: "#1a1016",
      label: dark("#f472b6"),
      font: FONTS.future,
      motif: "Feutre rose et ambre qui adoucit le son, pour que chacun s'entende.",
    },
  },
  inventions: {
    id: "inventions",
    band: "#fbbf24",
    archives: {
      wall: { map: `${T}/brick_workshop`, color: "#e6d2c2", tile: 2.4 },
      floor: { ...oakParquet, color: "#8c7259" },
      floorMirror: 0.2,
      ceiling: { color: "#3a2c22", kind: "beams" },
      trim: copper,
      accent: "#fbbf24",
      light: "#ffe9c4",
      fog: "#1f1812",
      label: cream,
      font: FONTS.archives,
      motif: "Brique d'atelier, poutres et lampes industrielles : le garage des inventeurs.",
    },
    future: {
      wall: { map: `${T}/perforated`, color: "#d08a55", tile: 1.6, metalness: 0.7, roughness: 0.35 },
      floor: { map: `${T}/concrete`, color: "#6d6660", tile: 3, roughness: 0.55 },
      floorMirror: 0.5,
      ceiling: { color: "#150f0b", kind: "lines" },
      trim: copper,
      accent: "#f59e0b",
      light: "#fff2df",
      fog: "#120c08",
      label: dark("#f59e0b"),
      font: FONTS.future,
      motif: "Tôle perforée cuivrée et lumière orange d'un atelier de prototypes.",
    },
  },
};

/** The rotunda: travertine, a white marble floor, a coffered dome. */
export const ROTUNDA = {
  wall: { map: `${CLASSIC}/wall`, color: "#f1ece2", tile: 3 } satisfies Finish,
  floor: { map: `${T}/marble_white`, color: "#ece8e1", tile: 3.5, roughness: 0.25 } satisfies Finish,
  inlay: { map: `${T}/marble_black`, color: "#ffffff", tile: 2, roughness: 0.2 } satisfies Finish,
  trim: brass,
  light: "#fff3df",
  fog: "#1c1a17",
  dome: "#efe8dc",
};

export const eraTokens = (room: RoomId, year: number) => THEMES[room][eraOf(year)];

/** CSS variables of a theme × era for the HTML interface. */
export function themeStyle(room: RoomId, era: Era): CSSProperties {
  const t = THEMES[room][era];
  return {
    "--room": `var(--color-${room})`,
    "--room-accent": t.accent,
    "--room-wall": t.wall.color,
    "--room-label": t.label.card,
    "--room-label-ink": t.label.ink,
  } as CSSProperties;
}
