// One exhibit, in its own recess: the picture on the wall under its own light, the object in a
// vitrine in front of it, and the wall label beside the picture. Everything is in the bay's frame
// (see museumPlan.ts), so a label can only ever sit next to its own exhibit.
// Archives: moulded metal frame on a cream mat, a picture light, a painted plinth.
// Prospective: frameless behind glass on a feature panel, a lit edge, a dark plinth.
import { Suspense, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { Billboard, Text, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { FONTS } from "../../../design/fonts";
import { THEMES, type EraTokens } from "../../../design/themes";
import { Prepared } from "./Prepared";
import { withoutTransmission } from "./quality";
import { useReducedMotion } from "../../../hooks/useReducedMotion";
import { getRoom } from "../../../lib/rooms";
import type { Exhibit } from "../../../lib/types";
import { getHaloTexture } from "../../../three/halo";
import { createMemoryMaterial, setMemoryMap, useImageTexture } from "../../../three/memoryMaterial";
import { ART_H, ART_W, ART_X, ART_Y, bayPoints, LABEL_X, LABEL_Y, VITRINE_Z, type BayPlan } from "../../../three/museumPlan";
import { tiledBox } from "../../../three/tiling";
import { useTrim, useWallFinish } from "./finishes";
import type { InspectMode } from "./nav";
import { glow, RAIL_Y } from "./glow";

function bevelledFrame(w: number, h: number, border: number, depth = 0.05) {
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
  return new THREE.ExtrudeGeometry(outer, { depth, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.03, bevelSegments: 3, curveSegments: 1 });
}

/* ------------------------------------------------------------------ label */

const eraName = (e: Exhibit) => (e.real ? "Archive authentique" : "Souvenir du futur");

/** The museum's wall label ("cartel"): big title, year, maker, era and room. */
export function WallLabel({ exhibit, t }: { exhibit: Exhibit; t: EraTokens }) {
  const room = getRoom(exhibit.room);
  const W = 1.1;
  const H = 0.86;
  return (
    <group>
      <mesh position={[0, 0, -0.012]}>
        <boxGeometry args={[W, H, 0.024]} />
        <meshStandardMaterial color={t.label.card} emissive={t.label.card} emissiveIntensity={0.45} roughness={0.85} />
      </mesh>
      <mesh position={[0, H / 2 - 0.07, 0.002]}>
        <planeGeometry args={[W - 0.12, 0.008]} />
        <meshBasicMaterial color={t.label.rule} toneMapped={false} />
      </mesh>
      <Text font={FONTS.mono} fontSize={0.06} position={[-W / 2 + 0.06, H / 2 - 0.13, 0.003]} anchorX="left" anchorY="middle" color={t.label.ink}>
        {String(exhibit.year)}
      </Text>
      <Text
        font={t.font}
        fontSize={0.098}
        maxWidth={W - 0.12}
        lineHeight={1.05}
        position={[-W / 2 + 0.06, H / 2 - 0.2, 0.003]}
        anchorX="left"
        anchorY="top"
        color={t.label.ink}
      >
        {exhibit.title}
      </Text>
      <Text font={t.font} fontSize={0.048} maxWidth={W - 0.12} position={[-W / 2 + 0.06, -H / 2 + 0.14, 0.003]} anchorX="left" anchorY="bottom" color={t.label.muted}>
        {exhibit.inventor}
      </Text>
      <Text font={FONTS.mono} fontSize={0.034} maxWidth={W - 0.12} position={[-W / 2 + 0.06, -H / 2 + 0.06, 0.003]} anchorX="left" anchorY="bottom" color={t.label.muted}>
        {`${eraName(exhibit).toUpperCase()} · ${(room?.name ?? "").toUpperCase()}`}
      </Text>
    </group>
  );
}

/* ------------------------------------------------------------------ object */

interface ModelProps {
  url: string;
  exhibit: Exhibit;
  inspecting: boolean;
  accent: string;
  events: Record<string, unknown>;
}

/** The exhibit's object, normalised to fit its vitrine, turning slowly; numbered hotspots when inspected. */
export function HeroModel({ url, exhibit, inspecting, accent, events }: ModelProps) {
  const { scene } = useGLTF(url);
  const spin = useRef<THREE.Group>(null);
  const reduced = useReducedMotion();
  const { object, scale, offset, size } = useMemo(() => {
    const object = scene.clone(true);
    withoutTransmission(object);
    const box = new THREE.Box3().setFromObject(object);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const scale = 0.62 / Math.max(size.x, size.y, size.z, 1e-6);
    return { object, scale, offset: center.multiplyScalar(-scale), size: size.multiplyScalar(scale) };
  }, [scene]);

  useFrame((_, dt) => {
    if (spin.current && !reduced && !inspecting) spin.current.rotation.y += dt * 0.35;
  });

  return (
    <group ref={spin} {...events}>
      <group position={offset} scale={scale}>
        <Prepared>
          <primitive object={object} />
        </Prepared>
      </group>
      {inspecting &&
        (exhibit.hotspots ?? []).map((h, i) => (
          <Billboard key={i} position={[h.x * size.x, h.y * size.y, h.z * size.z]}>
            <mesh renderOrder={3}>
              <circleGeometry args={[0.03, 24]} />
              <meshBasicMaterial color={accent} depthTest={false} transparent toneMapped={false} />
            </mesh>
            <Text font={FONTS.mono} fontSize={0.034} position={[0, 0, 0.001]} color="#04060c" anchorX="center" anchorY="middle" renderOrder={4} material-depthTest={false}>
              {String(i + 1)}
            </Text>
          </Billboard>
        ))}
    </group>
  );
}

/* ------------------------------------------------------------------ bay */

export interface BayProps {
  bay: BayPlan;
  faded: boolean;
  /** hovered, or the one the visitor walked up to */
  active: boolean;
  inspecting: InspectMode | null;
  onHover: (id: string | null) => void;
  onSelect: (id: string, mode: InspectMode) => void;
}

function useEvents(id: string, mode: InspectMode, onHover: BayProps["onHover"], onSelect: BayProps["onSelect"]) {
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
        if (e.delta > 6) return; // the end of a drag, not a click
        onSelect(id, mode);
      },
    }),
    [id, mode, onHover, onSelect],
  );
}

