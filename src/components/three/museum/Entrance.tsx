// The way in (museumPlan.ts, ENTRANCE): the forecourt under a night sky ("la Nuit de l'Info"), the
// facade and its portico with the museum's name on the frieze, two banners for the two eras, then
// the welcome hall that fans out between the two wings flanking it (desk, the museum's map, the
// visit in a few words), and a stone vestibule into the rotunda. Everything here is static: it is
// batched (StaticBatch in GalleryScene), lit by the shared spotlight pool, and shown only when it
// can be seen (Culler).
import { Suspense, useEffect, useMemo } from "react";
import { Stars, Text } from "@react-three/drei";
import * as THREE from "three";
import { FONTS } from "../../../design/fonts";
import { ROTUNDA, THEMES, type Finish } from "../../../design/themes";
import { getRoom } from "../../../lib/rooms";
import { ENTRANCE, entranceHalf, fromWing, ROTUNDA_R, WING_HALF, type MuseumPlan } from "../../../three/museumPlan";
import { tiledBox } from "../../../three/tiling";
import { DecorModel } from "./Decor";
import { Ready } from "./Prepared";
import { blocker, useFinish, useTrim } from "./finishes";
import type { FloorHandlers } from "./Wing";

const E = ENTRANCE;
const T = "/textures/themes";
const PAVING: Finish = { map: `${T}/concrete`, color: "#c9c5bc", tile: 2.4, roughness: 0.85 };
const PLASTER: Finish = { map: `${T}/plaster`, color: "#efebe4", tile: 3, reliefOnly: true };
/** a wall's thickness */
const WALL_T = 0.3;
/** how much wider (across x) a slanted wall's thickness is than the wall itself */
const SLANT = 1 / Math.cos(Math.PI / 5);

/** A wall from (x0, z0) to (x1, z1) on the floor, `h` high, `t` thick, its UVs in metres / tile. */
function useWall(x0: number, z0: number, x1: number, z1: number, h: number, t: number, tile: number) {
  return useMemo(() => {
    const dx = x1 - x0;
    const dz = z1 - z0;
    const len = Math.hypot(dx, dz);
    return { geo: tiledBox(len, h, t, tile), pos: [(x0 + x1) / 2, h / 2, (z0 + z1) / 2] as [number, number, number], ry: Math.atan2(-dz, dx) };
  }, [x0, z0, x1, z1, h, t, tile]);
}

function Wall({ from, to, h, t = WALL_T, y = 0, material, tile = 3 }: { from: [number, number]; to: [number, number]; h: number; t?: number; y?: number; material: THREE.Material; tile?: number }) {
  const w = useWall(from[0], from[1], to[0], to[1], h, t, tile);
  useEffect(() => () => w.geo.dispose(), [w]);
  return <mesh geometry={w.geo} material={material} position={[w.pos[0], w.pos[1] + y, w.pos[2]]} rotation={[0, w.ry, 0]} {...blocker} />;
}

/** A flat polygon on the floor (points as x, z), its UVs in metres / tile. `down` faces it downwards (a ceiling). */
function usePolygon(points: [number, number][], tile: number, down = false) {
  return useMemo(() => {
    // the shape is drawn in x, y; laid flat, y becomes -z (floor) or z (ceiling)
    const shape = new THREE.Shape(points.map(([x, z]) => new THREE.Vector2(x, down ? z : -z)));
    const g = new THREE.ShapeGeometry(shape);
    const pos = g.attributes.position as THREE.BufferAttribute;
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i) / tile, pos.getY(i) / tile);
    return g;
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the points are derived from constants
  }, [tile, down]);
}

/* ------------------------------------------------------------------ the sky */

