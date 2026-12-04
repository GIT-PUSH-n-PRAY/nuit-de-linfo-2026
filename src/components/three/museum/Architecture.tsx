// The building around the exhibits: for each wing, a PBR floor, textured walls and ceiling,
// instanced columns, baseboards and skylights; walls close both ends so the floor never ends in the void;
// an open luminous threshold marks 2026 between the archives and the observatory without blocking the vista.
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { Text } from "@react-three/drei";
import * as THREE from "three";
import { DISPLAY_FONT } from "../../../three/memoryMaterial";
import { ENTRY_Z, HALF_WIDTH, HEIGHT, STEP, type MuseumLayout, type Segment } from "../../../three/museumLayout";
import { tiledBox, tiledPlane } from "../../../three/tiling";
import { useWingMaterials } from "./useWingMaterials";

const W = HALF_WIDTH * 2;
const SKY_GEO = new THREE.PlaneGeometry(2.4, 1.3);
const BEAM_GEO = new THREE.BoxGeometry(W, 0.28, 0.32);

function Columns({
  zs,
  archives,
  accent,
  wall,
  trim,
}: {
  zs: number[];
  archives: boolean;
  accent: string;
  wall: THREE.Material;
  trim: THREE.Material;
}) {
  const body = useRef<THREE.InstancedMesh>(null);
  const cap = useRef<THREE.InstancedMesh>(null);
  const strip = useRef<THREE.InstancedMesh>(null);
  const count = zs.length * 2;
  const geo = useMemo(
    () =>
      archives
        ? {
            body: tiledBox(0.7, HEIGHT, 0.5, 2.5),
            cap: new THREE.BoxGeometry(0.86, 0.22, 0.62),
            strip: null,
          }
        : {
            body: new THREE.BoxGeometry(0.26, HEIGHT, 0.7),
            cap: null,
            strip: new THREE.BoxGeometry(0.03, HEIGHT - 1.4, 0.04),
          },
    [archives],
  );
  useEffect(
    () => () => {
      geo.body.dispose();
      geo.cap?.dispose();
      geo.strip?.dispose();
    },
    [geo],
  );

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    let i = 0;
    for (const z of zs) {
      for (const side of [-1, 1]) {
        const x = side * (HALF_WIDTH - (archives ? 0.25 : 0.35));
        body.current?.setMatrixAt(i, m.makeTranslation(x, HEIGHT / 2, z));
        if (cap.current) {
          cap.current.setMatrixAt(i * 2, m.makeTranslation(x, HEIGHT - 0.35, z));
          cap.current.setMatrixAt(i * 2 + 1, m.makeTranslation(x, 0.11, z));
        }
        strip.current?.setMatrixAt(
          i,
          m.makeTranslation(x - side * 0.15, HEIGHT / 2, z + 0.36),
        );
        i++;
      }
    }
    for (const r of [body, cap, strip]) {
      if (r.current) {
        r.current.instanceMatrix.needsUpdate = true;
        r.current.computeBoundingSphere();
      }
    }
  }, [zs, archives, count, geo]);

  if (!count) return null;
  return (
    <>
      <instancedMesh
        ref={body}
        args={[geo.body, undefined, count]}
        material={archives ? wall : trim}
        frustumCulled={false}
      />
      {geo.cap && (
        <instancedMesh
          ref={cap}
          args={[geo.cap, undefined, count * 2]}
          material={trim}
          frustumCulled={false}
        />
      )}
      {geo.strip && (
        <instancedMesh ref={strip} args={[geo.strip, undefined, count]} frustumCulled={false}>
          <meshBasicMaterial color={accent} toneMapped={false} />
        </instancedMesh>
      )}
    </>
  );
}

function Skylights({
  zs,
  lightColor,
  beamMaterial,
}: {
  zs: number[];
  lightColor: string;
  beamMaterial: THREE.Material;
}) {
  const skyRef = useRef<THREE.InstancedMesh>(null);
  const beamRef = useRef<THREE.InstancedMesh>(null);

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const qSky = new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0));
    const qId = new THREE.Quaternion();
    const s1 = new THREE.Vector3(1, 1, 1);

    zs.forEach((z, i) => {
      skyRef.current?.setMatrixAt(
        i,
        m.compose(new THREE.Vector3(0, HEIGHT - 0.01, z), qSky, s1),
      );
      beamRef.current?.setMatrixAt(
        i,
        m.compose(new THREE.Vector3(0, HEIGHT - 0.15, z + STEP / 2), qId, s1),
      );
    });
    if (skyRef.current) skyRef.current.instanceMatrix.needsUpdate = true;
    if (beamRef.current) beamRef.current.instanceMatrix.needsUpdate = true;
  }, [zs]);

  if (!zs.length) return null;
  return (
    <>
      <instancedMesh ref={skyRef} args={[SKY_GEO, undefined, zs.length]} frustumCulled={false}>
        <meshBasicMaterial color={lightColor} toneMapped={false} />
      </instancedMesh>
      <instancedMesh
        ref={beamRef}
        args={[BEAM_GEO, undefined, zs.length]}
        material={beamMaterial}
        frustumCulled={false}
      />
    </>
  );
}