function Picture({ bay, faded, active, t, events }: { bay: BayPlan; faded: boolean; active: boolean; t: EraTokens; events: ReturnType<typeof useEvents> }) {
  const { exhibit } = bay;
  const texture = useImageTexture(exhibit.image);
  const { material, uniforms } = useMemo(() => createMemoryMaterial({ tint: t.accent }), [t.accent]);
  const reduced = useReducedMotion();
  const archives = bay.era === "archives";
  const trim = useTrim(t.trim);
  const frame = useMemo(() => bevelledFrame(ART_W + 0.3, ART_H + 0.3, 0.13), []);
  const edge = useRef<THREE.MeshBasicMaterial>(null);

  useEffect(() => setMemoryMap(uniforms, texture), [texture, uniforms]);
  useEffect(() => () => material.dispose(), [material]);
  useEffect(() => () => frame.dispose(), [frame]);

  useFrame((state, dt) => {
    uniforms.uFaded.value += ((faded ? 1 : 0) - uniforms.uFaded.value) * (reduced ? 1 : 1 - Math.exp(-dt * 2));
    if (!reduced) uniforms.uTime.value = state.clock.elapsedTime;
    if (edge.current) edge.current.opacity += ((active ? 1 : archives ? 0 : 0.45) - edge.current.opacity) * (1 - Math.exp(-dt * 8));
  });

  return archives ? (
    <group>
      <mesh position={[0, 0, 0.012]}>
        <planeGeometry args={[ART_W + 0.3, ART_H + 0.3]} />
        <meshStandardMaterial color="#efe7d6" roughness={0.9} />
      </mesh>
      <mesh material={material} position={[0, 0, 0.03]} {...events}>
        <planeGeometry args={[ART_W, ART_H]} />
      </mesh>
      <mesh geometry={frame} material={trim} position={[0, 0, -0.01]} />
      {/* picture light: a brass bar lighting the canvas from above */}
      <group position={[0, ART_H / 2 + 0.36, 0.22]}>
        <mesh material={trim} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.035, 0.035, 1.3, 16]} />
        </mesh>
        <mesh position={[0, -0.036, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <planeGeometry args={[1.22, 0.03]} />
          <meshBasicMaterial color={t.light} toneMapped={false} side={THREE.DoubleSide} />
        </mesh>
        <mesh material={trim} position={[0, 0.06, -0.12]} rotation={[0.9, 0, 0]}>
          <boxGeometry args={[0.03, 0.03, 0.3]} />
        </mesh>
      </group>
      {/* focus ring, in the room's colour */}
      <mesh position={[0, 0, -0.03]}>
        <planeGeometry args={[ART_W + 0.62, ART_H + 0.62]} />
        <meshBasicMaterial ref={edge} color={t.accent} transparent opacity={0} toneMapped={false} />
      </mesh>
    </group>
  ) : (
    <group position={[0, 0, 0.1]}>
      <mesh material={material} {...events}>
        <planeGeometry args={[ART_W, ART_H]} />
      </mesh>
      <mesh position={[0, 0, 0.04]}>
        <boxGeometry args={[ART_W + 0.1, ART_H + 0.1, 0.025]} />
        <meshPhysicalMaterial color="#ffffff" transparent opacity={0.12} roughness={0.04} clearcoat={1} envMapIntensity={1.4} depthWrite={false} />
      </mesh>
      <mesh position={[0, 0, -0.02]}>
        <planeGeometry args={[ART_W + 0.14, ART_H + 0.14]} />
        <meshBasicMaterial ref={edge} color={t.accent} transparent opacity={0.45} toneMapped={false} />
      </mesh>
      {[-1, 1].flatMap((sx) =>
        [-1, 1].map((sy) => (
          <mesh key={`${sx}${sy}`} material={trim} position={[sx * (ART_W / 2 - 0.12), sy * (ART_H / 2 - 0.12), -0.06]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.025, 0.025, 0.1, 12]} />
          </mesh>
        )),
      )}
    </group>
  );
}

