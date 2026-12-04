// "Relief holographique": the exhibit image on a 128×128 grid pushed out by its own (blurred)
// luminance, so every picture in the museum gets real depth. Colour is sampled at full
// resolution and never shaded down: the picture stays sharp, the light only adds a rim that
// follows the pointer. Turnable with the pointer or the arrow keys within gentle limits.
import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { Exhibit } from "../../lib/types";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { useOnScreen } from "../../hooks/useOnScreen";
import { useImageTexture } from "../../three/memoryMaterial";

const W = 3.2;
const H = W / 1.6;
const LIMIT = { x: 0.32, y: 0.55 };
const SEGMENTS = 128;

const vertexShader = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uDepth;
  varying vec2 vUv;
  varying vec3 vView;
  void main() {
    vUv = uv;
    // a very blurred mip level: smooth depth, no stair steps
    float l = dot(textureLod(uMap, uv, 4.5).rgb, vec3(0.299, 0.587, 0.114));
    float edge = smoothstep(0.0, 0.08, uv.x) * smoothstep(1.0, 0.92, uv.x) * smoothstep(0.0, 0.1, uv.y) * smoothstep(1.0, 0.9, uv.y);
    vec3 p = position + vec3(0.0, 0.0, (l - 0.4) * uDepth * edge);
    vec4 mv = modelViewMatrix * vec4(p, 1.0);
    vView = mv.xyz;
    gl_Position = projectionMatrix * mv;
  }
`;

const fragmentShader = /* glsl */ `
  uniform sampler2D uMap;
  uniform vec3 uLight;
  uniform vec3 uRimColor;
  uniform float uFaded;
  varying vec2 vUv;
  varying vec3 vView;
  void main() {
    vec3 col = texture2D(uMap, vUv).rgb;
    float g = dot(col, vec3(0.299, 0.587, 0.114));
    col = mix(col, vec3(g) * vec3(0.78, 0.88, 1.0), uFaded * 0.85);
    // rim light: surfaces turned away from the eye and towards the pointer's light catch it
    vec3 n = normalize(cross(dFdx(vView), dFdy(vView)));
    vec3 v = normalize(-vView);
    float rim = pow(1.0 - clamp(dot(n, v), 0.0, 1.0), 3.0);
    float facing = clamp(dot(n, normalize(uLight)), 0.0, 1.0);
    col += uRimColor * rim * (0.35 + facing) * 0.9;
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

interface Rotation {
  target: THREE.Vector2;
  touched: boolean;
  light: THREE.Vector2;
}

function Relief({ exhibit, restoring, rot, rimColor, onReady }: { exhibit: Exhibit; restoring: boolean; rot: Rotation; rimColor: string; onReady: () => void }) {
  const mesh = useRef<THREE.Mesh>(null);
  const texture = useImageTexture(exhibit.image);
  const reduced = useReducedMotion();
  const faded = useRef(restoring ? 1 : 0);
  const uniforms = useMemo(
    () => ({
      uMap: { value: null as THREE.Texture | null },
      uDepth: { value: 0.32 },
      uLight: { value: new THREE.Vector3(0.4, 0.5, 1) },
      uRimColor: { value: new THREE.Color(rimColor) },
      uFaded: { value: 0 },
    }),
    [rimColor],
  );
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms,
        vertexShader,
        fragmentShader,
        toneMapped: false,
      }),
    [uniforms],
  );

  useEffect(() => {
    uniforms.uMap.value = texture;
    if (texture) onReady();
  }, [texture, uniforms, onReady]);
  useEffect(() => () => material.dispose(), [material]);

  useFrame((state, dt) => {
    const m = mesh.current;
    if (!m) return;
    faded.current = Math.max(0, faded.current - dt / 1.6);
    uniforms.uFaded.value = reduced ? 0 : faded.current;
    const t = state.clock.elapsedTime;
    const gx = rot.touched || reduced ? rot.target.x : Math.sin(t * 0.5) * 0.1;
    const gy = rot.touched || reduced ? rot.target.y : Math.sin(t * 0.35) * 0.22;
    const k = reduced ? 1 : 1 - Math.exp(-dt * 6);
    m.rotation.x += (gx - m.rotation.x) * k;
    m.rotation.y += (gy - m.rotation.y) * k;
    uniforms.uLight.value.set(rot.light.x * 1.6, rot.light.y * 1.2, 0.8);
  });

  return (
    <mesh ref={mesh} material={material}>
      <planeGeometry args={[W, H, SEGMENTS, SEGMENTS]} />
    </mesh>
  );
}

export default function HolographicImage3D({ exhibit, restoring, rimColor, onReady }: { exhibit: Exhibit; restoring: boolean; rimColor: string; onReady: () => void }) {
  const rot = useMemo<Rotation>(() => ({ target: new THREE.Vector2(), touched: false, light: new THREE.Vector2(0.3, 0.4) }), []);
  const drag = useRef<{ x: number; y: number; rx: number; ry: number } | null>(null);
  // GreenSkill GS-3D-03: scrolled out of view, the relief stops drawing
  const [view, onScreen] = useOnScreen<HTMLDivElement>();
  const clamp = () => {
    rot.target.x = THREE.MathUtils.clamp(rot.target.x, -LIMIT.x, LIMIT.x);
    rot.target.y = THREE.MathUtils.clamp(rot.target.y, -LIMIT.y, LIMIT.y);
  };

  return (
    <div
      ref={view}
      tabIndex={0}
      role="group"
      aria-roledescription="relief holographique"
      aria-label={`${exhibit.imageAlt}. Relief en 3D : flèches pour le faire pivoter.`}
      className="absolute inset-0 cursor-grab touch-pan-y active:cursor-grabbing"
      onKeyDown={(e) => {
        const step = 0.1;
        const map: Record<string, [number, number]> = { ArrowLeft: [0, -step], ArrowRight: [0, step], ArrowUp: [-step, 0], ArrowDown: [step, 0] };
        const d = map[e.key];
        if (!d) return;
        e.preventDefault();
        rot.touched = true;
        rot.target.x += d[0];
        rot.target.y += d[1];
        clamp();
      }}
      onPointerDown={(e) => {
        rot.touched = true;
        drag.current = { x: e.clientX, y: e.clientY, rx: rot.target.x, ry: rot.target.y };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        rot.light.set(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
        const d = drag.current;
        if (!d) return;
        rot.target.y = d.ry + (e.clientX - d.x) * 0.006;
        rot.target.x = d.rx + (e.clientY - d.y) * 0.004;
        clamp();
      }}
      onPointerUp={() => (drag.current = null)}
    >
      <Canvas frameloop={onScreen ? "always" : "never"} camera={{ position: [0, 0, 3.05], fov: 38 }} dpr={[1, 2]} gl={{ antialias: true }} aria-hidden="true">
        <color attach="background" args={["#04060c"]} />
        <Relief exhibit={exhibit} restoring={restoring} rot={rot} rimColor={rimColor} onReady={onReady} />
      </Canvas>
    </div>
  );
}
