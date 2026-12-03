// One theme's gallery, in its own materials (src/design/themes.ts): the doorway from the rotunda
// with the theme's name on the lintel, an introduction panel, the archives part, an arch at 2026,
// the prospective part, and an end wall, with the timeline down the floor (Timeline.tsx).
// The doorway is kept clear: nothing stands between it and the first exhibits.
import { Suspense, useMemo } from "react";
import { Text } from "@react-three/drei";
import * as THREE from "three";
import { FONTS } from "../../../design/fonts";
import { ROTUNDA, THEMES, type EraTokens } from "../../../design/themes";
import { getRoom } from "../../../lib/rooms";
import { ARCH_PILLAR, DOOR_H, DOOR_W, FRONT, INTRO_HALF, INTRO_Z, WING_H, WING_HALF, type Segment, type WingPlan } from "../../../three/museumPlan";
import { tiledBox, tiledPlane } from "../../../three/tiling";
import { DecorModel } from "./Decor";
import { blocker, useFinish, useTrim, useWallFinish } from "./finishes";
import { Props } from "./Props";
import { Timeline } from "./Timeline";

const W = WING_HALF * 2;

/* ------------------------------------------------------------------ ceilings */

function Ceiling({ t, length, mid, zs }: { t: EraTokens; length: number; mid: number; zs: number[] }) {
  const geo = useMemo(() => new THREE.PlaneGeometry(W, length), [length]);
  const stars = useMemo(() => {
    if (t.ceiling.kind !== "stars") return null;
    const n = Math.round(length * 40);
    const pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) pos.set([(Math.random() - 0.5) * (W - 0.4), -0.02, (Math.random() - 0.5) * (length - 0.4)], i * 3);
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return g;
  }, [t.ceiling.kind, length]);
  const kind = t.ceiling.kind;
  return (
    <group position={[0, WING_H, mid]}>
      <mesh geometry={geo} rotation={[Math.PI / 2, 0, 0]} {...blocker}>
        <meshStandardMaterial color={t.ceiling.color} roughness={0.9} />
      </mesh>
      {kind === "laylight" && (
        <>
          {/* a frosted laylight down the middle, cut by beams into panes */}
          <mesh position={[0, -0.04, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <planeGeometry args={[W - 3.4, length - 1.2]} />
            <meshBasicMaterial color={t.light} toneMapped={false} transparent opacity={0.9} />
          </mesh>
          {zs.map((z) => (
            <mesh key={z} position={[0, -0.12, z - mid]}>
              <boxGeometry args={[W - 3.2, 0.2, 0.16]} />
              <meshStandardMaterial color={t.ceiling.color} roughness={0.8} />
            </mesh>
          ))}
          {[-1, 1].map((s) => (
            <mesh key={s} position={[s * ((W - 3.4) / 2 + 0.08), -0.12, 0]}>
              <boxGeometry args={[0.16, 0.24, length - 1]} />
              <meshStandardMaterial color={t.ceiling.color} roughness={0.8} />
            </mesh>
          ))}
        </>
      )}
      {kind === "beams" &&
        Array.from({ length: Math.floor(length / 1.6) }, (_, i) => (
          <mesh key={i} position={[0, -0.16, -length / 2 + 0.8 + i * 1.6]}>
            <boxGeometry args={[W, 0.3, 0.22]} />
            <meshStandardMaterial color="#4a3426" roughness={0.85} />
          </mesh>
        ))}
      {kind === "stars" && stars && (
        <points geometry={stars}>
          <pointsMaterial size={0.06} color="#fde9b0" sizeAttenuation transparent opacity={0.9} toneMapped={false} />
        </points>
      )}
      {kind === "lines" && (
        <>
          {[-1.6, 0, 1.6].map((x) => (
            <mesh key={x} position={[x, -0.03, 0]}>
              <boxGeometry args={[0.06, 0.03, length - 0.6]} />
              <meshBasicMaterial color={t.accent} toneMapped={false} />
            </mesh>
          ))}
          {zs.map((z) => (
            <mesh key={z} position={[0, -0.03, z - mid]}>
              <boxGeometry args={[W - 0.6, 0.03, 0.05]} />
              <meshBasicMaterial color={t.accent} toneMapped={false} transparent opacity={0.55} />
            </mesh>
          ))}
        </>
      )}
    </group>
  );
}

/* ------------------------------------------------------------------ light from above */

let uplight: THREE.Texture | null = null;
/** A vertical fade, for the light that the cornice throws up the top of the walls. */
function getUplight() {
  if (uplight) return uplight;
  const c = document.createElement("canvas");
  c.width = 4;
  c.height = 128;
  const ctx = c.getContext("2d");
  if (ctx) {
    const g = ctx.createLinearGradient(0, 0, 0, 128);
    g.addColorStop(0, "rgba(255,255,255,0.9)");
    g.addColorStop(0.35, "rgba(255,255,255,0.3)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 4, 128);
  }
  uplight = new THREE.CanvasTexture(c);
  return uplight;
}

/* ------------------------------------------------------------------ one era of the wing */

function Part({ wing, seg, onFloor }: { wing: WingPlan; seg: Segment; onFloor: FloorHandlers }) {
  const t = THEMES[wing.room][seg.era];
  const length = seg.zStart - seg.zEnd;
  const mid = (seg.zStart + seg.zEnd) / 2;
  // glossy enough to mirror the room, never so glossy that a spotlight burns a white hole in it
  const floor = useFinish(t.floor, { roughness: Math.max(0.62, 1 - t.floorMirror * 0.45), flatRoughness: true });
  const wall = useWallFinish(t.wall);
  const trim = useTrim(t.trim);
  const geo = useMemo(
    () => ({
      floor: tiledPlane(W, length, t.floor.tile),
      wall: tiledPlane(length, WING_H, t.wall.tile),
      dado: t.dado ? tiledPlane(length, t.dadoHeight ?? 1.1, t.dado.tile) : null,
    }),
    [length, t],
  );
  // the ceiling's rhythm: a beam every three metres
  const zs = useMemo(() => {
    const out: number[] = [];
    for (let z = seg.zStart - 1.5; z > seg.zEnd + 0.5; z -= 3) out.push(z);
    return out;
  }, [seg]);
  const up = useMemo(() => getUplight(), []);
  return (
    <group>
      <mesh geometry={geo.floor} material={floor} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, mid]} {...onFloor} />
      {[-1, 1].map((side) => (
        <group key={side}>
          <mesh geometry={geo.wall} material={wall} position={[side * WING_HALF, WING_H / 2, mid]} rotation={[0, -side * (Math.PI / 2), 0]} {...blocker} />
          {geo.dado && t.dado && <Dado geo={geo.dado} t={t} finish={t.dado} side={side} mid={mid} length={length} trim={trim} />}
          <mesh material={trim} position={[side * (WING_HALF - 0.03), 0.09, mid]}>
            <boxGeometry args={[0.06, 0.18, length]} />
          </mesh>
          <mesh material={trim} position={[side * (WING_HALF - 0.07), WING_H - 0.08, mid]}>
            <boxGeometry args={[0.14, 0.16, length]} />
          </mesh>
          {/* the cornice lights the top of the wall, so the room reads tall */}
          <mesh position={[side * (WING_HALF - 0.05), WING_H - 1.05, mid]} rotation={[0, -side * (Math.PI / 2), 0]}>
            <planeGeometry args={[length, 1.9]} />
            <meshBasicMaterial map={up} color={t.light} transparent opacity={0.16} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
          </mesh>
          {seg.era === "future" && (
            <mesh position={[side * (WING_HALF - 0.04), 0.26, mid]}>
              <boxGeometry args={[0.02, 0.025, length]} />
              <meshBasicMaterial color={t.accent} toneMapped={false} />
            </mesh>
          )}
          {/* a brass handrail with braille dots, Société & Inclusion */}
          {wing.room === "societe" && seg.era === "archives" && (
            <mesh material={trim} position={[side * (WING_HALF - 0.12), 0.95, mid]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.025, 0.025, length - 0.6, 12]} />
            </mesh>
          )}
        </group>
      ))}
      <Ceiling t={t} length={length} mid={mid} zs={zs} />
    </group>
  );
}