/** The night above the forecourt: a deep blue dome, lighter at the horizon, and the stars (drei, as in V2's observatory). */
function NightSky() {
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: {
          zenith: { value: new THREE.Color("#04070f") },
          horizon: { value: new THREE.Color("#1d2a44") },
          ground: { value: new THREE.Color("#07090d") },
        },
        vertexShader: /* glsl */ `
          varying vec3 vDir;
          void main() {
            vDir = normalize(position);
            gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          }`,
        fragmentShader: /* glsl */ `
          uniform vec3 zenith; uniform vec3 horizon; uniform vec3 ground;
          varying vec3 vDir;
          void main() {
            float h = normalize(vDir).y;
            vec3 sky = mix(horizon, zenith, smoothstep(0.0, 0.55, h));
            gl_FragColor = vec4(h < 0.0 ? mix(horizon * 0.6, ground, smoothstep(0.0, -0.06, h)) : sky, 1.0);
            #include <colorspace_fragment>
          }`,
      }),
    [],
  );
  useEffect(() => () => material.dispose(), [material]);
  return (
    <group position={[0, 0, (E.facadeZ + E.plazaEnd) / 2]}>
      <mesh material={material} renderOrder={-1}>
        <sphereGeometry args={[52, 32, 16]} />
      </mesh>
      {/* still stars: nothing moves out here, nothing to redraw for */}
      <Stars radius={46} depth={4} count={1800} factor={2.6} saturation={0.15} fade speed={0} />
    </group>
  );
}

/* ------------------------------------------------------------------ the facade */