function Vitrine({ bay, t, active, inspecting, events }: { bay: BayPlan; t: EraTokens; active: boolean; inspecting: boolean; events: ReturnType<typeof useEvents> }) {
  const archives = bay.era === "archives";
  const trim = useTrim(t.trim);
  const lid = useRef<THREE.Group>(null);
  const ring = useRef<THREE.MeshBasicMaterial>(null);
  const reduced = useReducedMotion();
  useFrame((_, dt) => {
    // the glass lifts away while the object is inspected
    if (lid.current) {
      const goal = inspecting ? 1.6 : 0;
      lid.current.position.y += (goal - lid.current.position.y) * (reduced ? 1 : 1 - Math.exp(-dt * 5));
    }
    if (ring.current) ring.current.opacity += ((inspecting ? 0 : active ? 1 : archives ? 0 : 0.6) - ring.current.opacity) * (1 - Math.exp(-dt * 8));
  });
  const url = bay.exhibit.model3d;
  return (
    <group>
      <mesh position={[0, 0.425, 0]} {...events}>
        <boxGeometry args={[0.95, 0.85, 0.95]} />
        <meshStandardMaterial color={archives ? "#ebe5d8" : "#141a25"} roughness={archives ? 0.85 : 0.35} metalness={archives ? 0 : 0.3} />
      </mesh>
      <mesh material={trim} position={[0, 0.865, 0]}>
        <boxGeometry args={[1.0, 0.03, 1.0]} />
      </mesh>
      <mesh material={trim} position={[0, 0.03, 0]}>
        <boxGeometry args={[1.0, 0.06, 1.0]} />
      </mesh>
      <mesh position={[0, 0.885, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.38, 0.43, 48]} />
        <meshBasicMaterial ref={ring} color={t.accent} transparent opacity={0} toneMapped={false} />
      </mesh>
      <group ref={lid}>
        <mesh position={[0, 1.255, 0]}>
          <boxGeometry args={[0.9, 0.75, 0.9]} />
          <meshPhysicalMaterial color="#ffffff" transparent opacity={archives ? 0.1 : 0.14} roughness={0.04} clearcoat={1} envMapIntensity={1.5} depthWrite={false} />
        </mesh>
        {archives &&
          [-1, 1].flatMap((sx) =>
            [-1, 1].map((sz) => (
              <mesh key={`${sx}${sz}`} material={trim} position={[sx * 0.45, 1.255, sz * 0.45]}>
                <boxGeometry args={[0.022, 0.75, 0.022]} />
              </mesh>
            )),
          )}
        <mesh material={trim} position={[0, 1.64, 0]}>
          <boxGeometry args={[0.93, 0.025, 0.93]} />
        </mesh>
      </group>
      {url && (
        <Suspense fallback={null}>
          <group position={[0, 1.24, 0]}>
            <HeroModel url={url} exhibit={bay.exhibit} inspecting={inspecting} accent={t.accent} events={events} />
          </group>
        </Suspense>
      )}
    </group>
  );
}