function Dado({ geo, t, finish, side, mid, length, trim }: { geo: THREE.BufferGeometry; t: EraTokens; finish: NonNullable<EraTokens["dado"]>; side: number; mid: number; length: number; trim: THREE.Material }) {
  const dado = useWallFinish(finish);
  const h = t.dadoHeight ?? 1.1;
  return (
    <>
      <mesh geometry={geo} material={dado} position={[side * (WING_HALF - 0.02), h / 2, mid]} rotation={[0, -side * (Math.PI / 2), 0]} />
      <mesh material={trim} position={[side * (WING_HALF - 0.04), h, mid]}>
        <boxGeometry args={[0.06, 0.05, length]} />
      </mesh>
    </>
  );
}

/* ------------------------------------------------------------------ doorway, introduction, arch, end */

/** the stone jambs and soffit line the opening; the wing's own wall stops behind them */
const JAMB = 0.3;
/** the jambs stand proud of the opening by this much, so that no two faces ever share a plane */
const PROUD = 0.02;
/** the front wall is set back from the rotunda's drum (which meets it at z = 0 on the axis) */
const SET_BACK = 0.05;

function Doorway({ wing }: { wing: WingPlan }) {
  const first = THEMES[wing.room][wing.segments[0]?.era ?? "archives"];
  const wall = useWallFinish(first.wall);
  // matte: the stone's glossy flecks mirrored the studio light as white speckles
  const stone = useFinish(ROTUNDA.wall, { roughness: 0.75, flatRoughness: true });
  const trim = useTrim(ROTUNDA.trim);
  const room = getRoom(wing.room);
  const inner = DOOR_W / 2 - PROUD; // the opening's edge
  const wallFrom = DOOR_W / 2 + JAMB - 0.1; // the wall starts inside the jamb
  const front = -SET_BACK;
  const back = -FRONT;
  const depth = front - back;
  // the jamb runs from just inside the rotunda to just past the wing's side of the wall
  const jambFront = 0.45;
  const jambBack = back - 0.05;
  const jambDepth = jambFront - jambBack;
  const jambZ = (jambFront + jambBack) / 2;
  const geo = useMemo(
    () => ({
      side: tiledBox(WING_HALF - wallFrom, WING_H, depth, first.wall.tile),
      top: tiledBox(wallFrom * 2, WING_H - DOOR_H - 0.3, depth, first.wall.tile),
      jamb: tiledBox(JAMB, DOOR_H, jambDepth, 3),
      soffit: tiledBox(DOOR_W + JAMB * 2, 0.32, jambDepth, 3),
    }),
    [first.wall.tile, wallFrom, depth, jambDepth],
  );
  const band = THEMES[wing.room].band;
  return (
    <group>
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh geometry={geo.side} material={wall} position={[(s * (WING_HALF + wallFrom)) / 2, WING_H / 2, (front + back) / 2]} {...blocker} />
          <mesh geometry={geo.jamb} material={stone} position={[s * (inner + JAMB / 2), DOOR_H / 2, jambZ]} {...blocker} />
          {/* architrave, on both faces of the jamb */}
          {[jambFront + 0.03, jambBack - 0.03].map((z) => (
            <mesh key={z} material={trim} position={[s * (inner + 0.06), DOOR_H / 2, z]}>
              <boxGeometry args={[0.12, DOOR_H, 0.06]} />
            </mesh>
          ))}
          {/* the theme's colour runs up the doorway */}
          <mesh position={[s * (inner - 0.004), DOOR_H / 2, jambZ]} rotation={[0, (-s * Math.PI) / 2, 0]}>
            <planeGeometry args={[0.12, DOOR_H - 0.3]} />
            <meshBasicMaterial color={band} toneMapped={false} />
          </mesh>
        </group>
      ))}
      <mesh geometry={geo.top} material={wall} position={[0, (WING_H + DOOR_H + 0.3) / 2, (front + back) / 2]} {...blocker} />
      <mesh geometry={geo.soffit} material={stone} position={[0, DOOR_H - PROUD + 0.16, jambZ]} />
      {[jambFront + 0.03, jambBack - 0.03].map((z) => (
        <mesh key={z} material={trim} position={[0, DOOR_H + 0.04, z]}>
          <boxGeometry args={[DOOR_W + 0.24, 0.12, 0.06]} />
        </mesh>
      ))}
      {/* the lintel, seen from the rotunda: the theme's name carved in the stone */}
      <group position={[0, DOOR_H + 0.95, 0.62]}>
        <mesh position={[0, 0, -0.03]}>
          <planeGeometry args={[DOOR_W + 1.6, 1.05]} />
          <meshStandardMaterial color="#e7dfd0" roughness={0.7} />
        </mesh>
        <mesh position={[0, -0.47, -0.02]}>
          <planeGeometry args={[DOOR_W + 1.6, 0.06]} />
          <meshBasicMaterial color={band} toneMapped={false} />
        </mesh>
        <Text font={FONTS.archives} fontSize={0.36} maxWidth={DOOR_W + 1.4} textAlign="center" lineHeight={1} anchorX="center" anchorY="middle" color="#2a2016">
          {(room?.name ?? "").toUpperCase()}
        </Text>
      </group>
    </group>
  );
}

