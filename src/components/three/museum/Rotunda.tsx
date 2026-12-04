// The rotunda, the museum's crossroads: a stone drum with five doorways (one per theme, its name
// on the lintel), a coffered dome open to the sky through an oculus, a polished marble floor whose
// coloured lines lead to each doorway, and the museum's bust on its plinth in the middle.
import { useEffect, useMemo } from "react";
import { Text } from "@react-three/drei";
import { GatedReflector } from "../../../three/GatedReflector";
import * as THREE from "three";
import { FONTS } from "../../../design/fonts";
import { ROTUNDA, THEMES } from "../../../design/themes";
import { getRoom } from "../../../lib/rooms";
import { DOME_RISE, DOOR_H, DOOR_W, ENTRANCE, OCULUS_R, PLINTH_R, ROTUNDA_H, ROTUNDA_R, wingAngle, type MuseumPlan } from "../../../three/museumPlan";
import { DecorModel } from "./Decor";
import { Ready } from "./Prepared";
import { blocker, useFinish, useFinishTextures, useTrim } from "./finishes";
import type { FloorHandlers } from "./Wing";

const R = ROTUNDA_R;
/** half the angle a doorway (with its jambs) cuts out of the drum */
const DOOR_HALF = Math.asin((DOOR_W / 2 + 0.3) / R);
/** a wing's angle as three.js cylinder theta (cylinders put theta at (sin θ, cos θ)) */
const theta = (a: number) => Math.PI - a;

/** A doorway through the drum: its angle, half the angle it cuts out (with its jambs), its height. */
interface Doorway {
  angle: number;
  half: number;
  h: number;
}

/** The wings' doorways and the entrance's (at 180°, narrower and lower), going round. */
function doorways(n: number): Doorway[] {
  const out: Doorway[] = Array.from({ length: n }, (_, i) => ({ angle: wingAngle(i), half: DOOR_HALF, h: DOOR_H }));
  out.push({ angle: Math.PI, half: Math.asin((ENTRANCE.neckHalf + 0.3) / R), h: ENTRANCE.neckH });
  return out.sort((a, b) => a.angle - b.angle);
}

/** An arc of the drum, its UVs in metres / tile like the rest of the museum. */
function arc(thetaStart: number, thetaLength: number, h: number, tile: number) {
  const g = new THREE.CylinderGeometry(R, R, h, Math.max(4, Math.ceil(thetaLength * 24)), 1, true, thetaStart, thetaLength);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * R * thetaLength) / tile, (uv.getY(i) * h) / tile);
  return g;
}

