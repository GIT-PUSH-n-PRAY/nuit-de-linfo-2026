// The Litha espresso machine on its reception counter, in the museum's rotunda (COFFEE_STATION).
// Modelled after the team's espresso project (Litha Barista Loader) and its clips: green body, round
// "bars" gauge, steel group head, black-handled bottomless portafilter, steam wand on the right,
// steel drip tray. Procedural, a few hundred triangles: the body is static and batched, only the
// gauge's needle, the coffee stream and the drink in its glass or cup move.
//
// The screen (CoffeePanel) plays the drink's clip; the machine follows the same CoffeeLink, read in
// useFrame: the needle climbs to 9 bars, the coffee runs, the glass fills, and the drink stays
// served on the drip tray.
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { RoundedBox, Text } from "@react-three/drei";
import * as THREE from "three";
import { FONTS } from "../../design/fonts";
import { ROTUNDA } from "../../design/themes";
import { useFinish, useTrim } from "../../components/three/museum/finishes";
import { useNavSelect, type InspectMode, type Nav } from "../../components/three/museum/nav";
import { Ready } from "../../components/three/museum/Prepared";
import { StaticBatch } from "../../three/StaticBatch";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { COFFEE_ANGLE, COFFEE_STATION, type Station } from "../../three/museumPlan";
import type { CoffeeLink } from "./coffeeLink";
import { drinkById, type Vessel } from "./drinks";

/** the counter, in metres */
const COUNTER_W = 1.66;
const COUNTER_D = 0.68;
const COUNTER_H = 1.0;
/** the machine is modelled at its real size (42 cm wide), shown 1.5× on the counter */
const S = 1.5;
/** the drip tray's grate, where the drink stands (machine units) */
const TRAY_Y = 0.085;
/** under the portafilter */
const CUP_Z = 0.11;
/** the bottom of the spout, where the coffee leaves the machine */
const SPOUT_Y = 0.338;
const VESSELS: Vessel[] = ["glass", "mug", "cup"];
/** each vessel: its inside radius and height (where the drink is), and where its bottom stands */
const INSIDE: Record<Vessel, { r: number; h: number; y: number }> = {
  glass: { r: 0.031, h: 0.07, y: TRAY_Y + 0.006 },
  mug: { r: 0.033, h: 0.105, y: TRAY_Y + 0.006 },
  // the opaque cup hides its lower half: the drink shows in its upper, wider part
  cup: { r: 0.037, h: 0.023, y: TRAY_Y + 0.036 },
};
const BARS = 9;
/** the drink is shown a little larger than life, so it reads from where the visitor stands */
const V = 1.3;

/** The pressure gauge's dial: 0 to 12 bars on 270°, a red zone past 10. */
function drawDial(): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const ctx = c.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#f5f3ee";
    ctx.beginPath();
    ctx.arc(128, 128, 128, 0, Math.PI * 2);
    ctx.fill();
    ctx.translate(128, 128);
    const at = (v: number) => ((-135 + (v / 12) * 270) * Math.PI) / 180 - Math.PI / 2;
    ctx.strokeStyle = "#b03a2e";
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(0, 0, 100, at(10), at(12));
    ctx.stroke();
    ctx.strokeStyle = "#1d1d1b";
    ctx.fillStyle = "#1d1d1b";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.font = "600 26px sans-serif";
    for (let v = 0; v <= 12; v += 0.5) {
      const a = at(v);
      const major = v % 1 === 0;
      ctx.lineWidth = major ? 4 : 2;
      ctx.beginPath();
      ctx.moveTo(Math.cos(a) * (major ? 86 : 94), Math.sin(a) * (major ? 86 : 94));
      ctx.lineTo(Math.cos(a) * 106, Math.sin(a) * 106);
      ctx.stroke();
      if (major && v % 2 === 0) ctx.fillText(String(v), Math.cos(a) * 64, Math.sin(a) * 64);
    }
    ctx.font = "500 20px sans-serif";
    ctx.fillText("bars", 0, 52);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

/** dial angle of a pressure, as the needle's rotation about the gauge's axis */
const needleAngle = (bars: number) => -((-135 + (bars / 12) * 270) * Math.PI) / 180;

/** Pointer handlers shared by every part of the counter: hover names it, a click walks up to it, then opens it. */
function useEvents(id: string, onHover: (id: string | null) => void, onSelect: (id: string, mode: InspectMode) => void) {
  return useMemo(
    () => ({
      onPointerOver: (e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        onHover(id);
        document.body.style.cursor = "pointer";
      },
      onPointerMove: (e: ThreeEvent<PointerEvent>) => e.stopPropagation(),
      onPointerOut: () => {
        onHover(null);
        document.body.style.cursor = "";
      },
      onClick: (e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        if (e.delta > 6) return;
        onSelect(id, "model");
      },
    }),
    [id, onHover, onSelect],
  );
}