function Introduction({ wing }: { wing: WingPlan }) {
  const room = getRoom(wing.room);
  const t = THEMES[wing.room].archives;
  const band = THEMES[wing.room].band;
  const n = wing.bays.length;
  return (
    // on the left wall, just inside the doorway, facing across the wing
    <group position={[-WING_HALF + 0.05, 0, INTRO_Z]} rotation={[0, Math.PI / 2, 0]}>
      <mesh position={[0, 2.45, 0.02]}>
        <boxGeometry args={[INTRO_HALF * 2, 2.9, 0.04]} />
        <meshStandardMaterial color={t.label.card} roughness={0.85} />
      </mesh>
      <mesh position={[-1.7 + 0.04, 2.45, 0.045]}>
        <planeGeometry args={[0.08, 2.9]} />
        <meshBasicMaterial color={band} toneMapped={false} />
      </mesh>
      <Text font={FONTS.mono} fontSize={0.08} position={[-1.45, 3.7, 0.05]} anchorX="left" anchorY="middle" color={t.label.muted} letterSpacing={0.08}>
        {`SALLE · ${n} ŒUVRES · 2006 → 2046`}
      </Text>
      <Text font={FONTS.archives} fontSize={0.34} maxWidth={2.95} lineHeight={1.02} position={[-1.45, 3.52, 0.05]} anchorX="left" anchorY="top" color={t.label.ink}>
        {room?.name ?? ""}
      </Text>
      <Text font={FONTS.archives} fontSize={0.12} maxWidth={2.95} lineHeight={1.35} position={[-1.45, 2.42, 0.05]} anchorX="left" anchorY="top" color={t.label.muted}>
        {room?.description ?? ""}
      </Text>
      <Text font={FONTS.mono} fontSize={0.065} maxWidth={2.95} lineHeight={1.4} position={[-1.45, 1.22, 0.05]} anchorX="left" anchorY="bottom" color={t.label.muted}>
        {"Suivez la ligne du temps au sol : 2006 ici,\n2026 sous l'arche, 2046 au fond de la salle."}
      </Text>
    </group>
  );
}