function cofferTexture(base: string) {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const ctx = c.getContext("2d");
  if (ctx) {
    ctx.fillStyle = base;
    ctx.fillRect(0, 0, 256, 256);
    // each coffer: three stepped recesses, darker as they go in, a rosette at the bottom
    const steps: [number, string][] = [
      [26, "rgba(70,55,35,0.16)"],
      [46, "rgba(70,55,35,0.22)"],
      [66, "rgba(70,55,35,0.12)"],
    ];
    for (const [inset, fill] of steps) {
      ctx.fillStyle = fill;
      ctx.fillRect(inset, inset, 256 - inset * 2, 256 - inset * 2);
    }
    ctx.strokeStyle = "rgba(255,250,240,0.55)";
    ctx.lineWidth = 3;
    ctx.strokeRect(26, 26, 204, 204);
    ctx.fillStyle = "#b8923f";
    ctx.beginPath();
    ctx.arc(128, 128, 14, 0, Math.PI * 2);
    ctx.fill();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(20, 5);
  t.anisotropy = 8;
  return t;
}

function Drum({ n }: { n: number }) {
  const wall = useFinish(ROTUNDA.wall, { side: THREE.BackSide, roughness: 0.75, flatRoughness: true });
  // the pilasters are solid boxes: seen from outside, not through their back faces
  const stone = useFinish(ROTUNDA.wall, { roughness: 0.75, flatRoughness: true });
  const trim = useTrim(ROTUNDA.trim);
  const tile = ROTUNDA.wall.tile;
  const doors = useMemo(() => doorways(n), [n]);
  // the drum's solid stretches between doorways, as cylinder theta (start, length)
  const skirting = useMemo(
    () =>
      doors.map((d, i) => {
        const next = doors[(i + 1) % doors.length] ?? d;
        const here = theta(d.angle);
        const there = theta(next.angle) + (i + 1 === doors.length ? -Math.PI * 2 : 0);
        // from the next doorway's edge up to this one's (theta decreases from one doorway to the next)
        return { start: there + next.half, length: here - d.half - (there + next.half) };
      }),
    [doors],
  );
  const geo = useMemo(
    () => ({
      gaps: skirting.map((p) => arc(p.start, p.length, ROTUNDA_H, tile)),
      lintels: doors.map((d) => ({ g: arc(theta(d.angle) - d.half, d.half * 2, ROTUNDA_H - d.h, tile), y: (ROTUNDA_H + d.h) / 2 })),
    }),
    [doors, skirting, tile],
  );
  useEffect(() => () => [...geo.gaps, ...geo.lintels.map((l) => l.g)].forEach((g) => g.dispose()), [geo]);
  const pilasters = useMemo(() => {
    const out: { x: number; z: number; ry: number }[] = [];
    for (const d of doors)
      for (const s of [-1, 1]) {
        const t = theta(d.angle) + s * (d.half + 0.07);
        out.push({ x: (R - 0.16) * Math.sin(t), z: (R - 0.16) * Math.cos(t), ry: t });
      }
    return out;
  }, [doors]);

  return (
    <group>
      {geo.gaps.map((g, i) => (
        <mesh key={`g${i}`} geometry={g} material={wall} position={[0, ROTUNDA_H / 2, 0]} {...blocker} />
      ))}
      {geo.lintels.map((l, i) => (
        <mesh key={`l${i}`} geometry={l.g} material={wall} position={[0, l.y, 0]} {...blocker} />
      ))}
      {pilasters.map((p, i) => (
        <group key={i} position={[p.x, 0, p.z]} rotation={[0, p.ry, 0]}>
          <mesh material={stone} position={[0, ROTUNDA_H / 2, 0]} {...blocker}>
            <boxGeometry args={[0.6, ROTUNDA_H - 0.2, 0.32]} />
          </mesh>
          <mesh material={trim} position={[0, ROTUNDA_H - 0.55, -0.02]}>
            <boxGeometry args={[0.76, 0.22, 0.4]} />
          </mesh>
          <mesh material={trim} position={[0, 0.12, -0.02]}>
            <boxGeometry args={[0.72, 0.24, 0.38]} />
          </mesh>
        </group>
      ))}
      {/* the skirting stops at every doorway (it used to run across the thresholds) */}
      {skirting.map((p, i) => (
        <group key={`s${i}`} position={[0, 0.1, 0]} rotation={[0, p.start + p.length - Math.PI / 2, 0]}>
          <mesh material={trim} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[R - 0.05, 0.1, 8, Math.ceil(p.length * 30), p.length]} />
          </mesh>
        </group>
      ))}
      {/* a string course above the doors, and the cornice under the dome */}
      {(
        [
          [DOOR_H + 0.62, 0.05],
          [ROTUNDA_H - 0.1, 0.2],
        ] as const
      ).map(([y, r]) => (
        <mesh key={y} material={trim} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[R - 0.05, r, 8, 160]} />
        </mesh>
      ))}
    </group>
  );
}