function WingSegment({
  segment,
  layout,
  accent,
}: {
  segment: Segment;
  layout: MuseumLayout;
  accent: string;
}) {
  const m = useWingMaterials(segment.wing);
  const archives = segment.wing === "archives";
  const zStart = archives ? segment.zStart + 4 : segment.zStart;
  const length = zStart - segment.zEnd;
  const mid = (zStart + segment.zEnd) / 2;

  const geo = useMemo(
    () => ({
      floor: tiledPlane(W, length, archives ? 2.4 : 3.2),
      wall: tiledPlane(length, HEIGHT, archives ? 3 : 5),
      ceiling: tiledPlane(W, length, archives ? 3 : 5),
      board: new THREE.BoxGeometry(0.05, 0.18, length),
      crown: new THREE.BoxGeometry(0.12, 0.12, length),
      line: new THREE.BoxGeometry(0.02, 0.025, length),
    }),
    [length, archives],
  );

  const floorMaterial = useMemo(
    () =>
      new THREE.MeshStandardMaterial({
        map: m.floor.map,
        normalMap: m.floor.normalMap,
        normalScale: new THREE.Vector2(0.55, 0.55),
        roughnessMap: m.floor.roughnessMap,
        envMap: m.floor.envMap,
        envMapIntensity: archives ? 0.5 : 0.95,
        color: m.floor.color,
        roughness: archives ? 0.55 : 0.28,
        metalness: archives ? 0.04 : 0.3,
      }),
    [m.floor, archives],
  );

  useEffect(
    () => () => {
      geo.floor.dispose();
      geo.wall.dispose();
      geo.ceiling.dispose();
      geo.board.dispose();
      geo.crown.dispose();
      geo.line.dispose();
      floorMaterial.dispose();
    },
    [geo, floorMaterial],
  );

  const columnZs = useMemo(
    () =>
      layout.columns
        .filter(
          (c) =>
            c.wing === segment.wing &&
            c.z <= segment.zStart &&
            c.z >= segment.zEnd,
        )
        .map((c) => c.z),
    [layout, segment],
  );
  const skyZs = useMemo(() => {
    const out: number[] = [];
    for (let z = segment.zStart - STEP / 2; z > segment.zEnd + 0.8; z -= STEP) {
      out.push(z);
    }
    return out;
  }, [segment]);

  return (
    <group>
      {/* PBR floor: IBL + normal/roughness maps in one pass (no full-scene mirror re-render) */}
      <mesh
        geometry={geo.floor}
        material={floorMaterial}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, 0, mid]}
      />

      {/* walls, ceiling */}
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh
            geometry={geo.wall}
            material={m.wall}
            position={[side * HALF_WIDTH, HEIGHT / 2, mid]}
            rotation={[0, -side * (Math.PI / 2), 0]}
          />
          <mesh
            geometry={geo.board}
            material={m.trim}
            position={[side * (HALF_WIDTH - 0.025), 0.09, mid]}
          />
          <mesh
            geometry={geo.crown}
            material={m.trim}
            position={[side * (HALF_WIDTH - 0.06), HEIGHT - 0.06, mid]}
          />
          {!archives && (
            <mesh
              geometry={geo.line}
              position={[side * (HALF_WIDTH - 0.06), 0.24, mid]}
            >
              <meshBasicMaterial color={accent} toneMapped={false} />
            </mesh>
          )}
        </group>
      ))}
      <mesh
        geometry={geo.ceiling}
        material={m.ceiling}
        position={[0, HEIGHT, mid]}
        rotation={[Math.PI / 2, 0, 0]}
      />

      <Skylights
        zs={skyZs}
        lightColor={m.light}
        beamMaterial={archives ? m.wall : m.trim}
      />

      <Columns
        zs={columnZs}
        archives={archives}
        accent={accent}
        wall={m.wall}
        trim={m.trim}
      />
    </group>
  );
}

