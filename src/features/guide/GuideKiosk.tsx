// The guided tour's kiosk, in the rotunda (GUIDE_STATION): a brass stand with a small screen that
// asks, in French and in English, whether the visitor wants a guide. Selecting it (click, tap, or
// Entrée once in front of it) starts the tour. Procedural and light: its static parts (stand,
// screen, Nova's face) are batched into a few draw calls.
import { useMemo, useRef } from "react";
import { useFrame, type ThreeEvent } from "@react-three/fiber";
import { Text } from "@react-three/drei";
import * as THREE from "three";
import { FONTS } from "../../design/fonts";
import { ROTUNDA } from "../../design/themes";
import { useTrim } from "../../components/three/museum/finishes";
import { useNavSelect, type InspectMode, type Nav } from "../../components/three/museum/nav";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { StaticBatch } from "../../three/StaticBatch";
import { GUIDE_STATION } from "../../three/museumPlan";

const SCREEN_W = 0.84;
const SCREEN_H = 0.56;
/** the screen leans back a little, like a lectern */
const TILT = -0.24;
const SCREEN_Y = 1.36;

const INK = "#0d1522";
const IVORY = "#f3ece0";
const SKY = "#7dd3fc";

export function GuideKiosk({ nav, onSelect }: { nav: Nav; onSelect: (id: string, mode: InspectMode) => void }) {
  const st = GUIDE_STATION;
  const id = st.id;
  const reduced = useReducedMotion();
  const active = useNavSelect(nav, (s) => s.hover === id || s.focus === id);
  const brass = useTrim(ROTUNDA.trim);
  const stone = useTrim({ color: "#e9e2d4", metalness: 0, roughness: 0.6 });
  const screen = useMemo(() => new THREE.MeshBasicMaterial({ color: INK, toneMapped: false }), []);
  // brighter than white: the bloom pass makes the button and the robot's eyes glow softly
  const glow = useMemo(() => new THREE.MeshBasicMaterial({ color: new THREE.Color(SKY).multiplyScalar(1.6), toneMapped: false }), []);
  const ring = useRef<THREE.MeshBasicMaterial>(null);
  const button = useRef<THREE.Mesh>(null);

  useFrame((state, dt) => {
    if (ring.current) ring.current.opacity += ((active ? 0.85 : 0) - ring.current.opacity) * (1 - Math.exp(-dt * 8));
    const b = button.current;
    if (b) b.scale.setScalar(reduced ? 1 : 1 + Math.sin(state.clock.elapsedTime * 2.4) * (active ? 0.05 : 0.025));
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

  const ry = Math.atan2(-st.x, -st.z); // its screen faces the centre of the rotunda

  return (
    <group position={[st.x, 0, st.z]} rotation={[0, ry, 0]}>
      <StaticBatch name="batch:guide-kiosk">
        <mesh material={brass} position={[0, 0.03, 0]}>
          <cylinderGeometry args={[0.34, 0.38, 0.06, 40]} />
        </mesh>
        <mesh material={stone} position={[0, 0.6, -0.02]}>
          <boxGeometry args={[0.18, 1.08, 0.14]} />
        </mesh>
        <group position={[0, SCREEN_Y, 0]} rotation={[TILT, 0, 0]}>
          <mesh material={brass}>
            <boxGeometry args={[SCREEN_W + 0.08, SCREEN_H + 0.08, 0.07]} />
          </mesh>
          <mesh material={screen} position={[0, 0, 0.036]}>
            <planeGeometry args={[SCREEN_W, SCREEN_H]} />
          </mesh>
          <group position={[0, 0, 0.04]}>
            {/* Nova's face: a brass head, two glowing eyes, an antenna */}
            <group position={[-0.29, 0.06, 0]}>
              <mesh material={brass}>
                <planeGeometry args={[0.13, 0.1]} />
              </mesh>
              <mesh material={glow} position={[-0.03, 0.008, 0.002]}>
                <circleGeometry args={[0.015, 16]} />
              </mesh>
              <mesh material={glow} position={[0.03, 0.008, 0.002]}>
                <circleGeometry args={[0.015, 16]} />
              </mesh>
              <mesh material={brass} position={[0, 0.07, 0]}>
                <planeGeometry args={[0.008, 0.04]} />
              </mesh>
              <mesh material={glow} position={[0, 0.093, 0.001]}>
                <circleGeometry args={[0.012, 16]} />
              </mesh>
            </group>
          </group>
        </group>
      </StaticBatch>
      {/* the face of the screen: its texts (on the details layer, see detail.ts) and its button */}
      <group position={[0, SCREEN_Y, 0]} rotation={[TILT, 0, 0]}>
        <group position={[0, 0, 0.04]}>
          <Text font={FONTS.mono} fontSize={0.03} position={[0, 0.225, 0]} color={SKY} anchorX="center" anchorY="middle" letterSpacing={0.08}>
            VISITE GUIDÉE · GUIDED TOUR
          </Text>
          <Text font={FONTS.archives} fontSize={0.05} position={[0.07, 0.1, 0]} color={IVORY} anchorX="center" anchorY="middle" maxWidth={0.64} textAlign="center">
            Voulez-vous un guide ?
          </Text>
          <Text font={FONTS.future} fontSize={0.036} position={[0.07, 0.035, 0]} color="#b9c6d8" anchorX="center" anchorY="middle">
            Would you like a guide?
          </Text>
          <mesh ref={button} material={glow} position={[0, -0.13, 0]}>
            <planeGeometry args={[0.56, 0.095]} />
          </mesh>
          <Text font={FONTS.mono} fontSize={0.034} position={[0, -0.13, 0.003]} color={INK} anchorX="center" anchorY="middle">
            Commencer · Start
          </Text>
          <Text font={FONTS.mono} fontSize={0.022} position={[0, -0.225, 0]} color="#8a97a8" anchorX="center" anchorY="middle">
            Échap pour quitter · Esc to exit
          </Text>
        </group>
      </group>
      {/* the museum's selection cue: a thin brass ring on the floor */}
      <mesh position={[0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.62, 0.66, 64]} />
        <meshBasicMaterial ref={ring} color={ROTUNDA.trim.color} transparent opacity={0} toneMapped={false} depthWrite={false} />
      </mesh>
      {/* one target for the pointer: the whole stand */}
      <group {...events}>
        <mesh position={[0, 0.9, 0]} visible={false}>
          <cylinderGeometry args={[0.5, 0.5, 1.8, 16]} />
        </mesh>
      </group>
    </group>
  );
}