/** The facade's wall, with its three doors: the middle one open, the side ones closed, glazed. */
function Facade({ stone, trim }: { stone: THREE.Material; trim: THREE.Material }) {
  const z0 = E.facadeZ;
  const z1 = E.facadeZ + E.facadeT;
  const half = entranceHalf(z1) + WALL_T;
  // the stretches of wall between the doors, full height, and the walls above the doors
  const openings = [
    { x: E.sideDoors[0], half: E.sideDoorHalf, h: E.sideDoorH },
    { x: 0, half: E.doorHalf, h: E.doorH },
    { x: E.sideDoors[1], half: E.sideDoorHalf, h: E.sideDoorH },
  ];
  const piers: [number, number][] = [];
  let from = -half;
  for (const o of openings) {
    piers.push([from, o.x - o.half]);
    from = o.x + o.half;
  }
  piers.push([from, half]);
  // the closed side doors: dark glass with the hall's light behind it
  const glass = useMemo(() => new THREE.MeshStandardMaterial({ color: "#1b2433", roughness: 0.08, metalness: 0.6, emissive: new THREE.Color("#dfe7f5"), emissiveIntensity: 0.12 }), []);
  // the open leaves: clear, barely tinted
  const leaf = useMemo(() => new THREE.MeshStandardMaterial({ color: "#9fb3c8", roughness: 0.05, metalness: 0.2, transparent: true, opacity: 0.22, depthWrite: false }), []);
  useEffect(
    () => () => {
      glass.dispose();
      leaf.dispose();
    },
    [glass, leaf],
  );
  return (
    <group>
      {piers.map(([a, b]) => (
        <Wall key={a} from={[a, (z0 + z1) / 2]} to={[b, (z0 + z1) / 2]} h={E.top} t={E.facadeT} material={stone} />
      ))}
      {openings.map((o) => (
        <group key={o.x}>
          <Wall from={[o.x - o.half, (z0 + z1) / 2]} to={[o.x + o.half, (z0 + z1) / 2]} h={E.top - o.h} y={o.h} t={E.facadeT} material={stone} />
          {/* a bronze frame round the opening, on the outside */}
          {[-1, 1].map((s) => (
            <mesh key={s} material={trim} position={[o.x + s * (o.half + 0.05), o.h / 2, z1 + 0.03]}>
              <boxGeometry args={[0.1, o.h, 0.08]} />
            </mesh>
          ))}
          <mesh material={trim} position={[o.x, o.h + 0.05, z1 + 0.03]}>
            <boxGeometry args={[o.half * 2 + 0.2, 0.1, 0.08]} />
          </mesh>
          {/* the side doors are closed: lit glass in bronze */}
          {o.x !== 0 && (
            <group position={[o.x, 0, (z0 + z1) / 2]}>
              <mesh material={glass} position={[0, o.h / 2, 0]}>
                <boxGeometry args={[o.half * 2, o.h, 0.04]} />
              </mesh>
              <mesh material={trim} position={[0, o.h / 2, 0]}>
                <boxGeometry args={[0.06, o.h, 0.08]} />
              </mesh>
            </group>
          )}
        </group>
      ))}
      {/* the middle door's two glass leaves stand open, against the hall's side of the wall */}
      {[-1, 1].map((s) => (
        <group key={s} position={[s * E.doorHalf, 0, z0 - 0.05]} rotation={[0, s * 1.35, 0]}>
          <mesh material={leaf} position={[-s * E.doorHalf * 0.5, E.doorH / 2 - 0.02, 0]}>
            <boxGeometry args={[E.doorHalf - 0.04, E.doorH - 0.06, 0.04]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** The portico: six columns, the entablature with the museum's name, two banners, the lamps under its ceiling. */
function Portico({ stone, trim }: { stone: THREE.Material; trim: THREE.Material }) {
  // instanced like V3's colonnades (Architecture.tsx): one draw for the shafts, one for bases and capitals
  const shafts = useMemo(() => new THREE.CylinderGeometry(E.colR * 0.92, E.colR, E.colH - 0.7, 32), []);
  const blocks = useMemo(() => new THREE.BoxGeometry(E.colR * 2.4, 0.35, E.colR * 2.4), []);
  useEffect(
    () => () => {
      shafts.dispose();
      blocks.dispose();
    },
    [shafts, blocks],
  );
  const front = E.colZ + E.colR * 1.2 + 0.1;
  const back = E.facadeZ + E.facadeT;
  const halfW = Math.abs(E.columns[0]) + 1.2;
  const lit = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color("#f2f5fb").multiplyScalar(2.2), toneMapped: false }), []);
  useEffect(() => () => lit.dispose(), [lit]);
  return (
    <group>
      {E.columns.map((x) => (
        <group key={x} position={[x, 0, E.colZ]}>
          <mesh geometry={shafts} material={stone} position={[0, 0.35 + (E.colH - 0.7) / 2, 0]} {...blocker} />
          <mesh geometry={blocks} material={stone} position={[0, 0.175, 0]} />
          <mesh geometry={blocks} material={stone} position={[0, E.colH - 0.175, 0]} />
        </group>
      ))}
      {/* the entablature, from the columns back to the facade: the frieze in front, the portico's ceiling under it */}
      <Wall from={[-halfW, (front + back) / 2]} to={[halfW, (front + back) / 2]} h={E.top - E.colH} y={E.colH} t={front - back} material={stone} />
      {[E.colH + 0.06, E.top - 0.08].map((y) => (
        <mesh key={y} material={trim} position={[0, y, front + 0.02]}>
          <boxGeometry args={[halfW * 2 + 0.06, 0.07, 0.05]} />
        </mesh>
      ))}
      <Text font={FONTS.archives} fontSize={0.78} letterSpacing={0.14} position={[0, E.colH + 0.95, front + 0.03]} anchorX="center" anchorY="middle" color="#2b2219">
        MUSÉE DU FUTUR
      </Text>
      <Text font={FONTS.mono} fontSize={0.24} letterSpacing={0.4} position={[0, E.colH + 0.36, front + 0.03]} anchorX="center" anchorY="middle" color="#4c4031">
        2006 — 2046
      </Text>
      {/* lamps in the portico's ceiling, between the columns */}
      {[-6.1, -3.15, 0, 3.15, 6.1].map((x) => (
        <mesh key={x} material={lit} position={[x, E.colH - 0.01, (E.colZ + back) / 2]} rotation={[Math.PI / 2, 0, 0]}>
          <circleGeometry args={[0.16, 24]} />
        </mesh>
      ))}
      <Banner x={-3.15} era="archives" />
      <Banner x={3.15} era="future" />
    </group>
  );
}

/** A banner hung between two columns: the archives (2006–2026) on the left, the prospective (2027–2046) on the right. */
function Banner({ x, era }: { x: number; era: "archives" | "future" }) {
  const archives = era === "archives";
  const bg = archives ? "#efe6d3" : "#0d1626";
  const ink = archives ? "#2a2016" : "#d6f1ff";
  const accent = archives ? "#9c7a3c" : "#38bdf8";
  const top = E.colH - 0.5;
  const h = 4.6;
  return (
    <group position={[x, top - h / 2, E.colZ]}>
      <mesh>
        <planeGeometry args={[1.5, h]} />
        <meshStandardMaterial color={bg} roughness={0.9} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, h / 2 + 0.03, 0]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.025, 0.025, 1.7, 8]} />
        <meshStandardMaterial color={ROTUNDA.trim.color} metalness={ROTUNDA.trim.metalness} roughness={ROTUNDA.trim.roughness} />
      </mesh>
      <mesh position={[0, h / 2 - 0.5, 0.005]}>
        <planeGeometry args={[1.1, 0.03]} />
        <meshBasicMaterial color={accent} toneMapped={false} />
      </mesh>
      <Text font={archives ? FONTS.archives : FONTS.future} fontSize={0.27} maxWidth={1.3} position={[0, h / 2 - 0.82, 0.01]} anchorX="center" anchorY="top" textAlign="center" color={ink}>
        {archives ? "Archives" : "Prospective"}
      </Text>
      <Text font={FONTS.mono} fontSize={0.12} position={[0, h / 2 - 1.3, 0.01]} anchorX="center" anchorY="top" color={ink}>
        {archives ? "2006 – 2026" : "2027 – 2046"}
      </Text>
      <Text font={FONTS.mono} fontSize={0.075} maxWidth={1.2} lineHeight={1.5} position={[0, -h / 2 + 0.9, 0.01]} anchorX="center" anchorY="middle" textAlign="center" color={ink}>
        {archives ? "Ce qui a vraiment eu lieu" : "Souvenirs rapportés de 2046"}
      </Text>
    </group>
  );
}

