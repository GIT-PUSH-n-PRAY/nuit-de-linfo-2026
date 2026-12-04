// The wing as a walk through time. A band inlaid down the middle of the floor runs from 2006 at
// the doorway to 2046 at the end wall, one tick a year, the decades written beside it; it is
// brass in the archives and a line of light past the 2026 arch. Each exhibit branches off it at
// its own year, with the year written large on the floor, and a rail on both walls repeats the
// scale at eye-catching height (src/three/museumPlan.ts places everything on the wing's scale).
import { useLayoutEffect, useMemo, useRef } from "react";
import { Text } from "@react-three/drei";
import * as THREE from "three";
import { FONTS } from "../../../design/fonts";
import { inkOn, THEMES, type Era, type EraTokens } from "../../../design/themes";
import {
  ARCH_PILLAR,
  PRESENT_ARCH,
  TIME_END,
  TIME_START,
  VITRINE_Z,
  WING_HALF,
  zOfYearIn,
  type WingPlan,
} from "../../../three/museumPlan";
import { useTrim } from "./finishes";
import { glow, RAIL_Y } from "./glow";

const BAND = 0.5;
const FLAT: [number, number, number] = [-Math.PI / 2, 0, 0];
/** years are inlaid in the floor on a plate of the band's own stone, so they read on any floor */
const BRASS_INK = "#e6d3a6";
const PLATE = { archives: "#231e18", future: "#080b12" } as const;

function Plate({ w, h, x, era }: { w: number; h: number; x: number; era: Era }) {
  return (
    <mesh position={[x, 0.005, 0]} rotation={FLAT}>
      <planeGeometry args={[w, h]} />
      <meshStandardMaterial color={PLATE[era]} roughness={0.55} />
    </mesh>
  );
}

interface Piece {
  era: Era;
  t: EraTokens;
  from: number;
  to: number;
}

function pieces(wing: WingPlan): Piece[] {
  const theme = THEMES[wing.room];
  if (wing.arch === null) {
    const era = wing.segments[0]?.era ?? "archives";
    return [{ era, t: theme[era], from: TIME_START, to: TIME_END }];
  }
  return [
    { era: "archives", t: theme.archives, from: TIME_START, to: PRESENT_ARCH },
    { era: "future", t: theme.future, from: PRESENT_ARCH, to: TIME_END },
  ];
}

/** One tick a year across the band: longer every five years, longest every ten. */
function Ticks({ wing, piece, material }: { wing: WingPlan; piece: Piece; material: THREE.Material }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const years = useMemo(() => {
    const out: number[] = [];
    for (let y = Math.ceil(piece.from); y <= Math.floor(piece.to); y++) out.push(y);
    return out;
  }, [piece]);
  // greenskill-ok GS-3D-05: museum geometry lives as long as the museum canvas
  const geo = useMemo(() => new THREE.PlaneGeometry(1, 0.03).rotateX(-Math.PI / 2), []);
  useLayoutEffect(() => {
    const m = new THREE.Matrix4();
    years.forEach((y, i) => {
      const w = y % 10 === 0 ? 1.15 : y % 5 === 0 ? 0.8 : 0.34;
      m.makeScale(w, 1, 1).setPosition(0, 0.007, zOfYearIn(wing, y));
      ref.current?.setMatrixAt(i, m);
    });
    if (ref.current) ref.current.instanceMatrix.needsUpdate = true;
  }, [years, wing]);
  return <instancedMesh ref={ref} args={[geo, material, years.length]} />;
}

function FloorBand({ wing, piece }: { wing: WingPlan; piece: Piece }) {
  const { t, era } = piece;
  const trim = useTrim(t.trim);
  const light = useMemo(() => new THREE.MeshBasicMaterial({ color: glow(t.accent, 1.25), toneMapped: false }), [t.accent]);
  const zA = zOfYearIn(wing, piece.from);
  const zB = zOfYearIn(wing, piece.to);
  const len = zA - zB;
  const mid = (zA + zB) / 2;
  const line = era === "archives" ? trim : light;
  return (
    <group>
      <mesh position={[0, 0.004, mid]} rotation={FLAT}>
        <planeGeometry args={[BAND, len]} />
        {era === "archives" ? (
          <meshStandardMaterial color={PLATE.archives} roughness={0.5} metalness={0.1} />
        ) : (
          <meshStandardMaterial color={PLATE.future} roughness={0.6} />
        )}
      </mesh>
      <mesh material={line} position={[0, 0.006, mid]} rotation={FLAT}>
        <planeGeometry args={[0.04, len]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} material={trim} position={[(s * BAND) / 2, 0.006, mid]} rotation={FLAT}>
          <planeGeometry args={[0.025, len]} />
        </mesh>
      ))}
      <Ticks wing={wing} piece={piece} material={line} />
    </group>
  );
}

/** The scale written beside the band: where it starts, every decade, where it ends. */
function FloorYears({ wing }: { wing: WingPlan }) {
  const marks = useMemo(() => {
    const ys = [TIME_START, 2010, 2020, 2030, 2040, TIME_END];
    // an exhibit's own year, written large on the same side, wins over a decade mark
    return ys.filter((y) => !wing.bays.some((b) => b.side === -1 && Math.abs(b.at - zOfYearIn(wing, y)) < 1));
  }, [wing]);
  return (
    <>
      {marks.map((y) => {
        const era: Era = y <= 2026 ? "archives" : "future";
        const t = THEMES[wing.room][era];
        return (
          <group key={y} position={[0, 0, zOfYearIn(wing, y)]}>
            <Plate w={0.72} h={0.32} x={-(BAND / 2 + 0.46)} era={era} />
            <Text
              font={FONTS.mono}
              fontSize={0.2}
              rotation={FLAT}
              position={[-(BAND / 2 + 0.16), 0.009, 0]}
              anchorX="right"
              anchorY="middle"
              letterSpacing={0.04}
              color={era === "archives" ? BRASS_INK : t.accent}
            >
              {String(y)}
            </Text>
          </group>
        );
      })}
    </>
  );
}

