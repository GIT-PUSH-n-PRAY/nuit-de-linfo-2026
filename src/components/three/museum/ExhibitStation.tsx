// One exhibit in the gallery. Archives: the picture in a bevelled brushed-brass frame over a cream
// mat, set back into the frame. Observatory: frameless, floating behind a glass slab with a lit
// edge in the room's colour. Exhibits with a hero model stand in a glass vitrine on a pedestal.
// The label is a small plaque docked on the wall or the pedestal, never floating in the air.
import { Suspense, useEffect, useMemo, useRef } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { Text, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { useReducedMotion } from "../../../hooks/useReducedMotion";
import { getRoom } from "../../../lib/rooms";
import { createMemoryMaterial, DISPLAY_FONT, setMemoryMap, useImageTexture } from "../../../three/memoryMaterial";
import { ART_H, ART_W, HALF_WIDTH, type Station } from "../../../three/museumLayout";
import { useWingMaterials, type WingMaterials } from "./useWingMaterials";

const BORDER = 0.16;

function bevelledFrame(w: number, h: number, border: number) {
  const outer = new THREE.Shape();
  outer.moveTo(-w / 2 - border, -h / 2 - border);
  outer.lineTo(w / 2 + border, -h / 2 - border);
  outer.lineTo(w / 2 + border, h / 2 + border);
  outer.lineTo(-w / 2 - border, h / 2 + border);
  outer.closePath();
  const hole = new THREE.Path();
  hole.moveTo(-w / 2, -h / 2);
  hole.lineTo(-w / 2, h / 2);
  hole.lineTo(w / 2, h / 2);
  hole.lineTo(w / 2, -h / 2);
  hole.closePath();
  outer.holes.push(hole);
  return new THREE.ExtrudeGeometry(outer, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.03, bevelSegments: 3, curveSegments: 1 });
}

interface StationProps {
  station: Station;
  faded: boolean;
  active: boolean;
  accent: string;
  onHover: (id: string | null) => void;
  onSelect: (id: string) => void;
}

function Artwork({ station, faded, active, accent, m, onHover, onSelect }: StationProps & { m: WingMaterials }) {
  const { exhibit } = station;
  const texture = useImageTexture(exhibit.image);
  const { material, uniforms } = useMemo(() => createMemoryMaterial({ tint: accent }), [accent]);
  const frame = useMemo(() => bevelledFrame(ART_W, ART_H, BORDER), []);
  const edge = useRef<THREE.MeshBasicMaterial>(null);
  const reduced = useReducedMotion();
  const archives = station.wing === "archives";

  useEffect(() => setMemoryMap(uniforms, texture), [texture, uniforms]);
  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => () => frame.dispose(), [frame]);

  useFrame((state, dt) => {
    uniforms.uFaded.value += ((faded ? 1 : 0) - uniforms.uFaded.value) * (reduced ? 1 : 1 - Math.exp(-dt * 2));
    if (!reduced) uniforms.uTime.value = state.clock.elapsedTime;
    const glow = archives ? (active ? 0.28 : 0) : active ? 1 : 0.45;
    if (edge.current) edge.current.opacity += (glow - edge.current.opacity) * (1 - Math.exp(-dt * 6));
  });

  const events = {
    onPointerOver: (e: ThreeEvent<PointerEvent>) => {
      e.stopPropagation();
      onHover(exhibit.id);
      document.body.style.cursor = "pointer";
    },
    onPointerOut: () => {
      onHover(null);
      document.body.style.cursor = "";
    },
    onClick: (e: ThreeEvent<MouseEvent>) => {
      e.stopPropagation();
      onSelect(exhibit.id);
    },
  };

  return archives ? (
    <group>
      <mesh position={[0, 0, 0.01]}>
        <planeGeometry args={[ART_W + 0.36, ART_H + 0.36]} />
        <meshStandardMaterial color="#efe6d4" roughness={0.9} />
      </mesh>
      <mesh material={material} position={[0, 0, 0.03]} {...events}>
        <planeGeometry args={[ART_W - 0.06, ART_H - 0.06]} />
      </mesh>
      <mesh geometry={frame} material={m.trim} position={[0, 0, 0]} scale={[1.07, 1.11, 1]} />
      {/* a thin line of light along the frame when the exhibit is the one being looked at */}
      <mesh position={[0, 0, -0.01]}>
        <planeGeometry args={[ART_W + 0.62, ART_H + 0.62]} />
        <meshBasicMaterial ref={edge} color={m.light} transparent opacity={0} toneMapped={false} />
      </mesh>
    </group>
  ) : (
    <group position={[0, 0, 0.14]}>
      <mesh material={material} {...events}>
        <planeGeometry args={[ART_W, ART_H]} />
      </mesh>
      <mesh material={m.glass} position={[0, 0, 0.05]}>
        <boxGeometry args={[ART_W + 0.12, ART_H + 0.12, 0.03]} />
      </mesh>
      {/* lit edge in the room's colour */}
      <mesh position={[0, 0, -0.02]}>
        <planeGeometry args={[ART_W + 0.1, ART_H + 0.1]} />
        <meshBasicMaterial ref={edge} color={accent} transparent opacity={0.45} toneMapped={false} />
      </mesh>
      {/* standoffs to the slate */}
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sy) => (
          <mesh key={`${sx}${sy}`} material={m.trim} position={[sx * (ART_W / 2 - 0.12), sy * (ART_H / 2 - 0.12), -0.08]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.03, 0.03, 0.14, 12]} />
          </mesh>
        )),
      )}
    </group>
  );
}

