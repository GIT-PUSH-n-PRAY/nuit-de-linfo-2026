// The building around the exhibits: for each wing, a reflective floor, textured walls and ceiling,
// columns, baseboards and skylights; walls close both ends so the floor never ends in the void;
// a gateway marks 2026 between the archives and the observatory.
import { useLayoutEffect, useMemo, useRef } from "react";
import { Text } from "@react-three/drei";
import { GatedReflector } from "../../../three/GatedReflector";
import * as THREE from "three";
import { DISPLAY_FONT } from "../../../three/memoryMaterial";
import { getHaloTexture } from "../../../three/halo";
import { ENTRY_Z, HALF_WIDTH, HEIGHT, STEP, type MuseumLayout, type Segment } from "../../../three/museumLayout";
import { tiledBox, tiledPlane } from "../../../three/tiling";
import { useWingMaterials } from "./useWingMaterials";

const W = HALF_WIDTH * 2;

function Columns({ zs, archives, accent, wall, trim }: { zs: number[]; archives: boolean; accent: string; wall: THREE.Material; trim: THREE.Material }) {
  const body = useRef<THREE.InstancedMesh>(null);
  const cap = useRef<THREE.InstancedMesh>(null);
  const strip = useRef<THREE.InstancedMesh>(null);
  const count = zs.length * 2;
  const geo = useMemo(
    () =>
      archives
        // greenskill-ok GS-3D-05: museum geometry lives as long as the museum canvas
        ? { body: tiledBox(0.7, HEIGHT, 0.5, 2.5), cap: new THREE.BoxGeometry(0.86, 0.22, 0.62), strip: null }
        : { body: new THREE.BoxGeometry(0.26, HEIGHT, 0.7), cap: null, strip: new THREE.BoxGeometry(0.03, HEIGHT - 1.4, 0.04) },
    [archives],
  );

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    let i = 0;
    for (const z of zs) {
      for (const side of [-1, 1]) {
        const x = side * (HALF_WIDTH - (archives ? 0.25 : 0.35));
        body.current?.setMatrixAt(i, m.makeTranslation(x, HEIGHT / 2, z));
        // brass capital and base on the classical pilasters
        if (cap.current) {
          cap.current.setMatrixAt(i * 2, m.makeTranslation(x, HEIGHT - 0.35, z));
          cap.current.setMatrixAt(i * 2 + 1, m.makeTranslation(x, 0.11, z));
        }
        // a lit edge on the titanium fins, on the side facing the visitor
        strip.current?.setMatrixAt(i, m.makeTranslation(x - side * 0.15, HEIGHT / 2, z + 0.36));
        i++;
      }
    }
    for (const r of [body, cap, strip]) if (r.current) r.current.instanceMatrix.needsUpdate = true;
  }, [zs, archives]);

  if (!count) return null;
  return (
    <>
      <instancedMesh ref={body} args={[geo.body, archives ? wall : trim, count]} />
      {geo.cap && <instancedMesh ref={cap} args={[geo.cap, trim, count * 2]} />}
      {geo.strip && (
        <instancedMesh ref={strip} args={[geo.strip, undefined, count]}>
          <meshBasicMaterial color={accent} toneMapped={false} />
        </instancedMesh>
      )}
    </>
  );
}

function WingSegment({ segment, layout, accent }: { segment: Segment; layout: MuseumLayout; accent: string }) {
  const m = useWingMaterials(segment.wing);
  const archives = segment.wing === "archives";
  const length = segment.zStart - segment.zEnd;
  const mid = (segment.zStart + segment.zEnd) / 2;

  const geo = useMemo(
    () => ({
      floor: tiledPlane(W, length, archives ? 2.4 : 3.2),
      wall: tiledPlane(length, HEIGHT, archives ? 3 : 5),
      ceiling: tiledPlane(W, length, archives ? 3 : 5),
      board: new THREE.BoxGeometry(0.05, 0.18, length),
      crown: new THREE.BoxGeometry(0.12, 0.12, length),
      line: new THREE.BoxGeometry(0.02, 0.025, length),
      beam: new THREE.BoxGeometry(W, 0.28, 0.32),
      sky: new THREE.PlaneGeometry(2.4, 1.3),
    }),
    [length, archives],
  );

  const columnZs = useMemo(() => layout.columns.filter((c) => c.wing === segment.wing && c.z <= segment.zStart && c.z >= segment.zEnd).map((c) => c.z), [layout, segment]);
  // skylights and beams every station step along the ceiling
  const skyZs = useMemo(() => {
    const out: number[] = [];
    for (let z = segment.zStart - STEP / 2; z > segment.zEnd + 0.8; z -= STEP) out.push(z);
    return out;
  }, [segment]);

  return (
    <group>
      {/* floor: real parquet / terrazzo maps, with soft reflections */}
      <mesh geometry={geo.floor} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, mid]}>
        <GatedReflector
          map={m.floor.map}
          normalMap={m.floor.normalMap}
          roughnessMap={m.floor.roughnessMap}
          envMap={m.floor.envMap}
          envMapIntensity={archives ? 0.25 : 0.8}
          color={m.floor.color}
          mirror={m.floor.mirror}
          blur={[400, 120]}
          resolution={512}
          mixBlur={1}
          mixStrength={archives ? 0.5 : 2.2}
          depthScale={0.6}
          minDepthThreshold={0.6}
          maxDepthThreshold={1.3}
          roughness={1}
          metalness={archives ? 0 : 0.25}
        />
      </mesh>

      {/* walls, ceiling */}
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh geometry={geo.wall} material={m.wall} position={[side * HALF_WIDTH, HEIGHT / 2, mid]} rotation={[0, -side * (Math.PI / 2), 0]} />
          <mesh geometry={geo.board} material={m.trim} position={[side * (HALF_WIDTH - 0.025), 0.09, mid]} />
          <mesh geometry={geo.crown} material={m.trim} position={[side * (HALF_WIDTH - 0.06), HEIGHT - 0.06, mid]} />
          {!archives && (
            <mesh geometry={geo.line} position={[side * (HALF_WIDTH - 0.06), 0.24, mid]}>
              <meshBasicMaterial color={accent} toneMapped={false} />
            </mesh>
          )}
        </group>
      ))}
      <mesh geometry={geo.ceiling} material={m.ceiling} position={[0, HEIGHT, mid]} rotation={[Math.PI / 2, 0, 0]} />

      {skyZs.map((z) => (
        <group key={z} position={[0, HEIGHT - 0.01, z]}>
          <mesh geometry={geo.sky} rotation={[Math.PI / 2, 0, 0]}>
            <meshBasicMaterial color={m.light} toneMapped={false} />
          </mesh>
          <mesh geometry={geo.beam} material={archives ? m.wall : m.trim} position={[0, -0.14, STEP / 2]} />
        </group>
      ))}

      <Columns zs={columnZs} archives={archives} accent={accent} wall={m.wall} trim={m.trim} />
    </group>
  );
}