function Arch({ wing, z }: { wing: WingPlan; z: number }) {
  const past = THEMES[wing.room].archives;
  const future = THEMES[wing.room].future;
  // matte: the stone's glossy flecks mirrored the studio light as white speckles
  const stone = useFinish(ROTUNDA.wall, { roughness: 0.75, flatRoughness: true });
  const pastTrim = useTrim(past.trim);
  const futureTrim = useTrim(future.trim);
  const x = WING_HALF - ARCH_PILLAR / 2;
  const h = WING_H - 1.3;
  return (
    <group position={[0, 0, z]}>
      {[-1, 1].map((s) => (
        <group key={s} position={[s * x, 0, 0]}>
          <mesh material={stone} position={[0, h / 2, 0.3]} {...blocker}>
            <boxGeometry args={[1.4, h, 0.6]} />
          </mesh>
          <mesh material={pastTrim} position={[-s * 0.71, h / 2, 0.3]}>
            <boxGeometry args={[0.04, h, 0.62]} />
          </mesh>
          <mesh material={futureTrim} position={[0, h / 2, -0.3]} {...blocker}>
            <boxGeometry args={[1.4, h, 0.6]} />
          </mesh>
          <mesh position={[-s * 0.71, h / 2, -0.3]}>
            <boxGeometry args={[0.03, h - 0.6, 0.05]} />
            <meshBasicMaterial color={future.accent} toneMapped={false} />
          </mesh>
        </group>
      ))}
      <mesh material={stone} position={[0, h + 0.45, 0.3]}>
        <boxGeometry args={[W, 0.9, 0.6]} />
      </mesh>
      <mesh material={pastTrim} position={[0, h + 0.02, 0.3]}>
        <boxGeometry args={[W, 0.04, 0.62]} />
      </mesh>
      <mesh material={futureTrim} position={[0, h + 0.45, -0.3]}>
        <boxGeometry args={[W, 0.9, 0.6]} />
      </mesh>
      <Text font={FONTS.archives} fontSize={0.3} position={[0, h + 0.45, 0.61]} color="#2a1c08" anchorX="center" anchorY="middle">
        2026 · PRÉSENT
      </Text>
      <Text font={FONTS.mono} fontSize={0.13} position={[0, h + 0.13, 0.61]} color="#2a1c08" anchorX="center" anchorY="middle" letterSpacing={0.1}>
        AU-DELÀ : SOUVENIRS DU FUTUR, 2027 → 2046
      </Text>
      <Text font={FONTS.future} fontSize={0.3} position={[0, h + 0.45, -0.61]} rotation={[0, Math.PI, 0]} color={future.accent} anchorX="center" anchorY="middle">
        ← RETOUR EN 2026
      </Text>
    </group>
  );
}

