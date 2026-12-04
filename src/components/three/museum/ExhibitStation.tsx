// One exhibit in the gallery. Shared geometries and centralized frame updates keep draw calls
// and JS overhead low across the 20-exhibit timeline corridor.
import { memo, Suspense, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import type { ThreeEvent } from "@react-three/fiber";
import { Text, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { getRoom } from "../../../lib/rooms";
import {
  createMemoryMaterial,
  DISPLAY_FONT,
  setMemoryMap,
  useImageTexture,
  type MemoryUniforms,
} from "../../../three/memoryMaterial";
import { ART_H, ART_W, HALF_WIDTH, type Station } from "../../../three/museumLayout";
import { useWingMaterials, type WingMaterials } from "./useWingMaterials";

const BORDER = 0.16;

function buildBevelledFrame(w: number, h: number, border: number) {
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
  return new THREE.ExtrudeGeometry(outer, {
    depth: 0.05,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.03,
    bevelSegments: 2,
    curveSegments: 1,
  });
}

function mergeSimpleBoxes(boxes: { size: [number, number, number]; pos: [number, number, number] }[]) {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  let vertexOffset = 0;

  for (const b of boxes) {
    const g = new THREE.BoxGeometry(...b.size);
    g.translate(...b.pos);
    const pos = g.getAttribute("position");
    const norm = g.getAttribute("normal");
    const uv = g.getAttribute("uv");
    const idx = g.getIndex();

    for (let i = 0; i < pos.count; i++) {
      positions.push(pos.getX(i), pos.getY(i), pos.getZ(i));
      normals.push(norm.getX(i), norm.getY(i), norm.getZ(i));
      uvs.push(uv.getX(i), uv.getY(i));
    }
    if (idx) {
      for (let i = 0; i < idx.count; i++) {
        indices.push(idx.getX(i) + vertexOffset);
      }
    }
    vertexOffset += pos.count;
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  merged.setAttribute("normal", new THREE.Float32BufferAttribute(normals, 3));
  merged.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  merged.setIndex(indices);
  return merged;
}

// Shared static geometries across all 20 stations
const MAT_GEO = new THREE.PlaneGeometry(ART_W + 0.36, ART_H + 0.36);
const ART_ARCHIVES_GEO = new THREE.PlaneGeometry(ART_W - 0.06, ART_H - 0.06);
const ART_OBS_GEO = new THREE.PlaneGeometry(ART_W, ART_H);
const FRAME_GEO = buildBevelledFrame(ART_W, ART_H, BORDER);
const ARCHIVES_EDGE_GEO = new THREE.PlaneGeometry(ART_W + 0.62, ART_H + 0.62);
const OBS_GLASS_GEO = new THREE.BoxGeometry(ART_W + 0.12, ART_H + 0.12, 0.03);
const OBS_EDGE_GEO = new THREE.PlaneGeometry(ART_W + 0.1, ART_H + 0.1);
const STANDOFF_GEO = new THREE.CylinderGeometry(0.03, 0.03, 0.14, 8);
const PLAQUE_GEO = new THREE.BoxGeometry(1.5, 0.36, 0.02);
const PEDESTAL_GEO = new THREE.BoxGeometry(0.95, 1, 0.95);
const PEDESTAL_TOP_GEO = new THREE.BoxGeometry(1.02, 0.05, 1.02);
const RING_GEO = new THREE.RingGeometry(0.36, 0.4, 32);
const VITRINE_GLASS_GEO = new THREE.BoxGeometry(0.9, 0.95, 0.9);
const FLOOR_POOL_GEO = new THREE.CircleGeometry(1.35, 32);
const ARCHIVES_MAT_MATERIAL = new THREE.MeshStandardMaterial({
  color: "#efe6d4",
  roughness: 0.9,
});
const OBS_PLAQUE_MATERIAL = new THREE.MeshStandardMaterial({
  color: "#0b111c",
  metalness: 0.4,
  roughness: 0.25,
});

const VITRINE_RAILS_GEO = mergeSimpleBoxes([
  { size: [0.025, 0.95, 0.025], pos: [-0.45, 1.55, -0.45] },
  { size: [0.025, 0.95, 0.025], pos: [-0.45, 1.55, 0.45] },
  { size: [0.025, 0.95, 0.025], pos: [0.45, 1.55, -0.45] },
  { size: [0.025, 0.95, 0.025], pos: [0.45, 1.55, 0.45] },
  { size: [0.93, 0.03, 0.03], pos: [0, 2.03, -0.45] },
  { size: [0.93, 0.03, 0.03], pos: [0, 2.03, 0.45] },
  { size: [0.03, 0.03, 0.93], pos: [-0.45, 2.03, 0] },
  { size: [0.03, 0.03, 0.93], pos: [0.45, 2.03, 0] },
]);

export interface StationRuntime {
  z: number;
  archives: boolean;
  faded: boolean;
  active: boolean;
  root: THREE.Group | null;
  spin: THREE.Group | null;
  plaque: THREE.Group | null;
  edge: THREE.MeshBasicMaterial | null;
  uniforms: MemoryUniforms;
}

export interface StationProps {
  station: Station;
  faded: boolean;
  active: boolean;
  accent: string;
  onHover: (id: string | null) => void;
  onSelect: (id: string) => void;
  registerRuntime?: (id: string, runtime: StationRuntime | null) => void;
}

function Artwork({
  station,
  accent,
  m,
  material,
  edgeRef,
  onHover,
  onSelect,
}: {
  station: Station;
  accent: string;
  m: WingMaterials;
  material: THREE.ShaderMaterial;
  edgeRef: React.RefObject<THREE.MeshBasicMaterial | null>;
  onHover: (id: string | null) => void;
  onSelect: (id: string) => void;
}) {
  const { exhibit } = station;
  const archives = station.wing === "archives";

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
      <mesh geometry={MAT_GEO} material={ARCHIVES_MAT_MATERIAL} position={[0, 0, 0.01]} />
      <mesh geometry={ART_ARCHIVES_GEO} material={material} position={[0, 0, 0.03]} {...events} />
      <mesh geometry={FRAME_GEO} material={m.trim} position={[0, 0, 0]} scale={[1.07, 1.11, 1]} />
      <mesh geometry={ARCHIVES_EDGE_GEO} position={[0, 0, -0.01]}>
        <meshBasicMaterial ref={edgeRef} color={m.light} transparent opacity={0} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  ) : (
    <group position={[0, 0, 0.14]}>
      <mesh geometry={ART_OBS_GEO} material={material} {...events} />
      <mesh geometry={OBS_GLASS_GEO} material={m.glass} position={[0, 0, 0.05]} />
      <mesh geometry={OBS_EDGE_GEO} position={[0, 0, -0.02]}>
        <meshBasicMaterial ref={edgeRef} color={accent} transparent opacity={0.45} depthWrite={false} toneMapped={false} />
      </mesh>
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sy) => (
          <mesh
            key={`${sx}${sy}`}
            geometry={STANDOFF_GEO}
            material={m.trim}
            position={[sx * (ART_W / 2 - 0.12), sy * (ART_H / 2 - 0.12), -0.08]}
            rotation={[Math.PI / 2, 0, 0]}
          />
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
      <mesh geometry={PLAQUE_GEO} material={archives ? m.trim : OBS_PLAQUE_MATERIAL} />
      <Text
        font={DISPLAY_FONT}
        fontSize={0.075}
        position={[-0.68, 0.08, 0.012]}
        anchorX="left"
        anchorY="middle"
        color={archives ? "#2a1c06" : accent}
      >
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

function HeroModel({
  url,
  id,
  spinRef,
  onSelect,
  onHover,
}: {
  url: string;
  id: string;
  spinRef: React.RefObject<THREE.Group | null>;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
}) {
  const { scene } = useGLTF(url);
  const { object, scale, offset } = useMemo(() => {
    const cloned = scene.clone(true);
    const box = new THREE.Box3().setFromObject(cloned);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const s = 0.72 / Math.max(size.x, size.y, size.z, 1e-6);
    return { object: cloned, scale: s, offset: center.multiplyScalar(-s) };
  }, [scene]);

  return (
    <group
      ref={spinRef}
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

function Vitrine({
  station,
  m,
  accent,
  spinRef,
  onSelect,
  onHover,
}: {
  station: Station;
  m: WingMaterials;
  accent: string;
  spinRef: React.RefObject<THREE.Group | null>;
  onSelect: (id: string) => void;
  onHover: (id: string | null) => void;
}) {
  const archives = station.wing === "archives";
  const url = station.exhibit.model3d;
  return (
    <group>
      <mesh geometry={PEDESTAL_GEO} material={archives ? m.wall : m.trim} position={[0, 0.5, 0]} />
      <mesh geometry={PEDESTAL_TOP_GEO} material={m.trim} position={[0, 1.02, 0]} />
      {!archives && (
        <mesh geometry={RING_GEO} position={[0, 1.055, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <meshBasicMaterial color={accent} toneMapped={false} />
        </mesh>
      )}
      <mesh geometry={VITRINE_GLASS_GEO} material={m.glass} position={[0, 1.55, 0]} />
      {archives && <mesh geometry={VITRINE_RAILS_GEO} material={m.trim} />}
      <Suspense fallback={null}>
        <group position={[0, 1.5, 0]}>
          {url && (
            <HeroModel
              url={url}
              id={station.exhibit.id}
              spinRef={spinRef}
              onSelect={onSelect}
              onHover={onHover}
            />
          )}
        </group>
      </Suspense>
    </group>
  );
}

export const ExhibitStation = memo(function ExhibitStation(props: StationProps) {
  const { station, faded, active, accent, registerRuntime } = props;
  const m = useWingMaterials(station.wing);
  const s = station.side;
  const hasModel = !!station.exhibit.model3d;
  const room = getRoom(station.exhibit.room);
  const tint = station.wing === "observatoire" ? (room?.nebula[0] ?? accent) : accent;
  const wallRotation = -s * (Math.PI / 2);

  const placeholderTint = station.wing === "archives" ? "#cfc6b4" : tint;
  const texture = useImageTexture(station.exhibit.image);
  const { material, uniforms } = useMemo(
    () => createMemoryMaterial({ tint: placeholderTint }),
    [placeholderTint],
  );
  useEffect(() => setMemoryMap(uniforms, texture), [texture, uniforms]);
  useEffect(() => () => material.dispose(), [material]);

  const rootRef = useRef<THREE.Group>(null);
  const spinRef = useRef<THREE.Group>(null);
  const plaqueRef = useRef<THREE.Group>(null);
  const edgeRef = useRef<THREE.MeshBasicMaterial>(null);

  const runtimeRef = useRef<StationRuntime>({
    z: station.z,
    archives: station.wing === "archives",
    faded,
    active,
    root: null,
    spin: null,
    plaque: null,
    edge: null,
    uniforms,
  });

  useLayoutEffect(() => {
    const rt = runtimeRef.current;
    rt.z = station.z;
    rt.archives = station.wing === "archives";
    rt.faded = faded;
    rt.active = active;
    rt.uniforms = uniforms;
    rt.root = rootRef.current;
    rt.spin = spinRef.current;
    rt.plaque = plaqueRef.current;
    rt.edge = edgeRef.current;
  });

  useLayoutEffect(() => {
    if (!registerRuntime) return;
    const id = station.exhibit.id;
    registerRuntime(id, runtimeRef.current);
    return () => registerRuntime(id, null);
  }, [registerRuntime, station.exhibit.id]);

  return (
    <group ref={rootRef}>
      <group
        position={[s * (HALF_WIDTH - 0.06), station.artY, station.z]}
        rotation={[0, wallRotation, 0]}
      >
        <Artwork
          station={station}
          accent={tint}
          m={m}
          material={material}
          edgeRef={edgeRef}
          onHover={props.onHover}
          onSelect={props.onSelect}
        />
        {!hasModel && (
          <group ref={plaqueRef} position={[0, -ART_H / 2 - 0.5, 0.02]}>
            <Plaque station={station} m={m} accent={tint} />
          </group>
        )}
      </group>
      {hasModel && (
        <group
          position={[s * (HALF_WIDTH - 1.75), 0, station.z]}
          rotation={[0, wallRotation, 0]}
        >
          <Vitrine
            station={station}
            m={m}
            accent={tint}
            spinRef={spinRef}
            onSelect={props.onSelect}
            onHover={props.onHover}
          />
          <group
            ref={plaqueRef}
            position={[0, 0.78, 0.5]}
            rotation={[-0.3, 0, 0]}
            scale={0.6}
          >
            <Plaque station={station} m={m} accent={tint} />
          </group>
        </group>
      )}
      <mesh
        geometry={FLOOR_POOL_GEO}
        position={[s * (HALF_WIDTH - 1.6), 0.012, station.z]}
        rotation={[-Math.PI / 2, 0, 0]}
      >
        <meshBasicMaterial
          color={m.light}
          transparent
          opacity={0.07}
          depthWrite={false}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
});