/* ------------------------------------------------------------------ the forecourt */

function Forecourt({ onFloor, stone, trim }: { onFloor: FloorHandlers; stone: THREE.Material; trim: THREE.Material }) {
  const paving = useFinish(PAVING, { roughness: 0.85, flatRoughness: true });
  const inlay = useFinish(ROTUNDA.inlay, { roughness: 0.35 });
  const z0 = E.facadeZ + E.facadeT;
  const z1 = E.plazaEnd;
  const floor = usePolygon(
    [
      [-entranceHalf(z0) - WALL_T, z0],
      [entranceHalf(z0) + WALL_T, z0],
      [entranceHalf(z1) + WALL_T, z1],
      [-entranceHalf(z1) - WALL_T, z1],
    ],
    PAVING.tile,
  );
  useEffect(() => () => floor.dispose(), [floor]);
  const wallH = 7.5;
  return (
    <group>
      <mesh geometry={floor} material={paving} rotation={[-Math.PI / 2, 0, 0]} {...onFloor} />
      {/* the step-free way in: a dark stone walk from the parapet to the door */}
      <mesh material={inlay} position={[0, 0.004, (z0 + z1) / 2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[E.doorHalf * 2 + 0.4, z1 - z0]} />
      </mesh>
      {/* the two wings' outer walls, on either side: stone, a plinth and a cornice */}
      {[-1, 1].map((s) => {
        const a: [number, number] = [s * (entranceHalf(z0) + (WALL_T / 2) * SLANT), z0 - 0.3];
        const b: [number, number] = [s * (entranceHalf(z1) + (WALL_T / 2) * SLANT), z1];
        return (
          <group key={s}>
            <Wall from={a} to={b} h={wallH} material={stone} />
            <Wall from={[a[0] - s * 0.12, a[1]]} to={[b[0] - s * 0.12, b[1]]} h={0.5} t={0.12} material={trim} />
            <Wall from={[a[0] - s * 0.14, a[1]]} to={[b[0] - s * 0.14, b[1]]} h={0.18} y={wallH - 0.18} t={0.2} material={stone} />
          </group>
        );
      })}
      {/* a low parapet closes the forecourt behind the visitor */}
      <Wall from={[-entranceHalf(z1) - WALL_T, z1 + 0.2]} to={[entranceHalf(z1) + WALL_T, z1 + 0.2]} h={1} t={0.4} material={stone} />
      <Suspense>
        {E.lamps.map((l) => (
          <DecorModel key={`${l.x},${l.z}`} url="/models/decor/street_lamp_01.glb" size={4.2} position={[l.x, 0, l.z]} rotation={l.x < 0 ? Math.PI / 2 : -Math.PI / 2} />
        ))}
        {E.planters.map((p) => (
          <group key={`${p.x},${p.z}`} position={[p.x, 0, p.z]}>
            <DecorModel url="/models/decor/planter_box_01.glb" size={1.7} position={[0, 0, 0]} rotation={p.x < 0 ? 0.6 : -0.6} />
          </group>
        ))}
        {E.seats.map((p) => (
          <DecorModel key={p.x} url="/models/decor/modular_street_seating.glb" size={2.6} position={[p.x, 0, p.z]} rotation={p.ry} />
        ))}
      </Suspense>
    </group>
  );
}

/* ------------------------------------------------------------------ the hall */

/** The museum's map, drawn from the plan: the rotunda, the five rooms in their colours, the way in, and where you stand. */
function useMapTexture(plan: MuseumPlan) {
  const { texture, draw } = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 1024;
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    const draw = () => {
      const ctx = c.getContext("2d");
      if (!ctx) return;
      const s = 7.2; // pixels per metre
      const cx = 512;
      const cy = 470; // the rotunda's centre; the entrance is below it, forward is up
      const P = (x: number, z: number): [number, number] => [cx + x * s, cy + z * s];
      ctx.fillStyle = "#f4efe5";
      ctx.fillRect(0, 0, 1024, 1024);
      ctx.fillStyle = "#2a2016";
      ctx.font = "600 52px 'Fraunces Variable', Fraunces, Georgia, serif";
      ctx.textAlign = "left";
      ctx.fillText("Plan du musée", 56, 92);
      const poly = (pts: [number, number][], fill: string) => {
        ctx.beginPath();
        pts.forEach(([x, z], i) => (i ? ctx.lineTo(...P(x, z)) : ctx.moveTo(...P(x, z))));
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
      };
      // the entrance: vestibule, hall, forecourt
      poly(
        [
          [-E.neckHalf, ROTUNDA_R - 0.5],
          [E.neckHalf, ROTUNDA_R - 0.5],
          [E.neckHalf, E.neckEnd],
          [entranceHalf(E.neckEnd), E.neckEnd],
          [entranceHalf(E.plazaEnd), E.plazaEnd],
          [-entranceHalf(E.plazaEnd), E.plazaEnd],
          [-entranceHalf(E.neckEnd), E.neckEnd],
          [-E.neckHalf, E.neckEnd],
        ],
        "#d8cfbf",
      );
      ctx.fillStyle = "#b9ad97";
      const [fx, fy] = P(-entranceHalf(E.facadeZ + E.facadeT), E.facadeZ);
      ctx.fillRect(fx, fy, entranceHalf(E.facadeZ + E.facadeT) * 2 * s, E.facadeT * s);
      // the five rooms
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (const w of plan.wings) {
        const band = THEMES[w.room].band;
        const corners = [fromWing(w, -WING_HALF, 0), fromWing(w, WING_HALF, 0), fromWing(w, WING_HALF, w.endZ), fromWing(w, -WING_HALF, w.endZ)];
        poly(
          corners.map((v) => [v.x, v.z]),
          band,
        );
        const mid = fromWing(w, 0, w.endZ * 0.55);
        const [mx, my] = P(mid.x, mid.z);
        ctx.fillStyle = "#10131a";
        ctx.beginPath();
        ctx.arc(mx, my, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.font = "600 30px 'IBM Plex Mono', monospace";
        ctx.fillText(String(w.index + 1), mx, my + 1);
      }
      // the rotunda
      ctx.beginPath();
      ctx.arc(cx, cy, ROTUNDA_R * s, 0, Math.PI * 2);
      ctx.fillStyle = "#e6dfd2";
      ctx.fill();
      ctx.strokeStyle = "#b39462";
      ctx.lineWidth = 4;
      ctx.stroke();
      // you are here, by the map in the hall
      const [hx, hy] = P(E.map.x + 1.2, E.map.z + 0.8);
      ctx.fillStyle = "#c0392b";
      ctx.beginPath();
      ctx.arc(hx, hy, 11, 0, Math.PI * 2);
      ctx.fill();
      // the legend
      ctx.textAlign = "left";
      ctx.font = "500 25px 'IBM Plex Mono', monospace";
      plan.wings.forEach((w, i) => {
        const y = 820 + i * 36;
        ctx.fillStyle = THEMES[w.room].band;
        ctx.fillRect(56, y - 12, 24, 24);
        ctx.fillStyle = "#2a2016";
        ctx.fillText(`${w.index + 1}  ${getRoom(w.room)?.name ?? ""}`, 94, y + 1);
      });
      ctx.fillStyle = "#c0392b";
      ctx.beginPath();
      ctx.arc(780, 820, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#2a2016";
      ctx.fillText("Vous êtes ici", 804, 821);
      t.needsUpdate = true;
    };
    draw();
    return { texture: t, draw };
  }, [plan]);
  useEffect(() => {
    // drawn again once the page's fonts are in (the first drawing may have used the fallbacks)
    let live = true;
    void document.fonts?.ready.then(() => live && draw());
    return () => {
      live = false;
      texture.dispose();
    };
  }, [texture, draw]);
  return texture;
}

function Hall({ plan, onFloor, stone, trim }: { plan: MuseumPlan; onFloor: FloorHandlers; stone: THREE.Material; trim: THREE.Material }) {
  const floorMat = useFinish(ROTUNDA.floor, { roughness: 0.4, flatRoughness: true });
  const inlay = useFinish(ROTUNDA.inlay, { roughness: 0.3 });
  const plaster = useFinish(PLASTER, { side: THREE.DoubleSide, roughness: 0.9, flatRoughness: true });
  const map = useMapTexture(plan);
  const nEnd = E.neckEnd;
  const fz = E.facadeZ;
  const hN = entranceHalf(nEnd);
  const hF = entranceHalf(fz + E.facadeT);
  const start = ROTUNDA_R - 0.25; // the vestibule's floor starts inside the drum's doorway
  const floor = usePolygon(
    [
      [-E.neckHalf, start],
      [E.neckHalf, start],
      [E.neckHalf, nEnd],
      [hN, nEnd],
      [hF, fz + E.facadeT],
      [-hF, fz + E.facadeT],
      [-hN, nEnd],
      [-E.neckHalf, nEnd],
    ],
    ROTUNDA.floor.tile,
  );
  const ceiling = usePolygon(
    [
      [-hN, nEnd],
      [hN, nEnd],
      [entranceHalf(fz), fz],
      [-entranceHalf(fz), fz],
    ],
    3,
    true,
  );
  useEffect(
    () => () => {
      floor.dispose();
      ceiling.dispose();
    },
    [floor, ceiling],
  );
  const laylight = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color("#eef3fb").multiplyScalar(1.6), toneMapped: false }), []);
  useEffect(() => () => laylight.dispose(), [laylight]);
  const ink = "#2a2016";
  // the walls' inner faces, and the turn of a text set on them (facing into the hall)
  const wallTurn = (s: number) => -s * (Math.PI / 2 - Math.PI / 5);
  const onWall = (s: number, z: number, out = 0.02): [number, number, number] => [s * (entranceHalf(z) - out), 0, z];
  return (
    <group>
      <mesh geometry={floor} material={floorMat} position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]} {...onFloor} />
      <mesh material={inlay} position={[0, 0.005, (start + fz) / 2]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[0.5, fz - start]} />
      </mesh>
      <mesh geometry={ceiling} material={plaster} position={[0, E.hallH, 0]} rotation={[Math.PI / 2, 0, 0]} />
      <mesh material={laylight} position={[0, E.hallH - 0.02, (nEnd + 2 + fz - 1.5) / 2]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[1.1, fz - 1.5 - nEnd - 2]} />
      </mesh>
      {/* the vestibule: stone jambs from the rotunda's doorway to the hall, a soffit over them */}
      {[-1, 1].map((s) => (
        <Wall key={s} from={[s * (E.neckHalf + WALL_T / 2), start - 0.3]} to={[s * (E.neckHalf + WALL_T / 2), nEnd]} h={E.neckH} material={stone} />
      ))}
      <Wall from={[-E.neckHalf - WALL_T, (start - 0.3 + nEnd) / 2]} to={[E.neckHalf + WALL_T, (start - 0.3 + nEnd) / 2]} h={0.3} y={E.neckH} t={nEnd - start + 0.3} material={stone} />
      {/* the hall's back wall, round the vestibule's mouth, and the collections' name over it */}
      {[-1, 1].map((s) => (
        <Wall key={s} from={[s * E.neckHalf, nEnd - WALL_T / 2]} to={[s * (hN + WALL_T), nEnd - WALL_T / 2]} h={E.hallH} material={stone} />
      ))}
      <Wall from={[-E.neckHalf, nEnd - WALL_T / 2]} to={[E.neckHalf, nEnd - WALL_T / 2]} h={E.hallH - E.neckH} y={E.neckH} material={stone} />
      <mesh material={trim} position={[0, E.neckH + 0.05, nEnd + 0.02]}>
        <boxGeometry args={[E.neckHalf * 2 + 0.2, 0.1, 0.06]} />
      </mesh>
      <Text font={FONTS.mono} fontSize={0.15} letterSpacing={0.3} position={[0, E.neckH + 1.15, nEnd + 0.01]} anchorX="center" anchorY="middle" color={ink}>
        COLLECTIONS
      </Text>
      <Text font={FONTS.archives} fontSize={0.34} position={[0, E.neckH + 0.65, nEnd + 0.01]} anchorX="center" anchorY="middle" color={ink}>
        2006 — 2046
      </Text>
      {/* the side walls, fanning out with the wings beside them */}
      {[-1, 1].map((s) => (
        <Wall key={s} from={[s * (hN + (WALL_T / 2) * SLANT), nEnd - WALL_T]} to={[s * (entranceHalf(fz) + (WALL_T / 2) * SLANT), fz]} h={E.hallH} material={stone} />
      ))}
      {/* on the left wall, the museum in a few words (the home page's own) */}
      <group position={onWall(-1, 14.8)} rotation={[0, wallTurn(-1), 0]}>
        <Text font={FONTS.mono} fontSize={0.1} letterSpacing={0.2} position={[-1.7, 4.55, 0]} anchorX="left" anchorY="middle" color="#5b4f40">
          TRANSMISSION REÇUE · 2046 → 2026
        </Text>
        <Text font={FONTS.archives} fontSize={0.52} position={[-1.7, 4.05, 0]} anchorX="left" anchorY="middle" color={ink}>
          Le Musée du Futur
        </Text>
        <Text font={FONTS.archives} fontSize={0.15} maxWidth={3.5} lineHeight={1.45} position={[-1.7, 3.55, 0]} anchorX="left" anchorY="top" color="#3a2e1e">
          {
            "J'ai tapé n'importe quoi dans le prompt d'une obscure IA, et je me suis retrouvée en 2046. J'y ai vu ce que l'Humanité avait réussi : des inventions géniales, des découvertes, des hasards heureux.\n\nJe suis revenue en 2026 avec ces souvenirs. Ils commencent déjà à s'effacer : chaque œuvre que vous regardez en restaure un."
          }
        </Text>
      </group>
      {/* on the right wall, the five rooms in their colours, and how to walk */}
      <group position={onWall(1, 14.8)} rotation={[0, wallTurn(1), 0]}>
        <Text font={FONTS.mono} fontSize={0.1} letterSpacing={0.2} position={[-1.6, 4.55, 0]} anchorX="left" anchorY="middle" color="#5b4f40">
          CINQ SALLES · UNE LIGNE DU TEMPS
        </Text>
        {plan.wings.map((w, i) => (
          <group key={w.room} position={[-1.6, 4.05 - i * 0.42, 0]}>
            <mesh position={[0.1, 0, 0.005]}>
              <circleGeometry args={[0.1, 24]} />
              <meshBasicMaterial color={THEMES[w.room].band} toneMapped={false} />
            </mesh>
            <Text font={FONTS.archives} fontSize={0.2} position={[0.32, 0, 0.01]} anchorX="left" anchorY="middle" color={ink}>
              {`${w.index + 1}  ${getRoom(w.room)?.name ?? ""}`}
            </Text>
          </group>
        ))}
        <Text font={FONTS.mono} fontSize={0.085} maxWidth={3.4} lineHeight={1.6} position={[-1.6, 1.75, 0]} anchorX="left" anchorY="top" color="#5b4f40">
          {"↑ avancer · ← → tourner · clic au sol : y aller\nTout droit : la rotonde, puis les salles."}
        </Text>
      </group>
      {/* the welcome desk, facing the door */}
      <group position={[E.desk.x, 0, E.desk.z]} rotation={[0, E.desk.ry, 0]}>
        <mesh material={stone} position={[0, 0.52, 0]} {...blocker}>
          <boxGeometry args={[E.desk.w, 1.04, 0.75]} />
        </mesh>
        <mesh material={trim} position={[0, 1.07, 0.02]}>
          <boxGeometry args={[E.desk.w + 0.12, 0.06, 0.86]} />
        </mesh>
        <Text font={FONTS.archives} fontSize={0.2} position={[0, 0.72, 0.38]} anchorX="center" anchorY="middle" color={ink}>
          Accueil
        </Text>
        <Text font={FONTS.mono} fontSize={0.06} letterSpacing={0.16} position={[0, 0.48, 0.38]} anchorX="center" anchorY="middle" color="#5b4f40">
          ENTRÉE LIBRE · PLAN DU MUSÉE
        </Text>
      </group>
      {/* the museum's map, on a stand */}
      <group position={[E.map.x, 0, E.map.z]} rotation={[0, E.map.ry, 0]}>
        {[-0.6, 0.6].map((x) => (
          <mesh key={x} material={trim} position={[x, 0.55, 0]}>
            <boxGeometry args={[0.05, 1.1, 0.05]} />
          </mesh>
        ))}
        <mesh material={trim} position={[0, 1.8, -0.02]}>
          <boxGeometry args={[1.5, 1.5, 0.04]} />
        </mesh>
        <mesh position={[0, 1.8, 0.002]}>
          <planeGeometry args={[1.4, 1.4]} />
          <meshStandardMaterial map={map} roughness={0.85} />
        </mesh>
      </group>
      <Suspense>
        {E.benches.map((b) => (
          <DecorModel key={b.x} url="/models/decor/painted_wooden_bench.glb" size={1.8} position={[b.x, 0, b.z]} rotation={b.ry} />
        ))}
        {E.plants.map((p) => (
          <DecorModel key={`${p.x},${p.z}`} url="/models/decor/potted_plant_04.glb" size={1.4} position={[p.x, 0, p.z]} />
        ))}
        {[-3.2, 3.2].map((x) => (
          <DecorModel key={x} url="/models/decor/modern_ceiling_lamp_01.glb" size={0.9} position={[x, E.hallH, 19]} hang />
        ))}
      </Suspense>
    </group>
  );
}

