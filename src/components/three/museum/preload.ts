// Start every download the museum needs as soon as its code arrives, before React mounts the scene,
// in priority order: the environment, finishes and pictures (the rooms) first, then the models.
import { useEnvironment, useGLTF } from "@react-three/drei";
import { preloadFont } from "troika-three-text";
import { FONTS } from "../../../design/fonts";
import { ROTUNDA, THEMES } from "../../../design/themes";
import { exhibits } from "../../../lib/exhibits";
import { loadTexture } from "../../../three/memoryMaterial";
import { PROPS } from "../../../data/props";
import { loadFinish } from "./finishes";
import type { Finish } from "../../../design/themes";

export const ENV_FILE = "/hdr/studio.hdr";

export const DECOR = {
  bust: "/models/decor/marble_bust.glb",
  vase: "/models/decor/brass_vase_01.glb",
  whale: "/models/decor/bronze_whale.glb",
  bench: "/models/decor/painted_wooden_bench.glb",
  plant: "/models/decor/potted_plant_02.glb",
  industrialLamp: "/models/decor/hanging_industrial_lamp.glb",
  ceilingLamp: "/models/decor/modern_ceiling_lamp_01.glb",
  // the entrance: the forecourt's lamps, planters and seats, the hall's plants
  streetLamp: "/models/decor/street_lamp_01.glb",
  planter: "/models/decor/planter_box_01.glb",
  seating: "/models/decor/modular_street_seating.glb",
  hallPlant: "/models/decor/potted_plant_04.glb",
} as const;

/** Every Finish (an object with a `map`) anywhere in the design tokens. */
function finishes(node: unknown, out = new Map<string, Finish>()): Map<string, Finish> {
  if (node && typeof node === "object") {
    const f = node as Partial<Finish>;
    if (typeof f.map === "string") out.set(f.map, f as Finish);
    else for (const v of Object.values(node)) finishes(v, out);
  }
  return out;
}

/** the characters of the museum's labels, years and names */
const GLYPHS =
  " 0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyzàâäæçéèêëîïôöœùûüÿÀÂÆÇÉÈÊËÎÏÔŒÙÛÜ'’.,:;!?«»“”\"–—-→←↑↓·•°%&()/+×";

let started = false;

export function preloadMuseum() {
  if (started) return;
  started = true;
  // what every room shows first, in priority: the light, the walls and floors, the pictures...
  useEnvironment.preload({ files: ENV_FILE });
  // the 3D text fonts and their glyphs, before any label is built: otherwise every label of the
  // museum got its glyphs in the same frame, the moment the font arrived
  for (const font of Object.values(FONTS)) preloadFont({ font, characters: GLYPHS }, () => {});
  // the rotunda first (the room the visit opens in, behind the loading screen): its walls, floor
  // and dome, then its bust and vases; only then the five wings, whose bytes would otherwise share
  // the connection with it (on a phone network the rotunda waited ~15 s for them)
  const rotunda = [...finishes([ROTUNDA]).values()];
  const rest = [...finishes([THEMES]).values()].filter((f) => !rotunda.some((r) => r.map === f.map));
  const opening = Promise.allSettled(rotunda.map(loadFinish)).then(() => {
    useGLTF.preload(DECOR.bust);
    useGLTF.preload(DECOR.vase);
  });
  // ...then what every wing shows, then the 3D models, most of the bytes
  const models = new Set<string>([
    ...Object.values(DECOR),
    ...exhibits.flatMap((e) => (e.model3d ? [e.model3d] : [])),
    ...Object.values(PROPS).flatMap((list) => list.map((p) => p.model)),
  ]);
  void opening
    .then(() => Promise.allSettled([...rest.map(loadFinish), ...exhibits.map((e) => loadTexture(e.image))]))
    .then(() => {
      for (const url of models) useGLTF.preload(url);
    });
}
