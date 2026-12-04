// A design-system Finish (src/design/themes.ts) as a three.js PBR material.
// Geometry UVs are in metres / tile (see src/three/tiling.ts), so maps repeat at real-world scale.
import { use, useEffect, useMemo } from "react";
import * as THREE from "three";
import type { Finish } from "../../../design/themes";

export function urls(f: Finish) {
  return { map: `${f.map}_color.webp`, normalMap: `${f.map}_normal.webp`, roughnessMap: `${f.map}_rough.webp` };
}

function prepare(t: Record<string, THREE.Texture>) {
  for (const [key, tex] of Object.entries(t)) {
    if (tex.userData.prepared) continue;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 8;
    tex.colorSpace = key === "map" ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.userData.prepared = true;
    tex.needsUpdate = true;
  }
}

export interface FinishOptions {
  side?: THREE.Side;
  /** only used where the material has its own envMap; under scene.environment three uses scene.environmentIntensity */
  envMapIntensity?: number;
  /** overrides the finish's roughness (floors that mirror more) */
  roughness?: number;
  /**
   * Ignore the roughness map and use the flat roughness. Scanned floors have patches the map marks as
   * nearly mirror-smooth, which reflect the studio environment's softboxes as white blotches.
   */
  flatRoughness?: boolean;
}

type FinishMaps = Record<keyof ReturnType<typeof urls>, THREE.Texture>;
const loaded = new Map<string, Promise<FinishMaps>>();

/**
 * Loads a finish's three maps once; the promise is shared by every material using the finish and by
 * preloadMuseum, which waits for the finishes before it starts on the models.
 */
export function loadFinish(f: Finish): Promise<FinishMaps> {
  let p = loaded.get(f.map);
  if (!p) {
    const loader = new THREE.TextureLoader();
    p = Promise.all(
      Object.entries(urls(f)).map(async ([key, url]) => {
        const tex = await loader.loadAsync(url);
        // decoded now, off the main thread, not when first uploaded to the GPU
        await (tex.image as HTMLImageElement | null)?.decode?.().catch(() => {});
        return [key, tex] as const;
      }),
    ).then((entries) => Object.fromEntries(entries) as FinishMaps);
    loaded.set(f.map, p);
  }
  return p;
}

/** The three maps of a finish (colour, normal, roughness), set to tile. Suspends while they load. */
export function useFinishTextures(f: Finish) {
  const t = use(loadFinish(f));
  prepare(t);
  return t;
}

/** Suspends while the maps load. One material per finish, disposed with the component. */
export function useFinish(f: Finish, o: FinishOptions = {}): THREE.MeshStandardMaterial {
  const t = useFinishTextures(f);
  const material = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({
      map: f.reliefOnly ? null : t.map,
      normalMap: t.normalMap,
      normalScale: new THREE.Vector2(f.normalScale ?? 1, f.normalScale ?? 1),
      roughnessMap: o.flatRoughness ? null : t.roughnessMap,
      roughness: o.roughness ?? f.roughness ?? 1,
      metalness: f.metalness ?? 0,
      color: f.color,
      side: o.side ?? THREE.FrontSide,
      envMapIntensity: o.envMapIntensity ?? 0.2,
    });
    return m;
  }, [t, f, o.side, o.envMapIntensity, o.roughness, o.flatRoughness]);
  useEffect(() => () => material.dispose(), [material]);
  return material;
}

/**
 * A wall: never glossy enough to mirror the studio light. Glossy walls (Espace's dark glass) and
 * the shiny flecks of scanned roughness maps showed its grid softbox as a blurred square.
 */
export function useWallFinish(f: Finish): THREE.MeshStandardMaterial {
  return useFinish(f, { roughness: Math.max(0.65, f.roughness ?? 1), flatRoughness: true });
}

/** Plain metal for frames, rails and capitals. */
export function useTrim(trim: { color: string; metalness: number; roughness: number }) {
  const material = useMemo(
    () => new THREE.MeshStandardMaterial({ color: trim.color, metalness: trim.metalness, roughness: trim.roughness, envMapIntensity: 1 }),
    [trim.color, trim.metalness, trim.roughness],
  );
  useEffect(() => () => material.dispose(), [material]);
  return material;
}

/** Pointer handlers that make a surface opaque to clicks (a wall must not let a click through to the floor behind). */
export const blocker = {
  onClick: (e: { stopPropagation: () => void }) => e.stopPropagation(),
  onPointerMove: (e: { stopPropagation: () => void }) => e.stopPropagation(),
  onPointerOver: (e: { stopPropagation: () => void }) => e.stopPropagation(),
};