/** A wall closing one end of the gallery, in the material of the wing it closes. */
function EndWall({ segment, z, facing }: { segment: Segment; z: number; facing: 1 | -1 }) {
  const m = useWingMaterials(segment.wing);
  const geo = useMemo(() => tiledPlane(W, HEIGHT, 3), []);
  return (
    <group position={[0, 0, z]}>
      <mesh geometry={geo} material={m.wall} position={[0, HEIGHT / 2, 0]} rotation={[0, facing === 1 ? 0 : Math.PI, 0]} />
      <mesh material={m.trim} position={[0, 0.09, facing * 0.03]}>
        <boxGeometry args={[W, 0.18, 0.05]} />
      </mesh>
    </group>
  );
}

/** The 2026 gateway: brass towards the archives, titanium and light towards the observatory. */
function Gateway({ z, accent }: { z: number; accent: string }) {
  const past = useWingMaterials("archives");
  const future = useWingMaterials("observatoire");
  const halo = useMemo(() => getHaloTexture(), []);
  const pillarX = HALF_WIDTH - 1.1;
  const lintelY = HEIGHT - 0.75;
  return (
    <group position={[0, 0, z]}>
      {[-1, 1].map((side) => (
        <group key={side} position={[side * pillarX, 0, 0]}>
          <mesh material={past.trim} position={[0, lintelY / 2, 0.28]}>
            <boxGeometry args={[1.2, lintelY, 0.5]} />
          </mesh>
          <mesh material={future.trim} position={[0, lintelY / 2, -0.28]}>
            <boxGeometry args={[1.2, lintelY, 0.5]} />
          </mesh>
          <mesh position={[-side * 0.61, lintelY / 2, -0.3]}>
            <boxGeometry args={[0.03, lintelY - 0.6, 0.04]} />
            <meshBasicMaterial color={accent} toneMapped={false} />
          </mesh>
        </group>
      ))}
      <mesh material={past.trim} position={[0, lintelY + 0.38, 0.28]}>
        <boxGeometry args={[pillarX * 2 + 1.2, 0.76, 0.5]} />
      </mesh>
      <mesh material={future.trim} position={[0, lintelY + 0.38, -0.28]}>
        <boxGeometry args={[pillarX * 2 + 1.2, 0.76, 0.5]} />
      </mesh>
      <Text font={DISPLAY_FONT} fontSize={0.36} position={[0, lintelY + 0.38, 0.54]} color="#3b2a0c" anchorX="center" anchorY="middle">
        2026 — PRÉSENT
      </Text>
      <Text font={DISPLAY_FONT} fontSize={0.36} position={[0, lintelY + 0.38, -0.54]} rotation={[0, Math.PI, 0]} color={accent} anchorX="center" anchorY="middle">
        2026 — PRÉSENT
      </Text>
      {/* the threshold of time: a faint golden veil the visitor walks through */}
      <mesh position={[0, lintelY / 2, 0]}>
        <planeGeometry args={[pillarX * 2 - 1.2, lintelY]} />
        <meshBasicMaterial map={halo} color="#fbbf24" transparent opacity={0.22} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
    </group>
  );
}

export function Architecture({ layout, accent }: { layout: MuseumLayout; accent: string }) {
  const first = layout.segments[0];
  const last = layout.segments[layout.segments.length - 1];
  return (
    <>
      {layout.segments.map((s) => (
        <WingSegment key={s.wing + s.zStart} segment={s} layout={layout} accent={accent} />
      ))}
      {first && <EndWall segment={first} z={ENTRY_Z} facing={-1} />}
      {last && <EndWall segment={last} z={layout.endZ} facing={1} />}
      {layout.threshold !== null && <Gateway z={layout.threshold} accent={accent} />}
    </>
  );
}
