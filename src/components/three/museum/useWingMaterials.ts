// Real PBR materials for the two wings, from the CC0 texture sets in public/textures
// (see src/data/credits.json). Suspends while the textures load.
import { useEffect, useMemo } from "react";
import { useEnvironment, useTexture } from "@react-three/drei";
import * as THREE from "three";
import type { Wing } from "../../../lib/era";

const DIR: Record<Wing, string> = { archives: "/textures/classic", observatoire: "/textures/future" };

function urls(wing: Wing) {
  const d = DIR[wing];
  return {
    wallMap: `${d}/wall_color.webp`,
    wallNormal: `${d}/wall_normal.webp`,
    wallRough: `${d}/wall_rough.webp`,
    floorMap: `${d}/floor_color.webp`,
    floorNormal: `${d}/floor_normal.webp`,
    floorRough: `${d}/floor_rough.webp`,
    trimNormal: `${d}/trim_normal.webp`,
    trimRough: `${d}/trim_rough.webp`,
  };
}

export interface WingMaterials {
  wall: THREE.MeshStandardMaterial;
  ceiling: THREE.MeshStandardMaterial;
  /** brushed brass in the archives, brushed titanium in the observatory */
  trim: THREE.MeshStandardMaterial;
  /** maps for the reflective floor (MeshReflectorMaterial is created where the floor is) */
  floor: { map: THREE.Texture; normalMap: THREE.Texture; roughnessMap: THREE.Texture; envMap: THREE.Texture; color: string; mirror: number };
  glass: THREE.MeshPhysicalMaterial;
  /** light of the spots and skylights */
  light: string;
  fog: string;
}

/** Reflections: the warm museum interior for the archives, a neutral studio for the cold observatory. */
// both wings under the neutral studio light: the museum HDR turned every warm surface orange
const ENV: Record<Wing, string> = { archives: "/hdr/studio.hdr", observatoire: "/hdr/studio.hdr" };

export function useWingMaterials(wing: Wing): WingMaterials {
  const t = useTexture(urls(wing));
  const env = useEnvironment({ files: ENV[wing] });

  const materials = useMemo(() => {
    for (const [key, tex] of Object.entries(t)) {
      tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
      tex.anisotropy = 8;
      tex.colorSpace = key.endsWith("Map") ? THREE.SRGBColorSpace : THREE.NoColorSpace;
      tex.needsUpdate = true;
    }
    const archives = wing === "archives";
    const wall = new THREE.MeshStandardMaterial({
      // the observatory keeps only the slate's relief and roughness, on a cold basalt colour
      map: archives ? t.wallMap : null,
      normalMap: t.wallNormal,
      normalScale: new THREE.Vector2(archives ? 1 : 0.35, archives ? 1 : 0.35),
      roughnessMap: t.wallRough,
      color: archives ? "#f1efea" : "#262d3a",
      roughness: 1,
      metalness: 0,
      envMap: env,
      envMapIntensity: archives ? 0.22 : 0.3,
    });
    const ceiling = wall.clone();
    ceiling.color.set(archives ? "#d9ccb6" : "#1c222d");
    const trim = new THREE.MeshStandardMaterial({
      normalMap: t.trimNormal,
      roughnessMap: t.trimRough,
      color: archives ? "#c9a24e" : "#b9c2cc",
      envMap: env,
      envMapIntensity: archives ? 0.9 : 1.2,
      metalness: 1,
      roughness: archives ? 0.55 : 0.4,
    });
    const glass = new THREE.MeshPhysicalMaterial({
      color: "#ffffff",
      metalness: 0,
      roughness: 0.04,
      transparent: true,
      opacity: archives ? 0.12 : 0.18,
      clearcoat: 1,
      envMap: env,
      envMapIntensity: 1.6,
      depthWrite: false,
    });
    return {
      wall,
      ceiling,
      trim,
      glass,
      floor: {
        map: t.floorMap,
        normalMap: t.floorNormal,
        roughnessMap: t.floorRough,
        envMap: env,
        color: archives ? "#8f8578" : "#3f4554",
        mirror: archives ? 0.18 : 0.7,
      },
      light: archives ? "#fff3db" : "#e6f4ff",
      fog: archives ? "#1b1916" : "#05070d",
    };
  }, [t, wing, env]);

  useEffect(
    () => () => {
      materials.wall.dispose();
      materials.ceiling.dispose();
      materials.trim.dispose();
      materials.glass.dispose();
    },
    [materials],
  );
  return materials;
}
