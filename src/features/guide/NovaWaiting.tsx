// Nova waiting for visitors beside its kiosk, before and between tours: the same robot as the tour's
// (GuideRobot), idling, with a speech bubble that says what it is for. Clicking it starts the tour,
// like the kiosk. Shown while no tour is on; GuideRobot takes over from the same spot once ready.
import { useEffect, useMemo, useRef } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { Billboard, Text, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import { FONTS } from "../../design/fonts";
import type { InspectMode, Nav } from "../../components/three/museum/nav";
import { GUIDE_STATION } from "../../three/museumPlan";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { prepareRobot, ROBOT_HEIGHT, ROBOT_URL } from "./robotModel";
import type { Guide } from "./store";
import { homeOf } from "./tour";

/** beyond this distance (m) Nova stands still: nobody sees it breathe from a wing */
const ANIMATE_WITHIN = 22;
const BUBBLE_W = 1.02;
const BUBBLE_H = 0.3;
const INK = "#0d1522";
const SKY = "#7dd3fc";

export default function NovaWaiting({ nav, guide, onSelect }: { nav: Nav; guide: Guide; onSelect: (id: string, mode: InspectMode) => void }) {
  const id = GUIDE_STATION.id;
  const { scene: source, animations } = useGLTF(ROBOT_URL);
  const reduced = useReducedMotion();
  const model = useMemo(() => prepareRobot(cloneSkinned(source)), [source]);
  useEffect(() => () => model.dispose(), [model]);
  const mixer = useMemo(() => new THREE.AnimationMixer(model.root), [model]);
  useEffect(() => {
    const idle = animations.find((c) => c.name === "Idle");
    if (idle) mixer.clipAction(idle).play();
    mixer.update(0); // a still, natural pose under reduced motion
    return () => {
      mixer.stopAllAction();
      mixer.uncacheRoot(model.root);
    };
  }, [animations, mixer, model]);

  const home = useMemo(() => homeOf(), []);
  const bubble = useMemo(() => new THREE.MeshBasicMaterial({ color: "#f3ece0", toneMapped: false }), []);
  const edge = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(SKY).multiplyScalar(1.4), toneMapped: false }), []);
  useEffect(
    () => () => {
      bubble.dispose();
      edge.dispose();
    },
    [bubble, edge],
  );

  const body = useRef<THREE.Group>(null);
  const float = useRef<THREE.Group>(null);
  useFrame((state, dt) => {
    // shown while no tour is on (and while the tour's Nova is being prepared, so it never vanishes)
    const status = guide.get().status;
    const shown = status === "off" || status === "loading";
    const g = body.current;
    if (g && g.visible !== shown) g.visible = shown;
    if (!shown || reduced) return;
    const dx = nav.pose.x - home.x;
    const dz = nav.pose.z - home.z;
    if (dx * dx + dz * dz > ANIMATE_WITHIN * ANIMATE_WITHIN) return;
    mixer.update(Math.min(dt, 0.1));
    const f = float.current;
    if (f) f.position.y = ROBOT_HEIGHT + 0.42 + Math.sin(state.clock.elapsedTime * 1.6) * 0.03;
  });

  const events = useMemo(
    () => ({
      onPointerOver: (e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        nav.set({ hover: id });
        document.body.style.cursor = "pointer";
      },
      onPointerMove: (e: ThreeEvent<PointerEvent>) => e.stopPropagation(),
      onPointerOut: () => {
        if (nav.get().hover === id) nav.set({ hover: null });
        document.body.style.cursor = "";
      },
      onClick: (e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        if (e.delta > 6) return; // a drag to look around
        onSelect(id, "model");
      },
    }),
    [nav, id, onSelect],
  );

  return (
    <group ref={body} position={[home.x, 0, home.z]} rotation={[0, home.ry, 0]}>
      <primitive object={model.root} />
      {/* what Nova is for, in a bubble above its head, always facing the visitor */}
      <group ref={float} position={[0, ROBOT_HEIGHT + 0.42, 0]}>
        <Billboard>
          <mesh material={edge} position={[0, 0, -0.004]}>
            <planeGeometry args={[BUBBLE_W + 0.03, BUBBLE_H + 0.03]} />
          </mesh>
          <mesh material={bubble}>
            <planeGeometry args={[BUBBLE_W, BUBBLE_H]} />
          </mesh>
          {/* the bubble's tail, pointing down at Nova */}
          <mesh material={bubble} position={[0, -BUBBLE_H / 2 - 0.02, 0]} rotation={[0, 0, -Math.PI / 2]}>
            <circleGeometry args={[0.06, 3]} />
          </mesh>
          <Text font={FONTS.archives} fontSize={0.075} position={[0, 0.058, 0.003]} color={INK} anchorX="center" anchorY="middle">
            Bonjour, je suis Nova !
          </Text>
          <Text font={FONTS.future} fontSize={0.048} position={[0, -0.058, 0.003]} color="#33506e" anchorX="center" anchorY="middle" maxWidth={BUBBLE_W - 0.08} textAlign="center">
            Cliquez sur moi pour une visite guidée
          </Text>
        </Billboard>
      </group>
      {/* one target for the pointer: Nova's whole body */}
      <group {...events}>
        <mesh position={[0, ROBOT_HEIGHT / 2, 0]} visible={false}>
          <cylinderGeometry args={[0.38, 0.38, ROBOT_HEIGHT, 12]} />
        </mesh>
      </group>
    </group>
  );
}