function useMaterials() {
  const steel = useTrim({ color: "#c9cfcc", metalness: 1, roughness: 0.24 });
  const brass = useTrim(ROTUNDA.trim);
  const m = useMemo(() => {
    const dial = drawDial();
    return {
      dial,
      green: new THREE.MeshStandardMaterial({ color: "#2f6a3a", roughness: 0.48, metalness: 0.12 }),
      black: new THREE.MeshStandardMaterial({ color: "#151515", roughness: 0.42 }),
      grate: new THREE.MeshStandardMaterial({ color: "#3a3d3c", roughness: 0.5, metalness: 0.8 }),
      face: new THREE.MeshStandardMaterial({ map: dial, roughness: 0.35 }),
      needle: new THREE.MeshBasicMaterial({ color: "#c0392b" }),
      walnut: new THREE.MeshStandardMaterial({ color: "#3b2717", roughness: 0.4, metalness: 0.05 }),
      ceramic: new THREE.MeshStandardMaterial({ color: "#6b2f16", roughness: 0.28 }),
      // single-sided, no depth write: drawn after the drink it holds
      glass: new THREE.MeshStandardMaterial({ color: "#e4eef2", roughness: 0.05, metalness: 0, transparent: true, opacity: 0.18, depthWrite: false }),
      coffee: new THREE.MeshStandardMaterial({ color: "#3a1d0c", roughness: 0.3 }),
      layers: [0, 1, 2].map(() => new THREE.MeshStandardMaterial({ color: "#3a1d0c", roughness: 0.32 })),
    };
  }, []);
  useEffect(
    () => () => {
      m.dial.dispose();
      for (const v of Object.values(m)) if (v instanceof THREE.Material) v.dispose();
      m.layers.forEach((x) => x.dispose());
    },
    [m],
  );
  return useMemo(() => ({ ...m, steel, brass }), [m, steel, brass]);
}

type Mats = ReturnType<typeof useMaterials>;

function useGeometries() {
  const g = useMemo(() => {
    const lathe = (pts: [number, number][], segs = 32) =>
      new THREE.LatheGeometry(
        pts.map(([r, y]) => new THREE.Vector2(r, y)),
        segs,
      );
    const wand = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.165, 0.455, 0.15),
      new THREE.Vector3(0.168, 0.43, 0.16),
      new THREE.Vector3(0.185, 0.39, 0.19),
      new THREE.Vector3(0.198, 0.32, 0.205),
      new THREE.Vector3(0.205, 0.2, 0.212),
      new THREE.Vector3(0.207, 0.165, 0.213),
    ]);
    // the unit cylinder of every layer of drink and of the stream: base at y = 0, scaled
    const unit = new THREE.CylinderGeometry(1, 1, 1, 24, 1).translate(0, 0.5, 0);
    return {
      wand: new THREE.TubeGeometry(wand, 48, 0.0065, 10, false),
      unit,
      stream: new THREE.CylinderGeometry(1, 1, 1, 8, 1, true).translate(0, -0.5, 0),
      glass: lathe([
        [0, 0],
        [0.034, 0],
        [0.036, 0.004],
        [0.039, 0.078],
        [0.0375, 0.078],
      ]),
      mug: lathe([
        [0, 0],
        [0.037, 0],
        [0.038, 0.004],
        [0.039, 0.112],
        [0.0375, 0.112],
      ]),
      cup: lathe([
        [0, 0],
        [0.024, 0],
        [0.026, 0.004],
        [0.04, 0.03],
        [0.046, 0.054],
        [0.043, 0.054],
        [0.038, 0.03],
      ]),
      saucer: lathe([
        [0, 0],
        [0.05, 0],
        [0.074, 0.008],
        [0.076, 0.012],
        [0.07, 0.011],
        [0.04, 0.006],
        [0, 0.006],
      ]),
      handle: new THREE.TorusGeometry(0.02, 0.0045, 8, 16, Math.PI),
    };
  }, []);
  useEffect(
    () => () => {
      for (const x of Object.values(g)) x.dispose();
    },
    [g],
  );
  return g;
}