/** The rotunda's side of the vestibule: the doorway's name over it. */
function DoorSign() {
  return (
    <group position={[0, E.neckH + 0.75, ROTUNDA_R - 0.42]} rotation={[0, Math.PI, 0]}>
      <mesh position={[0, 0, -0.02]}>
        <planeGeometry args={[3.2, 0.9]} />
        <meshStandardMaterial color="#e7dfd0" roughness={0.7} />
      </mesh>
      <mesh position={[0, -0.4, -0.01]}>
        <planeGeometry args={[3.2, 0.05]} />
        <meshBasicMaterial color={ROTUNDA.trim.color} toneMapped={false} />
      </mesh>
      <Text font={FONTS.archives} fontSize={0.3} anchorX="center" anchorY="middle" color="#2a2016" letterSpacing={0.08}>
        ACCUEIL · SORTIE
      </Text>
    </group>
  );
}

export function Entrance({ plan, onFloor }: { plan: MuseumPlan; onFloor: FloorHandlers }) {
  const stone = useFinish(ROTUNDA.wall, { roughness: 0.75, flatRoughness: true });
  const trim = useTrim(ROTUNDA.trim);
  return (
    <group>
      <Ready critical>
        <Facade stone={stone} trim={trim} />
        <Portico stone={stone} trim={trim} />
        <Forecourt onFloor={onFloor} stone={stone} trim={trim} />
        <Hall plan={plan} onFloor={onFloor} stone={stone} trim={trim} />
      </Ready>
      <DoorSign />
    </group>
  );
}

export { NightSky };
