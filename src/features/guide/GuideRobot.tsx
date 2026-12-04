// Nova, the guide robot, and the tour's director. Mounted (and downloaded) only when a visitor
// starts the guided tour; compiled and uploaded before it appears, while the HUD says
// "Le guide arrive…". Every frame it reads the guide's state (no re-render) and:
//   walk  Nova walks to the next stop along the museum's routes; the visitor's camera follows
//         the path Nova walked, a couple of metres behind, looking at it
//   frame Nova turns to the visitor, the camera settles where it sees Nova and the exhibit
//   talk  the HUD plays the commentary; Nova gestures, then idles
// Leaving (Échap, Quitter, or the end), Nova waves and walks back to the kiosk, then unmounts.
import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import { texturesOf, upload } from "../../components/three/museum/gpu";
import { flagShadows, markCompiled } from "../../components/three/museum/quality";
import { angleDelta, type Nav } from "../../components/three/museum/nav";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { route, yawTowards } from "../../three/museumPlan";
import { prepareRobot, ROBOT_URL } from "./robotModel";
import type { Guide } from "./store";
import { aroundPlinth, faceTowards, homeOf, type Stop } from "./tour";

/** Nova's walking speed (m/s), faster on a long way (out of a wing, across the rotunda) */
const WALK = 1.5;
const STRIDE = 2.3;
/** how far behind Nova the visitor walks, along Nova's own path */
const FOLLOW = 3;
/** the camera looks down at Nova while walking: Nova walks in the middle of the screen */
const FOLLOW_PITCH = -0.2;
/** trail samples: one every TRAIL_STEP metres, enough for FOLLOW and more */
const TRAIL = 128;
const TRAIL_STEP = 0.12;

type Mode = "idle" | "rejoin" | "walk" | "frame" | "talk" | "home" | "wave";
type Clip = "Idle" | "Walking" | "Wave" | "Yes";

interface Director {
  x: number;
  z: number;
  ry: number;
  mode: Mode;
  stop: number;
  resumed: number;
  status: string;
  path: { x: number; z: number }[];
  /** length of the way still to walk (the speed depends on it) */
  left: number;
  speed: number;
  /** trail: x, z, distance walked, for TRAIL samples (a ring) */
  trail: Float32Array;
  head: number;
  size: number;
  walked: number;
  sampledAt: number;
  clip: Clip | null;
  gestureUntil: number;
  waveUntil: number;
  t: number;
}

export interface GuideRobotProps {
  nav: Nav;
  guide: Guide;
  stops: Stop[];
}