/** The machine's body and the counter: nothing here moves (batched into a few draw calls). */
function Body({ m, g }: { m: Mats; g: ReturnType<typeof useGeometries> }) {
  // the counter's front: the black marble of the rotunda's floor inlay (its maps are already loaded)
  const marble = useFinish(ROTUNDA.inlay, { roughness: 0.3 });
  const handle = Math.atan2(-0.6, -0.8); // the portafilter's handle points to the front left
  return (
    <>
      {/* the counter: a walnut top on a black marble body, brass at its edge and its foot */}
      <mesh material={m.walnut} position={[0, COUNTER_H - 0.025, 0]}>
        <boxGeometry args={[COUNTER_W, 0.05, COUNTER_D]} />
      </mesh>
      <mesh material={m.brass} position={[0, COUNTER_H - 0.06, 0.005]}>
        <boxGeometry args={[COUNTER_W - 0.06, 0.02, COUNTER_D - 0.05]} />
      </mesh>
      <mesh material={marble} position={[0, (COUNTER_H - 0.07) / 2 + 0.07, -0.02]}>
        <boxGeometry args={[COUNTER_W - 0.1, COUNTER_H - 0.14, COUNTER_D - 0.12]} />
      </mesh>
      <mesh material={m.brass} position={[0, 0.035, -0.02]}>
        <boxGeometry args={[COUNTER_W - 0.08, 0.07, COUNTER_D - 0.1]} />
      </mesh>
      <group position={[0, COUNTER_H, -0.04]} scale={S}>
        {/* base, column, head */}
        <mesh material={m.green} position={[0, 0.03, 0]}>
          <boxGeometry args={[0.42, 0.06, 0.36]} />
        </mesh>
        <mesh material={m.steel} position={[0, 0.071, 0.07]}>
          <boxGeometry args={[0.4, 0.022, 0.24]} />
        </mesh>
        <mesh material={m.grate} position={[0, 0.0835, 0.07]}>
          <boxGeometry args={[0.37, 0.003, 0.21]} />
        </mesh>
        {/* the column stands back: the group head and the drink stand out in front of it */}
        <mesh material={m.green} position={[0, 0.26, -0.06]}>
          <boxGeometry args={[0.36, 0.4, 0.24]} />
        </mesh>
        <RoundedBox args={[0.42, 0.18, 0.36]} radius={0.02} smoothness={3} material={m.green} position={[0, 0.55, 0]} />
        {/* the cup rail's posts and the boiler knob */}
        {[-0.19, 0.19].map((x) => (
          <mesh key={x} material={m.steel} position={[x, 0.66, -0.13]}>
            <cylinderGeometry args={[0.005, 0.005, 0.05, 8]} />
          </mesh>
        ))}
        <mesh material={m.black} position={[0.226, 0.56, 0.06]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.026, 0.026, 0.035, 24]} />
        </mesh>
        {/* the pressure gauge */}
        <mesh material={m.steel} position={[0, 0.555, 0.184]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.044, 0.044, 0.014, 32]} />
        </mesh>
        <mesh material={m.face} position={[0, 0.555, 0.1915]}>
          <circleGeometry args={[0.037, 32]} />
        </mesh>
        {/* group head, bottomless portafilter and its spout */}
        <mesh material={m.steel} position={[0, 0.42, CUP_Z]}>
          <cylinderGeometry args={[0.072, 0.07, 0.075, 32]} />
        </mesh>
        <mesh material={m.steel} position={[0, 0.371, CUP_Z]}>
          <cylinderGeometry args={[0.06, 0.054, 0.028, 32]} />
        </mesh>
        <mesh material={m.steel} position={[0, SPOUT_Y + 0.016, CUP_Z]} rotation={[0, 0, Math.PI]}>
          <torusGeometry args={[0.022, 0.006, 8, 16, Math.PI]} />
        </mesh>
        <group position={[0, 0.371, CUP_Z]} rotation={[0, handle, 0]}>
          <mesh material={m.steel} position={[0.075, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.011, 0.013, 0.04, 12]} />
          </mesh>
          <mesh material={m.black} position={[0.15, -0.008, 0]} rotation={[0, 0, Math.PI / 2 + 0.12]}>
            <capsuleGeometry args={[0.018, 0.1, 6, 14]} />
          </mesh>
        </group>
        {/* the steam wand, its valve and its rubber grip */}
        <mesh material={m.steel} geometry={g.wand} />
        <mesh material={m.steel} position={[0.165, 0.45, 0.15]}>
          <cylinderGeometry args={[0.012, 0.012, 0.028, 12]} />
        </mesh>
        <mesh material={m.black} position={[0.19, 0.372, 0.196]} rotation={[0.3, 0, 0.3]}>
          <cylinderGeometry args={[0.0095, 0.0095, 0.05, 12]} />
        </mesh>
      </group>
    </>
  );
}