/** Where an exhibit joins the timeline: a node on the band, a branch to its vitrine, its year. */
function Node({ wing, bay }: { wing: WingPlan; bay: WingPlan["bays"][number] }) {
  const t = THEMES[wing.room][bay.era];
  const trim = useTrim(t.trim);
  const light = useMemo(() => new THREE.MeshBasicMaterial({ color: glow(t.accent, 1.8), toneMapped: false }), [t.accent]);
  const s = bay.side;
  const reach = WING_HALF - VITRINE_Z - 0.55; // up to the foot of the vitrine
  const archives = bay.era === "archives";
  const ink = archives ? BRASS_INK : t.accent;
  return (
    <group position={[0, 0, bay.at]}>
      <mesh material={archives ? trim : light} position={[0, 0.01, 0]} rotation={FLAT}>
        <circleGeometry args={[0.17, 40]} />
      </mesh>
      <mesh material={archives ? trim : light} position={[0, 0.01, 0]} rotation={FLAT}>
        <ringGeometry args={[0.24, 0.27, 48]} />
      </mesh>
      <mesh material={archives ? trim : light} position={[(s * (BAND / 2 + reach)) / 2, 0.008, 0]} rotation={FLAT}>
        <planeGeometry args={[reach - BAND / 2, 0.05]} />
      </mesh>
      <group position={[0, 0, 0.5]}>
        <Plate w={1.45} h={0.58} x={s * (BAND / 2 + 0.8)} era={bay.era} />
      </group>
      <Text
        font={t.font}
        fontSize={0.42}
        rotation={FLAT}
        position={[s * (BAND / 2 + 0.2), 0.011, 0.5]}
        anchorX={s > 0 ? "left" : "right"}
        anchorY="middle"
        color={ink}
      >
        {String(bay.exhibit.year)}
      </Text>
    </group>
  );
}

/** The same scale along both walls, above the pictures: a rail, a tick every five years, the decades. */
function WallRail({ wing, piece, side }: { wing: WingPlan; piece: Piece; side: 1 | -1 }) {
  const { t, era } = piece;
  const trim = useTrim(t.trim);
  const light = useMemo(() => new THREE.MeshBasicMaterial({ color: glow(t.accent, 1.4), toneMapped: false }), [t.accent]);
  const material = era === "archives" ? trim : light;
  const zA = zOfYearIn(wing, piece.from);
  const zB = zOfYearIn(wing, piece.to);
  const x = side * (WING_HALF - 0.03);
  const years = useMemo(() => {
    const out: number[] = [];
    for (let y = Math.ceil(piece.from / 5) * 5; y <= piece.to; y += 5) out.push(y);
    return out;
  }, [piece]);
  const ink = era === "archives" ? inkOn(t.wall.color) : t.accent;
  // the wall's own pieces are cut at the arch's pillars: so is the rail
  const cut = wing.arch !== null ? 0.6 : 0;
  const start = piece.from === PRESENT_ARCH ? zA - cut : zA;
  const end = piece.to === PRESENT_ARCH ? zB + cut : zB;
  return (
    <group>
      <mesh material={material} position={[x, RAIL_Y, (start + end) / 2]}>
        <boxGeometry args={[0.03, 0.04, start - end]} />
      </mesh>
      {years.map((y) => {
        const z = zOfYearIn(wing, y);
        if (z > start || z < end) return null;
        return (
          <group key={y} position={[x, RAIL_Y, z]}>
            <mesh material={material} position={[0, y % 10 === 0 ? -0.12 : -0.07, 0]}>
              <boxGeometry args={[0.03, y % 10 === 0 ? 0.24 : 0.14, 0.025]} />
            </mesh>
            {y % 10 === 0 && (
              <Text
                font={FONTS.mono}
                fontSize={0.17}
                position={[-side * 0.03, 0.12, 0]}
                rotation={[0, -side * (Math.PI / 2), 0]}
                anchorX="center"
                anchorY="bottom"
                letterSpacing={0.06}
                color={ink}
              >
                {String(y)}
              </Text>
            )}
          </group>
        );
      })}
    </group>
  );
}

/** Across the floor under the arch: the present. */
function Present({ z }: { z: number }) {
  const light = useMemo(() => new THREE.MeshBasicMaterial({ color: glow("#fbbf24", 1.25), toneMapped: false }), []);
  return (
    <mesh material={light} position={[0, 0.009, z]} rotation={FLAT}>
      <planeGeometry args={[(WING_HALF - ARCH_PILLAR) * 2 - 0.2, 0.06]} />
    </mesh>
  );
}

export function Timeline({ wing }: { wing: WingPlan }) {
  const parts = useMemo(() => pieces(wing), [wing]);
  return (
    <group>
      {parts.map((p) => (
        <group key={p.era}>
          <FloorBand wing={wing} piece={p} />
          <WallRail wing={wing} piece={p} side={-1} />
          <WallRail wing={wing} piece={p} side={1} />
        </group>
      ))}
      <FloorYears wing={wing} />
      {wing.bays.map((b) => (
        <Node key={b.exhibit.id} wing={wing} bay={b} />
      ))}
      {wing.arch !== null && <Present z={wing.arch} />}
    </group>
  );
}