export default function GuideRobot({ nav, guide, stops }: GuideRobotProps) {
  const { scene: source, animations } = useGLTF(ROBOT_URL);
  const { gl, camera, scene } = useThree();
  const reduced = useReducedMotion();
  const model = useMemo(() => prepareRobot(cloneSkinned(source)), [source]);
  useEffect(() => () => model.dispose(), [model]);

  const mixer = useMemo(() => new THREE.AnimationMixer(model.root), [model]);
  const actions = useMemo(() => {
    const map = new Map<Clip, THREE.AnimationAction>();
    for (const c of animations) map.set(c.name as Clip, mixer.clipAction(c));
    for (const name of ["Wave", "Yes"] as const) {
      const a = map.get(name);
      if (a) {
        a.setLoop(THREE.LoopOnce, 1);
        a.clampWhenFinished = true;
      }
    }
    return map;
  }, [animations, mixer]);
  useEffect(
    () => () => {
      mixer.stopAllAction();
      mixer.uncacheRoot(model.root);
    },
    [mixer, model],
  );

  const home = useMemo(() => homeOf(), []);
  const d = useRef<Director>({
    x: home.x,
    z: home.z,
    ry: home.ry,
    mode: "idle",
    stop: -1,
    resumed: 0,
    status: "loading",
    path: [],
    left: 0,
    speed: WALK,
    trail: new Float32Array(TRAIL * 3),
    head: 0,
    size: 0,
    walked: 0,
    sampledAt: 0,
    clip: null,
    gestureUntil: 0,
    waveUntil: 0,
    t: 0,
  });

  // appears once compiled and uploaded (no shader compile in front of the visitor), then the tour starts
  const group = useRef<THREE.Group>(null);
  useLayoutEffect(() => {
    const g = group.current;
    if (!g) return;
    let alive = true;
    g.traverse(flagShadows);
    g.visible = true;
    const compiled = gl.compileAsync(g, camera, scene).catch(() => {});
    markCompiled(g);
    g.visible = false;
    void compiled
      .then(() => Promise.all([...texturesOf(g)].map((t) => upload(gl, t))))
      .finally(() => {
        if (!alive) return;
        g.visible = true;
        guide.ready();
      });
    return () => {
      alive = false;
    };
  }, [gl, camera, scene, guide]);

  const play = (clip: Clip, fade = 0.25) => {
    const st = d.current;
    if (st.clip === clip) return;
    const next = actions.get(clip);
    if (!next) return;
    const prev = st.clip ? actions.get(st.clip) : undefined;
    next.reset().setEffectiveWeight(1).fadeIn(fade).play();
    prev?.fadeOut(fade);
    st.clip = clip;
  };

  /** the way to (x, z): through the doorways, round the plinth */
  const plan = (x: number, z: number) => {
    const st = d.current;
    const way = route(nav.plan, { x: st.x, z: st.z }, { x, z });
    const path: { x: number; z: number }[] = [];
    let from = { x: st.x, z: st.z };
    for (const p of way) {
      path.push(...aroundPlinth(from, p), p);
      from = p;
    }
    st.path = path;
    let left = 0;
    from = { x: st.x, z: st.z };
    for (const p of path) {
      left += Math.hypot(p.x - from.x, p.z - from.z);
      from = p;
    }
    st.left = left;
  };

  /** the camera's path starts where the camera is, then where Nova is */
  const seedTrail = () => {
    const st = d.current;
    st.head = 0;
    st.size = 0;
    st.walked = 0;
    const gap = Math.hypot(st.x - nav.target.x, st.z - nav.target.z);
    push(nav.target.x, nav.target.z, 0);
    push(st.x, st.z, gap);
    st.walked = gap;
    st.sampledAt = gap;
  };
  const push = (x: number, z: number, s: number) => {
    const st = d.current;
    const i = st.head * 3;
    st.trail[i] = x;
    st.trail[i + 1] = z;
    st.trail[i + 2] = s;
    st.head = (st.head + 1) % TRAIL;
    st.size = Math.min(st.size + 1, TRAIL);
  };
  /** the point of the trail `s` metres along it (the oldest one if s is before it); false if empty */
  const along = (s: number, out: { x: number; z: number }) => {
    const st = d.current;
    if (st.size === 0) return false;
    let newer = -1;
    for (let k = 1; k <= st.size; k++) {
      const i = ((st.head - k + TRAIL) % TRAIL) * 3;
      const si = st.trail[i + 2] as number;
      if (si <= s) {
        if (newer < 0) {
          out.x = st.trail[i] as number;
          out.z = st.trail[i + 1] as number;
          return true;
        }
        const sn = st.trail[newer + 2] as number;
        const f = sn > si ? (s - si) / (sn - si) : 0;
        out.x = (st.trail[i] as number) + ((st.trail[newer] as number) - (st.trail[i] as number)) * f;
        out.z = (st.trail[i + 1] as number) + ((st.trail[newer + 1] as number) - (st.trail[i + 1] as number)) * f;
        return true;
      }
      newer = i;
    }
    const i = ((st.head - st.size + TRAIL) % TRAIL) * 3;
    out.x = st.trail[i] as number;
    out.z = st.trail[i + 1] as number;
    return true;
  };
  const cam = useMemo(() => ({ x: 0, z: 0 }), []);

  const frameView = (s: Stop) => {
    nav.set({ focus: null });
    nav.goTo(s.view.x, s.view.z, { yaw: s.view.yaw, pitch: s.view.pitch });
  };

  const place = (g: THREE.Group) => {
    const st = d.current;
    g.position.set(st.x, 0, st.z);
    g.rotation.y = st.ry;
  };

  useFrame((_, raw) => {
    const g = group.current;
    if (!g || !g.visible) return;
    const dt = Math.min(raw, 0.05);
    const st = d.current;
    st.t += dt;
    mixer.update(dt);
    const snap = guide.get();

    // a change of stop, a resume, or the end of the tour: decide what to do now
    if (snap.status !== st.status || snap.stop !== st.stop || snap.resumed !== st.resumed) {
      const was = st.status;
      st.status = snap.status;
      const resumed = snap.resumed !== st.resumed;
      st.resumed = snap.resumed;
      if (snap.status === "leaving") {
        if (was !== "leaving") {
          st.mode = "wave";
          st.waveUntil = st.t + 1.6;
          play("Wave");
          plan(home.x, home.z);
        }
      } else if (snap.status === "running") {
        const s = stops[snap.stop];
        if (s && (snap.stop !== st.stop || resumed)) {
          st.stop = snap.stop;
          if (snap.phase === "talk") {
            // resumed mid-commentary: back to the stop's view, the HUD resumes the voice
            st.mode = "frame";
            frameView(s);
          } else if (resumed && Math.hypot(nav.target.x - st.x, nav.target.z - st.z) > FOLLOW * 2) {
            // the visitor wandered off during the pause: they come back behind Nova first
            st.mode = "rejoin";
            nav.set({ focus: null });
            nav.goTo(st.x - Math.sin(st.ry) * FOLLOW, st.z - Math.cos(st.ry) * FOLLOW, { yaw: yawTowards(st.x - Math.sin(st.ry) * FOLLOW, st.z - Math.cos(st.ry) * FOLLOW, st.x, st.z), pitch: FOLLOW_PITCH });
          } else {
            plan(s.robot.x, s.robot.z);
            st.mode = "walk";
            seedTrail();
          }
        }
      }
    }

    if (snap.status === "paused") {
      play("Idle");
    } else if (st.mode === "rejoin") {
      play("Idle");
      const s = stops[st.stop];
      if (s && nav.path.length === 0) {
        plan(s.robot.x, s.robot.z);
        st.mode = "walk";
        seedTrail();
      }
    } else if (st.mode === "walk" || st.mode === "home" || st.mode === "wave") {
      if (st.mode === "wave") {
        if (st.t < st.waveUntil) {
          place(g);
          return;
        }
        st.mode = "home";
      }
      const following = st.mode === "walk";
      const next = st.path[0];
      if (next && reduced) {
        // reduced motion: no walk, Nova is there at once (and the camera cuts to the stop)
        const last = st.path[st.path.length - 1] ?? next;
        st.x = last.x;
        st.z = last.z;
        st.path.length = 0;
      } else if (next) {
        play("Walking", 0.3);
        const dist = Math.hypot(next.x - st.x, next.z - st.z);
        const goal = st.left > 8 ? WALK * 1.6 : WALK;
        st.speed += (goal - st.speed) * Math.min(1, dt * 2);
        const step = st.speed * dt * Math.min(1, 0.4 + st.left / 1.2);
        const action = actions.get("Walking");
        if (action) action.timeScale = step / dt / STRIDE * 1.5;
        const ry = faceTowards(st.x, st.z, next.x, next.z);
        st.ry += angleDelta(st.ry, ry) * Math.min(1, dt * 8);
        if (dist <= step) {
          st.x = next.x;
          st.z = next.z;
          st.path.shift();
        } else {
          st.x += ((next.x - st.x) / dist) * step;
          st.z += ((next.z - st.z) / dist) * step;
        }
        st.left = Math.max(0, st.left - step);
        st.walked += step;
        if (following && st.walked - st.sampledAt >= TRAIL_STEP) {
          push(st.x, st.z, st.walked);
          st.sampledAt = st.walked;
        }
        // the visitor follows, FOLLOW metres behind on Nova's path, looking at Nova
        if (following && along(st.walked - FOLLOW, cam)) {
          nav.lead(cam.x, cam.z, Math.hypot(st.x - cam.x, st.z - cam.z) > 0.6 ? yawTowards(cam.x, cam.z, st.x, st.z) : null, FOLLOW_PITCH);
        }
      }
      if (!st.path.length) {
        if (st.mode === "home") {
          play("Idle");
          st.ry += angleDelta(st.ry, home.ry) * Math.min(1, dt * 5);
          if (Math.abs(angleDelta(st.ry, home.ry)) < 0.05 || reduced) guide.gone();
        } else {
          const s = stops[st.stop];
          if (s) {
            st.mode = "frame";
            frameView(s);
          }
        }
      }
    } else if (st.mode === "frame") {
      play("Idle");
      const s = stops[st.stop];
      if (s) {
        st.ry += angleDelta(st.ry, s.robot.ry) * (reduced ? 1 : Math.min(1, dt * 5));
        const p = nav.pose;
        const settled = nav.path.length === 0 && Math.hypot(p.x - nav.target.x, p.z - nav.target.z) < 0.25 && Math.abs(angleDelta(p.yaw, nav.target.yaw)) < 0.12;
        if (settled) {
          st.mode = "talk";
          if (snap.phase === "walk") guide.arrived();
          const gesture: Clip = s.kind === "welcome" || s.kind === "farewell" ? "Wave" : st.stop % 2 === 0 ? "Yes" : "Idle";
          if (gesture !== "Idle" && !reduced) {
            play(gesture);
            st.gestureUntil = st.t + (actions.get(gesture)?.getClip().duration ?? 1.5);
          }
        }
      }
    } else if (st.mode === "talk") {
      if (st.t >= st.gestureUntil) play("Idle", 0.4);
    }
    place(g);
  });

  return (
    <group ref={group} position={[home.x, 0, home.z]} rotation={[0, home.ry, 0]}>
      <primitive object={model.root} />
    </group>
  );
}

useGLTF.preload(ROBOT_URL);