/** The parts that move, read from the link every frame (no React re-render while a coffee is made). */
function Brew({ link, m, g }: { link: CoffeeLink; m: Mats; g: ReturnType<typeof useGeometries> }) {
  const reduced = useReducedMotion();
  const needle = useRef<THREE.Group>(null);
  const stream = useRef<THREE.Mesh>(null);
  const vessels = useRef<Record<Vessel, THREE.Group | null>>({ glass: null, mug: null, cup: null });
  const layers = useRef<(THREE.Mesh | null)[]>([null, null, null]);
  // what each layer is made of: its share of the vessel's height (set when the drink changes)
  const shares = useRef<number[]>([0, 0, 0]);
  const bars = useRef(0);

  useEffect(() => {
    const apply = () => {
      const s = link.get();
      if (!s.drink) return;
      const d = drinkById(s.drink);
      for (let i = 0; i < 3; i++) {
        const layer = d.layers[i];
        shares.current[i] = layer ? layer[0] : 0;
        if (layer) m.layers[i]?.color.set(layer[1]);
      }
      m.coffee.color.set(d.layers.find(([, c]) => c !== "#f2ece1")?.[1] ?? "#3a1d0c");
    };
    apply();
    return link.subscribe(apply);
  }, [link, m]);

  useFrame((_, dt) => {
    const s = link.get();
    const brewing = s.phase === "brewing";
    const vessel = s.drink ? drinkById(s.drink).vessel : null;
    for (let i = 0; i < VESSELS.length; i++) {
      const v = VESSELS[i] as Vessel;
      const g = vessels.current[v];
      if (g) g.visible = v === vessel;
    }
    // the pressure climbs to 9 bars while the pump runs
    const target = brewing ? BARS + Math.sin(performance.now() / 260) * (reduced ? 0 : 0.25) : 0;
    bars.current = reduced ? target : bars.current + (target - bars.current) * (1 - Math.exp(-dt * 4));
    if (needle.current) needle.current.rotation.z = needleAngle(bars.current);

    const inside = vessel ? INSIDE[vessel] : INSIDE.glass;
    const p = s.phase === "idle" ? 0 : s.progress;
    let y = inside.y;
    let total = 0;
    for (let i = 0; i < 3; i++) total += shares.current[i] ?? 0;
    let left = p * total; // the share of the vessel filled so far, layer after layer
    for (let i = 0; i < 3; i++) {
      const mesh = layers.current[i];
      if (!mesh) continue;
      const h = Math.min(left, shares.current[i] ?? 0) * inside.h;
      left = Math.max(0, left - (shares.current[i] ?? 0));
      mesh.visible = !!vessel && h > 0.0005;
      mesh.position.y = y;
      mesh.scale.set(inside.r, Math.max(h, 0.0001), inside.r);
      y += h;
    }
    const st = stream.current;
    if (st) {
      st.visible = brewing && !reduced && p < 0.97;
      st.scale.set(0.0032, Math.max(0.001, SPOUT_Y - (y * V - TRAY_Y * (V - 1))), 0.0032);
    }
  });

  return (
    <group position={[0, COUNTER_H, -0.04]} scale={S}>
      <group ref={needle} position={[0, 0.555, 0.1925]}>
        <mesh material={m.needle} position={[0, 0.013, 0]}>
          <boxGeometry args={[0.003, 0.03, 0.0015]} />
        </mesh>
        <mesh material={m.steel}>
          <cylinderGeometry args={[0.004, 0.004, 0.004, 12]} />
        </mesh>
      </group>
      <mesh ref={stream} geometry={g.stream} material={m.coffee} position={[0, SPOUT_Y, CUP_Z]} />
      <group position={[0, -TRAY_Y * (V - 1), CUP_Z]} scale={V}>
        {[0, 1, 2].map((i) => (
          <mesh
            key={i}
            ref={(el) => {
              layers.current[i] = el;
            }}
            geometry={g.unit}
            material={m.layers[i]}
            position={[0, TRAY_Y, 0]}
            scale={[0.03, 0.01, 0.03]}
          />
        ))}
        <group
          ref={(el) => {
            vessels.current.glass = el;
          }}
        >
          <mesh geometry={g.glass} material={m.glass} position={[0, TRAY_Y, 0]} />
        </group>
        <group
          ref={(el) => {
            vessels.current.mug = el;
          }}
        >
          <mesh geometry={g.mug} material={m.glass} position={[0, TRAY_Y, 0]} />
          <mesh geometry={g.handle} material={m.glass} position={[0.039, TRAY_Y + 0.058, 0]} rotation={[0, 0, -Math.PI / 2]} />
        </group>
        <group
          ref={(el) => {
            vessels.current.cup = el;
          }}
        >
          <mesh geometry={g.saucer} material={m.ceramic} position={[0, TRAY_Y, 0]} />
          <mesh geometry={g.cup} material={m.ceramic} position={[0, TRAY_Y + 0.006, 0]} />
          <mesh geometry={g.handle} material={m.ceramic} position={[0.044, TRAY_Y + 0.034, 0]} rotation={[0, 0, -Math.PI / 2]} scale={0.8} />
        </group>
      </group>
    </group>
  );
}