/** A wall closing one end of the gallery, in the material of the wing it closes. */
function EndWall({
  segment,
  z,
  facing,
}: {
  segment: Segment;
  z: number;
  facing: 1 | -1;
}) {
  const m = useWingMaterials(segment.wing);
  const geo = useMemo(() => tiledPlane(W, HEIGHT, 3), []);
  useEffect(() => () => geo.dispose(), [geo]);
  return (
    <group position={[0, 0, z]}>
      <mesh
        geometry={geo}
        material={m.wall}
        position={[0, HEIGHT / 2, 0]}
        rotation={[0, facing === 1 ? 0 : Math.PI, 0]}
      />
      <mesh material={m.trim} position={[0, 0.09, facing * 0.03]}>
        <boxGeometry args={[W, 0.18, 0.05]} />
      </mesh>
    </group>
  );
}

/**
 * Open 2026 threshold ribbon: flush side ribs, overhead cornice band, and a luminous floor line.
 * Keeps the entire corridor width clear so no bulkhead or veil blocks the view from 2006.
 */
function Gateway({ z, accent }: { z: number; accent: string }) {
  const past = useWingMaterials("archives");
  const future = useWingMaterials("observatoire");
  const ribX = HALF_WIDTH - 0.14;
  const bandY = HEIGHT - 0.34;
  return (
    <group position={[0, 0, z]}>
      {[-1, 1].map((side) => (
        <group key={side} position={[side * ribX, 0, 0]}>
          <mesh material={past.trim} position={[0, (HEIGHT - 0.68) / 2, 0.18]}>
            <boxGeometry args={[0.24, HEIGHT - 0.68, 0.32]} />
          </mesh>
          <mesh material={future.trim} position={[0, (HEIGHT - 0.68) / 2, -0.18]}>
            <boxGeometry args={[0.24, HEIGHT - 0.68, 0.32]} />
          </mesh>
          <mesh position={[-side * 0.13, (HEIGHT - 0.8) / 2, 0]}>
            <boxGeometry args={[0.035, HEIGHT - 0.9, 0.06]} />
            <meshBasicMaterial color="#fbbf24" toneMapped={false} />
          </mesh>
        </group>
      ))}

      {/* High flush cornice band */}
      <mesh material={past.trim} position={[0, bandY, 0.16]}>
        <boxGeometry args={[W - 0.08, 0.52, 0.3]} />
      </mesh>
      <mesh material={future.trim} position={[0, bandY, -0.16]}>
        <boxGeometry args={[W - 0.08, 0.52, 0.3]} />
      </mesh>
      <mesh position={[0, bandY - 0.27, 0]}>
        <boxGeometry args={[W - 0.3, 0.03, 0.08]} />
        <meshBasicMaterial color="#fbbf24" toneMapped={false} />
      </mesh>

      {/* Luminous floor threshold line */}
      <mesh position={[0, 0.014, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[W - 0.4, 0.12]} />
        <meshBasicMaterial color="#fbbf24" toneMapped={false} />
      </mesh>

      <Text
        font={DISPLAY_FONT}
        fontSize={0.3}
        position={[0, bandY, 0.33]}
        color="#2c1d06"
        anchorX="center"
        anchorY="middle"
      >
        2026 — PRÉSENT
      </Text>
      <Text
        font={DISPLAY_FONT}
        fontSize={0.3}
        position={[0, bandY, -0.33]}
        rotation={[0, Math.PI, 0]}
        color={accent}
        anchorX="center"
        anchorY="middle"
      >
        2026 — PRÉSENT
      </Text>
    </group>
  );
}

export function Architecture({
  layout,
  accent,
}: {
  layout: MuseumLayout;
  accent: string;
}) {
  const first = layout.segments[0];
  const last = layout.segments[layout.segments.length - 1];
  return (
    <>
      {layout.segments.map((s) => (
        <WingSegment
          key={s.wing + s.zStart}
          segment={s}
          layout={layout}
          accent={accent}
        />
      ))}
      {first && <EndWall segment={first} z={ENTRY_Z + 4} facing={-1} />}
      {last && <EndWall segment={last} z={layout.endZ} facing={1} />}
      {layout.threshold !== null && <Gateway z={layout.threshold} accent={accent} />}
    </>
  );
}
