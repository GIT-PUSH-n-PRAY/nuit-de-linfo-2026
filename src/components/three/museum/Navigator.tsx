// The visitor's body and eyes. First person: the camera stands at eye height and turns (yaw)
// and tilts (pitch); held keys walk and turn, a click on the floor walks there along the
// museum's routes (through doorways, never through walls), a click on an exhibit walks up to it.
// While an exhibit is inspected, the InspectRig flies the camera to it and hands over to orbit
// controls: drag to turn around the object, wheel to zoom, arrows too.
import { useEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { THEMES, ROTUNDA } from "../../../design/themes";
import { useReducedMotion } from "../../../hooks/useReducedMotion";
import { bayPoints, EYE, walkTowards, yawTowards, zoneAt, type Zone } from "../../../three/museumPlan";
import { angleDelta, forward, useNavSelect, type Nav } from "./nav";

const WALK = 2.6; // m/s
const ROUTE = 4.2; // m/s when walking to a clicked point
const TURN = 1.9; // rad/s

/** scratch colour for the fog goal, reused every frame (no allocation in the frame loop) */
const GOAL_FOG = new THREE.Color();

const zoneKey = (z: Zone) => (z.kind === "rotunda" ? "rotunda" : z.kind === "entrance" ? `entrance-${z.part}` : `${z.wing}-${z.era}`);

/** the night's blue haze on the forecourt (the rotunda's own is a warm dark, wrong out of doors) */
const NIGHT_FOG = "#141c2c";

export function Navigator({ nav, debug }: { nav: Nav; debug?: React.RefObject<HTMLElement | null> }) {
  const { camera, scene } = useThree();
  const reduced = useReducedMotion();
  const fog = useMemo(() => new THREE.Color(ROTUNDA.fog), []);
  const frame = useRef(0);

  useEffect(() => {
    camera.rotation.order = "YXZ";
  }, [camera]);

  useFrame((_, raw) => {
    const dt = Math.min(raw, 0.05);
    // read here, not subscribed: the Navigator never re-renders while the visitor walks
    const snap = nav.get();
    if (snap.inspect) return; // the InspectRig has the camera
    const t = nav.target;
    const p = nav.pose;
    const k = nav.keys;

    // held keys
    const fast = k.has("fast") ? 1.8 : 1;
    const mv = (k.has("forward") ? 1 : 0) - (k.has("back") ? 1 : 0);
    const sd = (k.has("strafeR") ? 1 : 0) - (k.has("strafeL") ? 1 : 0);
    const tr = (k.has("left") ? 1 : 0) - (k.has("right") ? 1 : 0);
    if (mv || sd || tr) {
      nav.path = [];
      nav.arrival = null;
    }
    if (tr) t.yaw += tr * TURN * dt;
    if (mv || sd) {
      if (snap.focus) nav.set({ focus: null });
      const f = forward(t.yaw);
      const dx = (f.x * mv - f.z * sd) * WALK * fast * dt;
      const dz = (f.z * mv + f.x * sd) * WALK * fast * dt;
      // slide along walls instead of stopping dead
      let to = walkTowards(nav.plan, t, { x: t.x + dx, z: t.z + dz });
      if (to === t || (to.x === t.x && to.z === t.z)) {
        const a = walkTowards(nav.plan, t, { x: t.x + dx, z: t.z });
        to = a.x !== t.x ? a : walkTowards(nav.plan, t, { x: t.x, z: t.z + dz });
      }
      t.x = to.x;
      t.z = to.z;
    }

    // walking a route
    const next = nav.path[0];
    if (next) {
      if (reduced) {
        const last = nav.path[nav.path.length - 1] ?? next;
        t.x = last.x;
        t.z = last.z;
        nav.path = [];
      } else {
        const d = Math.hypot(next.x - t.x, next.z - t.z);
        const s = ROUTE * dt * Math.min(1, 0.35 + d / 2);
        // on a long route, face where you walk; on the last leg, turn towards what you came to see
        if (nav.path.length > 1 && d > 0.5) t.yaw = t.yaw + angleDelta(t.yaw, yawTowards(t.x, t.z, next.x, next.z)) * Math.min(1, dt * 4);
        if (d <= s) {
          t.x = next.x;
          t.z = next.z;
          nav.path.shift();
        } else {
          t.x += ((next.x - t.x) / d) * s;
          t.z += ((next.z - t.z) / d) * s;
        }
      }
    }
    if (nav.arrival && nav.path.length <= 1) {
      t.yaw = t.yaw + angleDelta(t.yaw, nav.arrival.yaw);
      t.pitch = nav.arrival.pitch;
      nav.arrival = null;
    }

    // the eyes follow the body smoothly
    const kp = reduced ? 1 : 1 - Math.exp(-dt * 7);
    const ky = reduced ? 1 : 1 - Math.exp(-dt * 9);
    p.x += (t.x - p.x) * kp;
    p.z += (t.z - p.z) * kp;
    p.yaw += angleDelta(p.yaw, t.yaw) * ky;
    p.pitch += (t.pitch - p.pitch) * ky;
    camera.position.set(p.x, EYE, p.z);
    camera.rotation.set(p.pitch, p.yaw, 0, "YXZ");

    // the air of the room you are in
    const zone = zoneAt(nav.plan, p.x, p.z);
    if (zoneKey(zone) !== zoneKey(snap.zone)) nav.set({ zone });
    const room = zone.kind === "wing" ? nav.plan.wings[zone.wing]?.room : undefined;
    const goal = room && zone.kind === "wing" ? THEMES[room][zone.era].fog : zone.kind === "entrance" && zone.part === "outside" ? NIGHT_FOG : ROTUNDA.fog;
    fog.lerp(GOAL_FOG.set(goal), reduced ? 1 : 1 - Math.exp(-dt * 2));
    if (scene.fog) (scene.fog as THREE.FogExp2).color.copy(fog);
    if (scene.background instanceof THREE.Color) scene.background.copy(fog);

    if (debug?.current && frame.current++ % 6 === 0) {
      const el = debug.current;
      el.dataset.x = p.x.toFixed(2);
      el.dataset.z = p.z.toFixed(2);
      el.dataset.yaw = p.yaw.toFixed(3);
      el.dataset.pitch = p.pitch.toFixed(3);
    }
  });
  return null;
}

/** Flies to the inspected exhibit, then orbit (object) or pan-and-zoom (picture) controls take over. */
export function InspectRig({ nav }: { nav: Nav }) {
  const inspect = useNavSelect(nav, (s) => s.inspect);
  const { camera } = useThree();
  const reduced = useReducedMotion();
  const controls = useThree((s) => s.controls) as OrbitControlsImpl | null;
  const portrait = useThree((s) => s.size.height > s.size.width);
  const [orbiting, setOrbiting] = useState<string | null>(null);
  const key = inspect ? `${inspect.id}:${inspect.mode}` : null;
  // a new inspection (or none) always starts with the flight, not with the controls
  const [lastKey, setLastKey] = useState(key);
  if (key !== lastKey) {
    setLastKey(key);
    setOrbiting(null);
  }

  const goal = useMemo(() => {
    if (!inspect) return null;
    const b = nav.plan.bays.find((x) => x.exhibit.id === inspect.id);
    const st = b ? undefined : (nav.plan.stations ?? []).find((x) => x.id === inspect.id);
    // a station (MNÉMO's table): fly to it and stay, its own panel is the interface
    if (st) return { eye: new THREE.Vector3(...st.eye), center: new THREE.Vector3(...(portrait && st.sheetCenter ? st.sheetCenter : st.center)), station: true };
    if (!b) return null;
    const p = bayPoints(b);
    return inspect.mode === "model" ? { eye: p.modelEye, center: p.model, station: false } : { eye: p.artEye, center: p.art, station: false };
  }, [inspect, nav.plan, portrait]);

  // leaving: give the camera back to the walk, from exactly where it is
  const was = useRef<string | null>(null);
  useEffect(() => {
    if (was.current && !key) {
      const dir = camera.getWorldDirection(new THREE.Vector3());
      const yaw = Math.atan2(-dir.x, -dir.z);
      const pitch = Math.asin(THREE.MathUtils.clamp(dir.y, -1, 1));
      Object.assign(nav.pose, { x: camera.position.x, z: camera.position.z, yaw, pitch });
      camera.position.y = EYE;
      camera.rotation.set(pitch, yaw, 0, "YXZ");
    }
    was.current = key;
  }, [key, camera, nav]);

  const look = useMemo(() => new THREE.Matrix4(), []);
  const q = useMemo(() => new THREE.Quaternion(), []);
  useFrame((_, raw) => {
    if (!goal || orbiting === key) return;
    const dt = Math.min(raw, 0.05);
    const k = reduced ? 1 : 1 - Math.exp(-dt * 4);
    camera.position.lerp(goal.eye, k);
    look.lookAt(camera.position, goal.center, camera.up);
    q.setFromRotationMatrix(look);
    camera.quaternion.slerp(q, reduced ? 1 : Math.min(1, k * 1.4));
    if (camera.position.distanceTo(goal.eye) < 0.03) setOrbiting(key);
  });

  // A picture is left with the mouse alone, as the visitor would look away from it: dragging (mouse
  // or finger) or turning the wheel backwards while the picture is not zoomed in hands the view back
  // to the walk, and the same drag goes on turning it (MuseumExperience). Zoomed in, a drag still
  // moves the picture; zoomed back out, the next one leaves. Objects keep drag-to-turn; Échap works too.
  const gl = useThree((s) => s.gl);
  const ready = !!inspect && inspect.mode !== "model" && !!controls && orbiting === key && !goal?.station;
  useEffect(() => {
    if (!ready || !controls) return;
    const el = gl.domElement;
    const rest = camera.position.distanceTo(controls.target); // as it arrived: not zoomed in
    const zoomed = () => camera.position.distanceTo(controls.target) < rest - 0.05;
    let down: { x: number; y: number } | null = null;
    const onDown = (e: PointerEvent) => {
      down = e.isPrimary ? { x: e.clientX, y: e.clientY } : null; // a second finger pinches
    };
    const onMove = (e: PointerEvent) => {
      if (!down || !e.isPrimary || zoomed()) return;
      if (Math.hypot(e.clientX - down.x, e.clientY - down.y) < 12) return;
      down = null;
      nav.back();
    };
    const onUp = () => {
      down = null;
    };
    const onWheel = (e: WheelEvent) => {
      if (e.deltaY > 0 && !zoomed()) nav.back();
    };
    el.addEventListener("pointerdown", onDown);
    el.addEventListener("pointermove", onMove);
    el.addEventListener("pointerup", onUp);
    el.addEventListener("pointercancel", onUp);
    el.addEventListener("wheel", onWheel, { passive: true });
    return () => {
      el.removeEventListener("pointerdown", onDown);
      el.removeEventListener("pointermove", onMove);
      el.removeEventListener("pointerup", onUp);
      el.removeEventListener("pointercancel", onUp);
      el.removeEventListener("wheel", onWheel);
    };
  }, [ready, controls, gl, camera, nav]);

  // arrows and +/- also turn and zoom, for keyboard visitors
  useEffect(() => {
    if (!inspect || !controls) return;
    const onKey = (e: KeyboardEvent) => {
      const t = e.target;
      if (t instanceof Element && t.closest("input, textarea, select, dialog")) return;
      const c = controls;
      const model = inspect.mode === "model";
      let handled = true;
      if (e.key === "+" || e.key === "=") c.dollyIn?.(1.15);
      else if (e.key === "-" || e.key === "_") c.dollyOut?.(1.15);
      else if (model && e.key === "ArrowLeft") c.setAzimuthalAngle(c.getAzimuthalAngle() - 0.3);
      else if (model && e.key === "ArrowRight") c.setAzimuthalAngle(c.getAzimuthalAngle() + 0.3);
      else if (model && e.key === "ArrowUp") c.setPolarAngle(Math.max(0.2, c.getPolarAngle() - 0.2));
      else if (model && e.key === "ArrowDown") c.setPolarAngle(Math.min(Math.PI - 0.2, c.getPolarAngle() + 0.2));
      else if (!model && e.key.startsWith("Arrow")) {
        const right = new THREE.Vector3().setFromMatrixColumn(camera.matrix, 0).multiplyScalar(0.15);
        const up = new THREE.Vector3().setFromMatrixColumn(camera.matrix, 1).multiplyScalar(0.15);
        const d = e.key === "ArrowLeft" ? right.negate() : e.key === "ArrowRight" ? right : e.key === "ArrowUp" ? up : up.negate();
        camera.position.add(d);
        c.target.add(d);
      } else handled = false;
      if (handled) {
        e.preventDefault();
        c.update();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [inspect, controls, camera]);

  if (!goal || !inspect || orbiting !== key || goal.station) return null;
  const model = inspect.mode === "model";
  return (
    <OrbitControls
      makeDefault
      target={goal.center}
      enableDamping={!reduced}
      enableRotate={model}
      enablePan={!model}
      screenSpacePanning
      minDistance={model ? 0.4 : 0.45}
      maxDistance={model ? 2.8 : 3.4}
      minPolarAngle={model ? 0.15 : Math.PI / 2 - 0.5}
      maxPolarAngle={model ? Math.PI - 0.15 : Math.PI / 2 + 0.5}
      mouseButtons={model ? { LEFT: THREE.MOUSE.ROTATE, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN } : { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.PAN }}
      touches={model ? { ONE: THREE.TOUCH.ROTATE, TWO: THREE.TOUCH.DOLLY_PAN } : { ONE: THREE.TOUCH.PAN, TWO: THREE.TOUCH.DOLLY_PAN }}
    />
  );
}

/** The ring on the floor where a click would take you. */
export function Reticle({ nav }: { nav: Nav }) {
  const ring = useRef<THREE.Group>(null);
  useFrame((state) => {
    const m = ring.current;
    if (!m) return;
    const show = nav.reticle.visible && !nav.get().inspect;
    m.visible = show;
    if (!show) return;
    m.position.set(nav.reticle.point.x, 0.02, nav.reticle.point.z);
    const s = 1 + Math.sin(state.clock.elapsedTime * 4) * 0.06;
    m.scale.setScalar(s);
  });
  return (
    <group ref={ring} visible={false}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} renderOrder={5}>
        <ringGeometry args={[0.24, 0.31, 48]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.9} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} renderOrder={5}>
        <circleGeometry args={[0.07, 24]} />
        <meshBasicMaterial color="#ffffff" transparent opacity={0.6} depthWrite={false} toneMapped={false} />
      </mesh>
    </group>
  );
}
