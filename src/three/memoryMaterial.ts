// One material for every exhibit image shown in WebGL (hall, timeline, relief viewer).
// - uFaded 1 → 0: a fading memory (grey, chromatic aberration, static, scanlines) coming back
// - uDisplace > 0: the image pushes out of its plane by luminance ("relief" mode)
// - uShade > 0: flat lighting from screen-space derivatives, so the relief reads as volume
import { useEffect, useState } from "react";
import * as THREE from "three";

const vertexShader = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uDisplace;
  uniform float uHasMap;
  varying vec2 vUv;
  varying vec3 vPos;
  void main() {
    vUv = uv;
    vec3 p = position;
    if (uDisplace > 0.0 && uHasMap > 0.5) {
      // a blurred mip level: smooth relief instead of stair steps
      vec3 c = textureLod(uMap, uv, 3.5).rgb;
      float l = dot(c, vec3(0.299, 0.587, 0.114));
      // soften the edges so the plane stays attached to its frame
      float edge = smoothstep(0.0, 0.06, uv.x) * smoothstep(1.0, 0.94, uv.x) * smoothstep(0.0, 0.08, uv.y) * smoothstep(1.0, 0.92, uv.y);
      p.z += (l - 0.35) * uDisplace * edge;
    }
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vPos = mv.xyz;
    gl_Position = projectionMatrix * mv;
  }
`;

const fragmentShader = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uHasMap;
  uniform vec3 uTint;
  uniform float uFaded;
  uniform float uTime;
  uniform float uShade;
  uniform float uOpacity;
  varying vec2 vUv;
  varying vec3 vPos;

  float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }

  void main() {
    vec2 uv = vUv;
    float f = uFaded;
    // a few horizontal bands slip sideways now and then
    float band = step(0.965, hash(vec2(floor(uv.y * 22.0), floor(uTime * 1.5)))) * f;
    uv.x += band * 0.025;
    float ab = 0.007 * f;
    vec3 col = uTint;
    if (uHasMap > 0.5) {
      col = vec3(
        texture2D(uMap, uv + vec2(ab, 0.0)).r,
        texture2D(uMap, uv).g,
        texture2D(uMap, uv - vec2(ab, 0.0)).b
      );
    }
    float g = dot(col, vec3(0.299, 0.587, 0.114));
    col = mix(col, vec3(g) * vec3(0.72, 0.84, 1.0), f * 0.85);
    col *= 1.0 - f * 0.4;
    col += (hash(floor(uv * vec2(420.0, 240.0)) + floor(uTime * 12.0)) - 0.5) * 0.08 * f;
    col += sin(vUv.y * 420.0 + uTime * 3.0) * 0.02 * f;
    if (uShade > 0.0) {
      vec3 n = normalize(cross(dFdx(vPos), dFdy(vPos)));
      float d = clamp(dot(n, normalize(vec3(-0.35, 0.55, 1.0))), 0.0, 1.0);
      col *= mix(1.0, 0.5 + 0.65 * d, uShade);
    }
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
  uShade: { value: number };
  uDisplace: { value: number };
  uOpacity: { value: number };
}

export function createMemoryMaterial(opts: { tint?: string; displace?: number; shade?: number; transparent?: boolean } = {}) {
  const uniforms: MemoryUniforms = {
    uMap: { value: null },
    uHasMap: { value: 0 },
    uTint: { value: new THREE.Color(opts.tint ?? "#334155") },
    uFaded: { value: 0 },
    uTime: { value: 0 },
    uShade: { value: opts.shade ?? 0 },
    uDisplace: { value: opts.displace ?? 0 },
    uOpacity: { value: 1 },
  };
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
          t.anisotropy = 4;
          resolve(t);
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

/** Shared assets for WebGL text. Syne, copied into /public so troika can fetch it as woff. */
export const DISPLAY_FONT = "/fonts/syne-700.woff";