function Dome() {
  const s = (R * R + DOME_RISE * DOME_RISE) / (2 * DOME_RISE);
  const cy = ROTUNDA_H + DOME_RISE - s;
  const map = useMemo(() => cofferTexture(ROTUNDA.dome), []);
  useEffect(() => () => map.dispose(), [map]);
  const from = Math.asin(OCULUS_R / s);
  const to = Math.asin(R / s);
  return (
    <group>
      <mesh position={[0, cy, 0]} {...blocker}>
        <sphereGeometry args={[s, 160, 24, 0, Math.PI * 2, from, to - from]} />
        <meshStandardMaterial map={map} side={THREE.BackSide} roughness={0.9} envMapIntensity={0.3} />
      </mesh>
      {/* the sky through the oculus, and its shaft of light down to the floor */}
      <mesh position={[0, ROTUNDA_H + DOME_RISE + 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <circleGeometry args={[OCULUS_R + 0.05, 48]} />
        <meshBasicMaterial color="#fdf6e8" toneMapped={false} />
      </mesh>
      <mesh position={[0, (ROTUNDA_H + DOME_RISE) / 2, 0]}>
        <cylinderGeometry args={[OCULUS_R * 0.95, OCULUS_R * 1.35, ROTUNDA_H + DOME_RISE, 48, 1, true]} />
        <meshBasicMaterial color={ROTUNDA.light} transparent opacity={0.022} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
    </group>
  );
}

function Floor({ onFloor }: { onFloor: FloorHandlers }) {
  const t = useFinishTextures(ROTUNDA.floor);
  const inlay = useFinish(ROTUNDA.inlay, { roughness: 0.25 });
  const geo = useMemo(() => {
    const g = new THREE.CircleGeometry(R + 0.1, 96);
    const uv = g.attributes.uv as THREE.BufferAttribute;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * 2 * R) / ROTUNDA.floor.tile, (uv.getY(i) * 2 * R) / ROTUNDA.floor.tile);
    return g;
  }, []);
  const trim = useTrim(ROTUNDA.trim);
  return (
    <group>
      <mesh geometry={geo} rotation={[-Math.PI / 2, 0, 0]} {...onFloor}>
        <GatedReflector
          map={t.map}
          normalMap={t.normalMap}
          roughnessMap={t.roughnessMap}
          color={ROTUNDA.floor.color}
          mirror={0.35}
          blur={[300, 90]}
          resolution={512}
          mixBlur={1}
          mixStrength={1.1}
          depthScale={0.5}
          minDepthThreshold={0.6}
          maxDepthThreshold={1.3}
          roughness={0.55}
          metalness={0}
        />
      </mesh>
      {/* black marble rings with brass fillets */}
      {(
        [
          [2.9, 3.35],
          [7.5, 7.8],
        ] as const
      ).map(([a, b]) => (
        <group key={a}>
          <mesh material={inlay} position={[0, 0.004, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[a, b, 96]} />
          </mesh>
          <mesh material={trim} position={[0, 0.006, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[b, b + 0.04, 96]} />
          </mesh>
        </group>
      ))}
    </group>
  );
}

/** A coloured line from the centre to each doorway, with the theme's name and its key on the floor. */
function Wayfinding({ plan }: { plan: MuseumPlan }) {
  return (
    <>
      {/* the way back out: a brass line to the entrance's doorway */}
      <group rotation={[0, -Math.PI, 0]}>
        <mesh position={[0, 0.008, -(PLINTH_R + 0.4 + 7.4) / 2]} rotation={[-Math.PI / 2, 0, 0]}>
          <planeGeometry args={[0.06, 7.4 - PLINTH_R - 0.4]} />
          <meshBasicMaterial color={ROTUNDA.trim.color} toneMapped={false} transparent opacity={0.9} />
        </mesh>
        <Text font={FONTS.mono} fontSize={0.16} position={[0, 0.01, -5.4]} rotation={[-Math.PI / 2, 0, 0]} color="#5b4f40" anchorX="center" anchorY="middle" letterSpacing={0.12}>
          {"ACCUEIL · SORTIE"}
        </Text>
      </group>
      {plan.wings.map((w) => {
        const room = getRoom(w.room);
        const band = THEMES[w.room].band;
        return (
          <group key={w.room} rotation={[0, -w.angle, 0]}>
            <mesh position={[0, 0.008, -(PLINTH_R + 0.4 + 7.4) / 2]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.09, 7.4 - PLINTH_R - 0.4]} />
              <meshBasicMaterial color={band} toneMapped={false} transparent opacity={0.85} />
            </mesh>
            <group position={[0, 0.01, -5.4]} rotation={[-Math.PI / 2, 0, 0]}>
              <mesh>
                <circleGeometry args={[0.32, 40]} />
                <meshBasicMaterial color={band} toneMapped={false} />
              </mesh>
              <Text font={FONTS.mono} fontSize={0.34} position={[0, 0, 0.002]} color="#10131a" anchorX="center" anchorY="middle">
                {String(w.index + 1)}
              </Text>
              <Text font={FONTS.archives} fontSize={0.3} position={[0, 0.62, 0.002]} color="#2a2016" anchorX="center" anchorY="bottom" maxWidth={4} textAlign="center">
                {room?.name ?? ""}
              </Text>
            </group>
          </group>
        );
      })}
    </>
  );
}

function Plinth({ n }: { n: number }) {
  const stone = useFinish(ROTUNDA.wall);
  const trim = useTrim(ROTUNDA.trim);
  const apothem = 0.76 * Math.cos(Math.PI / 5);
  return (
    <group>
      <mesh material={stone} position={[0, 0.08, 0]} {...blocker}>
        <cylinderGeometry args={[PLINTH_R, PLINTH_R + 0.05, 0.16, 64]} />
      </mesh>
      {/* five faces, each turned towards a doorway */}
      <mesh material={stone} position={[0, 0.16 + 0.6, 0]} {...blocker}>
        <cylinderGeometry args={[0.76, 0.76, 1.2, n]} />
      </mesh>
      <mesh material={trim} position={[0, 1.4, 0]}>
        <cylinderGeometry args={[0.82, 0.82, 0.08, n]} />
      </mesh>
      {Array.from({ length: n }, (_, i) => (
        <group key={i} rotation={[0, theta(wingAngle(i)), 0]}>
          <Text font={FONTS.archives} fontSize={0.13} position={[0, 0.98, apothem + 0.012]} color="#3a2e1e" anchorX="center" anchorY="middle" maxWidth={0.86} textAlign="center" lineHeight={1.05}>
            {"Musée\ndu Futur"}
          </Text>
          <Text font={FONTS.mono} fontSize={0.055} position={[0, 0.66, apothem + 0.012]} color="#5b4f40" anchorX="center" anchorY="middle">
            2006 — 2046
          </Text>
        </group>
      ))}
      <Ready critical>
        <DecorModel url="/models/decor/marble_bust.glb" size={0.85} position={[0, 1.44, 0]} rotation={Math.PI} />
      </Ready>
    </group>
  );
}

export function Rotunda({ plan, onFloor }: { plan: MuseumPlan; onFloor: FloorHandlers }) {
  const n = plan.wings.length;
  const oculus = useMemo(() => {
    const l = new THREE.SpotLight(ROTUNDA.light, 90, 22, 0.42, 0.7, 1.2);
    l.position.set(0, ROTUNDA_H + DOME_RISE, 0);
    l.target.position.set(0, 0, 0);
    return l;
  }, []);
  useEffect(() => () => oculus.dispose(), [oculus]);
  return (
    <group>
      <Ready critical>
        <Floor onFloor={onFloor} />
        <Drum n={n} />
        <Plinth n={n} />
      </Ready>
      <Dome />
      <Wayfinding plan={plan} />
      <primitive object={oculus} />
      <primitive object={oculus.target} />
      {/* brass vases on low pedestals between the doorways */}
      <Ready critical>
        {Array.from({ length: n }, (_, i) => {
          const t = theta(wingAngle(i)) - Math.PI / n;
          const r = R - 0.75;
          const x = r * Math.sin(t);
          const z = r * Math.cos(t);
          // a station (MNÉMO's table) stands in this gap instead, or the entrance's doorway opens there
          if (plan.stations?.some((s) => Math.hypot(s.x - x, s.z - z) < 2) || (z > 0 && Math.abs(x) < 2)) return null;
          return (
            <group key={i} position={[x, 0, z]}>
              <mesh position={[0, 0.45, 0]} {...blocker}>
                <cylinderGeometry args={[0.34, 0.38, 0.9, 32]} />
                <meshStandardMaterial color="#e9e2d4" roughness={0.6} />
              </mesh>
              <DecorModel url="/models/decor/brass_vase_01.glb" size={0.7} position={[0, 0.9, 0]} />
            </group>
          );
        })}
      </Ready>
    </group>
  );
}
