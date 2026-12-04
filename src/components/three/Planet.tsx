import { useMemo, useRef } from "react";
import { useFrame, type ThreeElements } from "@react-three/fiber";
import * as THREE from "three";
import { getHaloTexture } from "../../three/halo";

const planetVertex = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vObj;
  varying vec3 vView;
  void main() {
    vObj = position;
    vNormal = normalize(normalMatrix * normal);
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    vView = -mv.xyz;
    gl_Position = projectionMatrix * mv;
  }
`;
const planetFragment = /* glsl */ `
  uniform vec3 uA;
  uniform vec3 uB;
  uniform float uTime;
  uniform float uGlow;
  varying vec3 vNormal;
  varying vec3 vObj;
  varying vec3 vView;
  void main() {
    vec3 p = normalize(vObj);
    float bands = sin(p.y * 9.0 + sin(p.x * 4.0 + uTime * 0.25) * 1.8 + sin(p.z * 3.0) * 1.2) * 0.5 + 0.5;
    vec3 base = mix(uA, uB, bands);
    vec3 n = normalize(vNormal);
    float light = clamp(dot(n, normalize(vec3(-0.6, 0.5, 0.7))), 0.0, 1.0);
    float fres = pow(1.0 - abs(dot(n, normalize(vView))), 2.4);
    vec3 col = base * (0.18 + 0.82 * light) + mix(uA, vec3(1.0), 0.35) * fres * (0.9 + uGlow * 1.4);
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

type Props = ThreeElements["group"] & {
  colors: [string, string];
  radius?: number;
  /** 0 = calm, 1 = highlighted */
  glow?: number;
  spin?: boolean;
  /** fraction of this universe's memories restored, drawn as a golden ring */
  restored?: number;
};

/** A small world for each universe: banded shader sphere, fresnel rim, halo, orbit ring. */
export function Planet({ colors, radius = 1, glow = 0, spin = false, restored, children, ...group }: Props) {
  const sphere = useRef<THREE.Mesh>(null);
  const material = useMemo(
    () =>
      // greenskill-ok GS-3D-05: lives with the cosmos canvas, freed with its context
      new THREE.ShaderMaterial({
        uniforms: {
          uA: { value: new THREE.Color(colors[0]) },
          uB: { value: new THREE.Color(colors[1]) },
          uTime: { value: 0 },
          uGlow: { value: glow },
        },
        vertexShader: planetVertex,
        fragmentShader: planetFragment,
        toneMapped: false,
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [colors[0], colors[1]],
  );

  useFrame((_, dt) => {
    const u = material.uniforms;
    if (u.uTime && spin) u.uTime.value += dt;
    if (u.uGlow) u.uGlow.value += (glow - u.uGlow.value) * (1 - Math.exp(-dt * 6));
    if (sphere.current && spin) sphere.current.rotation.y += dt * 0.12;
  });

  return (
    <group {...group}>
      <mesh ref={sphere} material={material}>
        <sphereGeometry args={[radius, 48, 32]} />
      </mesh>
      <sprite scale={radius * (3.6 + glow * 0.8)}>
        <spriteMaterial
          map={getHaloTexture()}
          color={colors[0]}
          transparent
          opacity={0.32 + glow * 0.25}
          depthWrite={false}
          blending={THREE.AdditiveBlending}
          toneMapped={false}
        />
      </sprite>
      <mesh rotation={[1.25, 0.2, 0]}>
        <torusGeometry args={[radius * 1.55, radius * 0.012, 8, 128]} />
        <meshBasicMaterial color={colors[1]} transparent opacity={0.45} toneMapped={false} />
      </mesh>
      {restored !== undefined && restored > 0 && (
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <torusGeometry args={[radius * 1.28, radius * 0.035, 8, 128, Math.PI * 2 * Math.min(1, restored)]} />
          <meshBasicMaterial color="#fbbf24" toneMapped={false} />
        </mesh>
      )}
      {children}
    </group>
  );
}