/** Light that belongs to the bay even where no real spotlight reaches: a wash on the wall, a pool on the floor, the fixture. */
function BayLight({ bay, t, active }: { bay: BayPlan; t: EraTokens; active: boolean }) {
  const halo = useMemo(() => getHaloTexture(), []);
  const wash = useRef<THREE.MeshBasicMaterial>(null);
  const fixture = useRef<THREE.Group>(null);
  const p = useMemo(() => bayPoints(bay), [bay]);
  useLayoutEffect(() => {
    const f = fixture.current;
    if (!f) return;
    f.parent?.updateWorldMatrix(true, false);
    f.lookAt(p.target);
  }, [p]);
  useFrame((_, dt) => {
    if (wash.current) wash.current.opacity += ((active ? 0.34 : 0.2) - wash.current.opacity) * (1 - Math.exp(-dt * 6));
  });
  return (
    <>
      <mesh position={[ART_X, ART_Y - 0.15, 0.008]}>
        <planeGeometry args={[4.4, 3.8]} />
        <meshBasicMaterial ref={wash} map={halo} color={t.light} transparent opacity={0.2} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh position={[ART_X, 0.014, VITRINE_Z + 0.2]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[1.7, 48]} />
        <meshBasicMaterial map={halo} color={t.light} transparent opacity={0.16} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
      </mesh>
      <group ref={fixture} position={[ART_X + 0.2, 7.05, 1.8]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.09, 0.12, 0.32, 20]} />
          <meshStandardMaterial color="#1b1d22" metalness={0.6} roughness={0.4} />
        </mesh>
        <mesh position={[0, 0, 0.165]}>
          <circleGeometry args={[0.1, 20]} />
          <meshBasicMaterial color={t.light} toneMapped={false} />
        </mesh>
      </group>
    </>
  );
}

/** The exhibit's year, large on the wall above it, hanging from the timeline rail. */
function WallYear({ year, t, archives }: { year: number; t: EraTokens; archives: boolean }) {
  const trim = useTrim(t.trim);
  const light = useMemo(() => new THREE.MeshBasicMaterial({ color: glow(t.accent, 1.4), toneMapped: false }), [t.accent]);
  // on a plaque in the label's colours: readable on every wall, plaster, felt, moss or metal
  const ink = archives ? t.label.ink : t.accent;
  const base = ART_Y + ART_H / 2 + (t.feature ? 0.72 : 0.5);
  return (
    <group position={[ART_X, 0, 0.03]}>
      <mesh position={[0, base + 0.2, -0.008]}>
        <boxGeometry args={[1.45, 0.62, 0.016]} />
        <meshStandardMaterial color={t.label.card} emissive={t.label.card} emissiveIntensity={0.3} roughness={0.85} />
      </mesh>
      <Text font={t.font} fontSize={0.5} position={[0, base + 0.02, 0.002]} anchorX="center" anchorY="bottom" color={ink} letterSpacing={0.02}>
        {String(year)}
      </Text>
      <mesh material={archives ? trim : light} position={[0, (base + 0.48 + RAIL_Y) / 2, -0.01]}>
        <boxGeometry args={[0.025, RAIL_Y - base - 0.48, 0.02]} />
      </mesh>
      <mesh material={archives ? trim : light} position={[0, RAIL_Y, 0]}>
        <sphereGeometry args={[0.06, 16, 12]} />
      </mesh>
    </group>
  );
}

function FeaturePanel({ finish }: { finish: NonNullable<EraTokens["feature"]> }) {
  const material = useWallFinish(finish);
  const geo = useMemo(() => tiledBox(ART_W + 0.7, ART_H + 1.5, 0.06, finish.tile), [finish.tile]);
  return <mesh geometry={geo} material={material} position={[ART_X, ART_Y - 0.1, 0.03]} />;
}

export function Bay({ bay, faded, active, inspecting, onHover, onSelect }: BayProps) {
  const t = THEMES[bay.room][bay.era];
  const id = bay.exhibit.id;
  const imageEvents = useEvents(id, "image", onHover, onSelect);
  const modelEvents = useEvents(id, "model", onHover, onSelect);
  return (
    <group matrixAutoUpdate={false} matrix={bay.matrix}>
      <Prepared>
        {t.feature && (
          <Suspense fallback={null}>
            <FeaturePanel finish={t.feature} />
          </Suspense>
        )}
        <group position={[ART_X, ART_Y, t.feature ? 0.07 : 0.02]}>
          <Picture bay={bay} faded={faded} active={active} t={t} events={imageEvents} />
        </group>
        <WallYear year={bay.exhibit.year} t={t} archives={bay.era === "archives"} />
        <group position={[LABEL_X, LABEL_Y, 0.09]}>
          <WallLabel exhibit={bay.exhibit} t={t} />
        </group>
        <group position={[ART_X, 0, VITRINE_Z]} userData={{ casts: true }}>
          <Vitrine bay={bay} t={t} active={active} inspecting={inspecting === "model"} events={modelEvents} />
        </group>
        <BayLight bay={bay} t={t} active={active} />
      </Prepared>
    </group>
  );
}