function Plaque({ station, m, accent }: { station: Station; m: WingMaterials; accent: string }) {
  const archives = station.wing === "archives";
  const { exhibit } = station;
  return (
    <group>
      <mesh material={archives ? m.trim : undefined}>
        <boxGeometry args={[1.5, 0.36, 0.02]} />
        {!archives && <meshStandardMaterial color="#0b111c" metalness={0.4} roughness={0.25} />}
      </mesh>
      <Text font={DISPLAY_FONT} fontSize={0.075} position={[-0.68, 0.08, 0.012]} anchorX="left" anchorY="middle" color={archives ? "#2a1c06" : accent}>
        {String(exhibit.year)}
      </Text>
      <Text
        font={DISPLAY_FONT}
        fontSize={0.072}
        maxWidth={1.36}
        lineHeight={1.1}
        position={[-0.68, 0.02, 0.012]}
        anchorX="left"
        anchorY="top"
        color={archives ? "#1d1404" : "#e8eef8"}
      >
        {exhibit.title}
      </Text>
    </group>
  );
}

/** The hero model, normalised to fit its vitrine, turning slowly. */
function HeroModel({ url, onSelect, onHover, id }: { url: string; id: string; onSelect: (id: string) => void; onHover: (id: string | null) => void }) {
  const { scene } = useGLTF(url);
  const spin = useRef<THREE.Group>(null);
  const reduced = useReducedMotion();
  const { object, scale, offset } = useMemo(() => {
    const object = scene.clone(true);
    const box = new THREE.Box3().setFromObject(object);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const scale = 0.72 / Math.max(size.x, size.y, size.z, 1e-6);
    return { object, scale, offset: center.multiplyScalar(-scale) };
  }, [scene]);

  useFrame((_, dt) => {
    if (spin.current && !reduced) spin.current.rotation.y += dt * 0.35;
  });

  return (
    <group
      ref={spin}
      onPointerOver={(e) => {
        e.stopPropagation();
        onHover(id);
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        onHover(null);
        document.body.style.cursor = "";
      }}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(id);
      }}
    >
      <group position={offset} scale={scale}>
        <primitive object={object} />
      </group>
    </group>
  );
}

function Vitrine({ station, m, accent, onSelect, onHover }: { station: Station; m: WingMaterials; accent: string; onSelect: (id: string) => void; onHover: (id: string | null) => void }) {
  const archives = station.wing === "archives";
  const url = station.exhibit.model3d;
  return (
    <group>
      {/* pedestal */}
      <mesh material={archives ? m.wall : m.trim} position={[0, 0.5, 0]}>
        <boxGeometry args={[0.95, 1, 0.95]} />
      </mesh>
      <mesh material={m.trim} position={[0, 1.02, 0]}>
        <boxGeometry args={[1.02, 0.05, 1.02]} />
      </mesh>
      {!archives && (
        <mesh position={[0, 1.055, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <ringGeometry args={[0.36, 0.4, 48]} />
          <meshBasicMaterial color={accent} toneMapped={false} />
        </mesh>
      )}
      {/* glass case: brass edges in the archives, frameless in the observatory */}
      <mesh material={m.glass} position={[0, 1.55, 0]}>
        <boxGeometry args={[0.9, 0.95, 0.9]} />
      </mesh>
      {archives && (
        <>
          {[-1, 1].flatMap((sx) =>
            [-1, 1].map((sz) => (
              <mesh key={`${sx}${sz}`} material={m.trim} position={[sx * 0.45, 1.55, sz * 0.45]}>
                <boxGeometry args={[0.025, 0.95, 0.025]} />
              </mesh>
            )),
          )}
          {/* brass rails around the lid */}
          {[-1, 1].map((k) => (
            <group key={k}>
              <mesh material={m.trim} position={[0, 2.03, k * 0.45]}>
                <boxGeometry args={[0.93, 0.03, 0.03]} />
              </mesh>
              <mesh material={m.trim} position={[k * 0.45, 2.03, 0]}>
                <boxGeometry args={[0.03, 0.03, 0.93]} />
              </mesh>
            </group>
          ))}
        </>
      )}
      <Suspense fallback={null}>
        <group position={[0, 1.5, 0]}>
          {url && <HeroModel url={url} id={station.exhibit.id} onSelect={onSelect} onHover={onHover} />}
        </group>
      </Suspense>
    </group>
  );
}

export function ExhibitStation(props: StationProps) {
  const { station, accent } = props;
  const m = useWingMaterials(station.wing);
  const s = station.side;
  const hasModel = !!station.exhibit.model3d;
  const room = getRoom(station.exhibit.room);
  const tint = station.wing === "observatoire" ? (room?.nebula[0] ?? accent) : accent;
  // everything on the wall faces the middle of the corridor
  const wallRotation = -s * (Math.PI / 2);

  return (
    <group>
      <group position={[s * (HALF_WIDTH - 0.06), station.artY, station.z]} rotation={[0, wallRotation, 0]}>
        <Artwork {...props} accent={tint} m={m} />
        {!hasModel && (
          <group position={[0, -ART_H / 2 - 0.5, 0.02]}>
            <Plaque station={station} m={m} accent={tint} />
          </group>
        )}
      </group>
      {hasModel && (
        <group position={[s * (HALF_WIDTH - 1.75), 0, station.z]} rotation={[0, wallRotation, 0]}>
          <Vitrine station={station} m={m} accent={tint} onSelect={props.onSelect} onHover={props.onHover} />
          <group position={[0, 0.78, 0.5]} rotation={[-0.3, 0, 0]} scale={0.6}>
            <Plaque station={station} m={m} accent={tint} />
          </group>
        </group>
      )}
      {/* a pool of light on the floor under the exhibit */}
      <mesh position={[s * (HALF_WIDTH - 1.6), 0.012, station.z]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.35, 48]} />
        <meshBasicMaterial color={m.light} transparent opacity={0.07} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
}