export interface CoffeeCounterProps {
  station: Station;
  link: CoffeeLink;
  /** the visitor is at the counter or hovers it: its floor ring lights up */
  active: boolean;
  open: boolean;
  onHover: (id: string | null) => void;
  onSelect: (id: string, mode: InspectMode) => void;
}

export function CoffeeCounter({ station, link, active, open, onHover, onSelect }: CoffeeCounterProps) {
  const events = useEvents(station.id, onHover, onSelect);
  const m = useMaterials();
  const g = useGeometries();
  // the dial is the counter's only texture, 256 px: on the GPU at once, so the counter does not
  // wait for its turn behind the whole museum's upload queue (see Prepared and gpu.ts)
  const gl = useThree((s) => s.gl);
  useLayoutEffect(() => gl.initTexture(m.dial), [gl, m.dial]);
  const ring = useRef<THREE.MeshBasicMaterial>(null);
  useFrame((_, dt) => {
    if (ring.current) ring.current.opacity += ((active && !open ? 0.85 : 0) - ring.current.opacity) * (1 - Math.exp(-dt * 8));
  });

  return (
    <group position={[station.x, 0, station.z]} rotation={[0, -COFFEE_ANGLE, 0]}>
      <Ready critical>
        <group {...events}>
          <StaticBatch name="batch:cafe">
            <Body m={m} g={g} />
          </StaticBatch>
          <group userData={{ noBatch: true }}>
            <Brew link={link} m={m} g={g} />
          </group>
          {/* one invisible target for the pointer: the counter and the machine */}
          <mesh position={[0, 0.98, 0]} visible={false}>
            <boxGeometry args={[COUNTER_W + 0.1, 1.96, COUNTER_D + 0.1]} />
          </mesh>
        </group>
        {/* the museum's selection cue: a thin brass ring on the floor */}
        <mesh position={[0, 0.012, 0.2]} rotation={[-Math.PI / 2, 0, 0]} userData={{ noBatch: true }}>
          <ringGeometry args={[1.1, 1.14, 96, 1, Math.PI * 1.08, Math.PI * 0.84]} />
          <meshBasicMaterial ref={ring} color={ROTUNDA.trim.color} transparent opacity={0} toneMapped={false} depthWrite={false} />
        </mesh>
      </Ready>
      {/* its name on the floor, in the rotunda's lettering, read from where you stand */}
      <group position={[0, 0.011, 1.45]} rotation={[-Math.PI / 2, 0, 0]}>
        <Text font={FONTS.archives} fontSize={0.2} color="#2a2016" anchorX="center" anchorY="middle">
          {station.title}
        </Text>
        <Text font={FONTS.mono} fontSize={0.085} position={[0, -0.2, 0]} color="#5b4f40" anchorX="center" anchorY="middle">
          LITHA ESPRESSO · CHARTRES
        </Text>
      </group>
    </group>
  );
}

/** The counter as the museum mounts it (lazily, inside GalleryScene's canvas), wired to the visitor's navigation. */
export default function CoffeeStation({ nav, link, onSelect }: { nav: Nav; link: CoffeeLink; onSelect: (id: string, mode: InspectMode) => void }) {
  const station = (nav.plan.stations ?? []).find((s) => s.id === COFFEE_STATION.id);
  const sid = station?.id;
  // only what the counter shows: hovering an exhibit elsewhere does not re-render it
  const active = useNavSelect(nav, (s) => !!sid && (s.focus === sid || s.hover === sid || s.inspect?.id === sid));
  const open = useNavSelect(nav, (s) => !!sid && s.inspect?.id === sid);
  const onHover = useMemo(() => (id: string | null) => nav.set({ hover: id }), [nav]);
  if (!station) return null;
  return <CoffeeCounter station={station} link={link} active={active} open={open} onHover={onHover} onSelect={onSelect} />;
}
