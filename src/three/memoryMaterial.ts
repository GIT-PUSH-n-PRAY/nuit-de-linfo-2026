// One material for every exhibit image shown in WebGL (hall, timeline, 3D view).
// The image itself stays flat and sharp; only its frame and the camera move.
// uFaded 1 → 0: a fading memory (washed-out colour, a band that slips now and then) coming back.
import { useEffect, useState } from "react";
import * as THREE from "three";

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uHasMap;
  uniform vec3 uTint;
  uniform float uFaded;
  uniform float uTime;
  uniform float uOpacity;
  varying vec2 vUv;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

  void main() {
    vec2 uv = vUv;
    float f = uFaded;
    // now and then one horizontal band slips sideways: the glitch moves, the picture stays crisp
    float band = step(0.975, hash(vec2(floor(uv.y * 14.0), floor(uTime * 1.2)))) * f;
    uv.x += band * 0.012;
    vec3 col = uHasMap > 0.5 ? texture2D(uMap, uv).rgb : uTint;
    float g = dot(col, vec3(0.299, 0.587, 0.114));
    col = mix(col, vec3(g) * vec3(0.78, 0.88, 1.0), f * 0.85);
    col *= 1.0 - f * 0.18;
    col += band * vec3(0.0, 0.12, 0.18);
    gl_FragColor = vec4(col, uOpacity);
    #include <colorspace_fragment>
  }
`;

export interface MemoryUniforms {
  uMap: { value: THREE.Texture | null };
  uHasMap: { value: number };
  uTint: { value: THREE.Color };
  uFaded: { value: number };
  uTime: { value: number };
  uOpacity: { value: number };
}

export function createMemoryMaterial(opts: { tint?: string; transparent?: boolean } = {}) {
  const uniforms: MemoryUniforms = {
    uMap: { value: null },
    uHasMap: { value: 0 },
    uTint: { value: new THREE.Color(opts.tint ?? "#334155") },
    uFaded: { value: 0 },
    uTime: { value: 0 },
    uOpacity: { value: 1 },
  };
  // greenskill-ok GS-3D-05: shared materials cached for the app lifetime
  const material = new THREE.ShaderMaterial({
    uniforms: uniforms as unknown as Record<string, THREE.IUniform>,
    vertexShader,
    fragmentShader,
    transparent: opts.transparent ?? false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  return { material, uniforms };
}

export function setMemoryMap(uniforms: MemoryUniforms, texture: THREE.Texture | null) {
  uniforms.uMap.value = texture;
  uniforms.uHasMap.value = texture ? 1 : 0;
}

/* ------------------------------------------------------------------ */

const cache = new Map<string, Promise<THREE.Texture | null>>();

/** Loads (once per URL) an sRGB texture; resolves null if the file is missing. */
export function loadTexture(url: string): Promise<THREE.Texture | null> {
  let p = cache.get(url);
  if (!p) {
    p = new Promise((resolve) => {
      new THREE.TextureLoader().load(
        url,
        (t) => {
          t.colorSpace = THREE.SRGBColorSpace;
          t.anisotropy = 16; // three clamps it to what the GPU supports
          // decoded now, off the main thread, not when first uploaded to the GPU
          const img = t.image as HTMLImageElement | null;
          if (img?.decode) void img.decode().catch(() => {}).finally(() => resolve(t));
          else resolve(t);
        },
        undefined,
        () => resolve(null),
      );
    });
    cache.set(url, p);
  }
  return p;
}

/** Texture for a URL, null while loading or if the file does not exist. Never suspends. */
export function useImageTexture(url: string | undefined) {
  const [loaded, setLoaded] = useState<{ url: string; texture: THREE.Texture | null } | null>(null);
  useEffect(() => {
    if (!url) return;
    let alive = true;
    loadTexture(url).then((texture) => alive && setLoaded({ url, texture }));
    return () => {
      alive = false;
    };
  }, [url]);
  return loaded && loaded.url === url ? loaded.texture : null;
}

/** Default font for WebGL text (see src/design/fonts.ts for the whole set). */
export { FONTS } from "../design/fonts";
export const DISPLAY_FONT = "/fonts/fraunces-600.woff";
