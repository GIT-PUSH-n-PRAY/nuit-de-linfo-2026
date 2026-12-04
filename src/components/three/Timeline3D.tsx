// /frise: a walk through time in the museum's own architecture. Depth is time (see chronoLayout):
// travertine, oak and brass up to the 2026 gateway, then basalt, titanium and a dark mirror
// floor. Every year is inlaid in the floor; every decade is written there in large figures.
import { useLayoutEffect, useMemo, useRef } from "react";
import { Text } from "@react-three/drei";
import * as THREE from "three";
import { FIRST_YEAR, LAST_YEAR, PRESENT, type TimelineStop } from "../../lib/timeline";
import { cameraYear, cameraZ, chronoLayout, zOfYear } from "../../three/chronoLayout";
import { DISPLAY_FONT } from "../../three/memoryMaterial";
import { HALF_WIDTH } from "../../three/museumLayout";
import MuseumScene from "./museum/MuseumScene";

const BRASS = "#c9a24e";
const FUTURE = "#38bdf8";

/** One inlaid line per year across the floor, longer on decades; the decade's figures beside it. */
function YearInlays() {
  const past = useRef<THREE.InstancedMesh>(null);
  const future = useRef<THREE.InstancedMesh>(null);
  const years = useMemo(() => Array.from({ length: LAST_YEAR - FIRST_YEAR + 1 }, (_, i) => FIRST_YEAR + i), []);
  const pastYears = years.filter((y) => y <= PRESENT);
  const futureYears = years.filter((y) => y > PRESENT);
  // greenskill-ok GS-3D-05: freed with its canvas context when the page closes
  const geo = useMemo(() => new THREE.BoxGeometry(1, 0.01, 0.05), []);

  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    const place = (mesh: THREE.InstancedMesh | null, list: number[]) => {
      if (!mesh) return;
      list.forEach((y, i) => {
        const w = y % 10 === 6 ? HALF_WIDTH * 2 - 1.2 : y % 5 === 1 ? 3 : 1.4;
        mesh.setMatrixAt(i, m.compose(new THREE.Vector3(0, 0.012, zOfYear(y)), new THREE.Quaternion(), new THREE.Vector3(w, 1, 1)));
      });
      mesh.instanceMatrix.needsUpdate = true;
    };
    place(past.current, pastYears);
    place(future.current, futureYears);
  }, [pastYears, futureYears]);

  return (
    <group>
      <instancedMesh ref={past} args={[geo, undefined, pastYears.length]}>
        <meshStandardMaterial color={BRASS} metalness={1} roughness={0.35} />
      </instancedMesh>
      <instancedMesh ref={future} args={[geo, undefined, futureYears.length]}>
        <meshBasicMaterial color={FUTURE} toneMapped={false} />
      </instancedMesh>
      {years
        .filter((y) => y % 10 === 6)
        .map((y) => (
          <Text
            key={y}
            font={DISPLAY_FONT}
            fontSize={0.62}
            position={[0, 0.02, zOfYear(y) + 0.75]}
            rotation={[-Math.PI / 2, 0, 0]}
            anchorY="bottom"
            color={y < PRESENT ? BRASS : y === PRESENT ? "#fbbf24" : FUTURE}
            fillOpacity={0.85}
          >
            {String(y)}
          </Text>
        ))}
    </group>
  );
}

export interface Timeline3DProps {
  stops: TimelineStop[];
  /** the year the visitor is travelling to (wheel, scrubber, arrows) */
  target: React.RefObject<number>;
  /** the exhibit chosen with the arrows or the scrubber: the camera turns to face it */
  focusId: string | null;
  activeId: string | null;
  isVisited: (id: string) => boolean;
  onYear: (year: number) => void;
  onHover: (id: string | null) => void;
  onOpen: (id: string) => void;
}

export default function Timeline3D({ stops, target, focusId, activeId, isVisited, onYear, onHover, onOpen }: Timeline3DProps) {
  const layout = useMemo(() => chronoLayout(stops), [stops]);
  // the museum's camera walks to a depth: the depth of the year being travelled to
  const walk = useMemo(
    () => ({
      get current() {
        return cameraZ(target.current);
      },
    }),
    [target],
  );
  const last = useRef<number | null>(null);

  return (
    <MuseumScene
      layout={layout}
      focusedId={focusId}
      hoveredId={activeId}
      accent={FUTURE}
      walk={walk}
      isVisited={isVisited}
      withWhale={false}
      onHover={onHover}
      onSelect={onOpen}
      onWing={() => {}}
      onDepth={(z) => {
        const y = Math.round(THREE.MathUtils.clamp(cameraYear(z), FIRST_YEAR, LAST_YEAR));
        if (y !== last.current) {
          last.current = y;
          onYear(y);
        }
      }}
    >
      <YearInlays />
    </MuseumScene>
  );
}