function EndWall({ wing }: { wing: WingPlan }) {
  const last = wing.segments[wing.segments.length - 1];
  const t = THEMES[wing.room][last?.era ?? "archives"];
  const wall = useWallFinish(t.wall);
  const trim = useTrim(t.trim);
  const room = getRoom(wing.room);
  const geo = useMemo(() => tiledPlane(W, WING_H, t.wall.tile), [t.wall.tile]);
  return (
    <group position={[0, 0, wing.endZ]}>
      <mesh geometry={geo} material={wall} position={[0, WING_H / 2, 0]} {...blocker} />
      <mesh material={trim} position={[0, 0.09, 0.03]}>
        <boxGeometry args={[W, 0.18, 0.06]} />
      </mesh>
      <mesh position={[0, 3.2, 0.03]}>
        <planeGeometry args={[4.6, 0.04]} />
        <meshBasicMaterial color={t.accent} toneMapped={false} />
      </mesh>
      <Text font={t.font} fontSize={0.42} maxWidth={6} textAlign="center" position={[0, 3.55, 0.04]} anchorX="center" anchorY="bottom" color={t.label.card === "#0b111c" ? "#f3f6fb" : t.label.ink}>
        {room?.name ?? ""}
      </Text>
      <Text font={FONTS.mono} fontSize={0.14} position={[0, 2.95, 0.04]} anchorX="center" anchorY="top" color={t.accent} letterSpacing={0.1}>
        {last?.era === "future" ? "FIN DE LA SALLE · 2046" : "FIN DE LA SALLE · 2026"}
      </Text>
    </group>
  );
}

/* ------------------------------------------------------------------ the wing */

export interface FloorHandlers {
  onPointerMove: (e: import("@react-three/fiber").ThreeEvent<PointerEvent>) => void;
  onPointerOut: () => void;
  onClick: (e: import("@react-three/fiber").ThreeEvent<MouseEvent>) => void;
}

export function Wing({ wing, onFloor }: { wing: WingPlan; onFloor: FloorHandlers }) {
  return (
    <group matrixAutoUpdate={false} matrix={wing.matrix}>
      {wing.segments.map((s) => (
        <Suspense key={s.era} fallback={null}>
          <Part wing={wing} seg={s} onFloor={onFloor} />
        </Suspense>
      ))}
      <Suspense fallback={null}>
        <Doorway wing={wing} />
        <EndWall wing={wing} />
      </Suspense>
      <Introduction wing={wing} />
      <Suspense fallback={null}>
        <Timeline wing={wing} />
      </Suspense>
      <Suspense fallback={null}>
        <Props wing={wing} />
      </Suspense>
      {wing.arch !== null && (
        <Suspense fallback={null}>
          <Arch wing={wing} z={wing.arch} />
        </Suspense>
      )}
      <Suspense fallback={null}>
        {wing.benches.map((b, i) => (
          <DecorModel key={i} url="/models/decor/painted_wooden_bench.glb" size={1.9} position={[b.x, 0, b.z]} rotation={b.ry} />
        ))}
        {/* plants in the far corners, out of the way of the walk and of every label */}
        {wing.room === "climat" &&
          [-1, 1].map((s) => <DecorModel key={s} url="/models/decor/potted_plant_02.glb" size={1.5} position={[s * 3.6, 0, wing.endZ + 0.8]} />)}
        {wing.room === "inventions" &&
          wing.bays
            .filter((b) => b.era === "archives")
            .map((b) => <DecorModel key={b.exhibit.id} url="/models/decor/hanging_industrial_lamp.glb" size={0.9} position={[b.side * 1.6, WING_H - 0.2, b.at]} hang />)}
        {wing.room === "sante" &&
          wing.bays
            .filter((b) => b.era === "future")
            .map((b) => <DecorModel key={b.exhibit.id} url="/models/decor/modern_ceiling_lamp_01.glb" size={0.8} position={[b.side * 1.6, WING_H, b.at]} hang />)}
      </Suspense>
    </group>
  );
}
