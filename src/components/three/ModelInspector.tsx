// "Modèle 3D": a hero exhibit's real .glb (NASA, Poly Haven… see credits) in a photo studio lit by
// an HDRI. Drag to turn, wheel or pinch to zoom. Numbered hotspots mark points of interest; the
// accessible list of the same hotspots lives in the HTML next to the canvas.
import { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Billboard, ContactShadows, Environment, OrbitControls, Text, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import type { Exhibit } from "../../lib/types";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { useOnScreen } from "../../hooks/useOnScreen";
import { FONTS } from "../../design/fonts";

const FIT = 2; // the model's largest side, in scene units

function useNormalised(url: string) {
  const { scene } = useGLTF(url);
  return useMemo(() => {
    const object = scene.clone(true);
    const box = new THREE.Box3().setFromObject(object);
    const size = box.getSize(new THREE.Vector3());
    const scale = FIT / Math.max(size.x, size.y, size.z, 1e-6);
    const center = box.getCenter(new THREE.Vector3());
    return { object, scale, offset: center.multiplyScalar(-scale), size: size.multiplyScalar(scale) };
  }, [scene]);
}

interface ModelProps {
  exhibit: Exhibit;
  active: number | null;
  accent: string;
  onHotspot: (i: number) => void;
  onReady: () => void;
}

function Model({ url, exhibit, active, accent, onHotspot, onReady }: ModelProps & { url: string }) {
  const { object, scale, offset, size } = useNormalised(url);
  const controls = useThree((s) => s.controls) as OrbitControlsImpl | null;
  const camera = useThree((s) => s.camera);
  const reduced = useReducedMotion();
  const goal = useRef<{ position: THREE.Vector3; target: THREE.Vector3 } | null>(null);
  useEffect(onReady, [onReady]);

  const spots = useMemo(() => (exhibit.hotspots ?? []).map((h) => new THREE.Vector3(h.x * size.x, h.y * size.y, h.z * size.z)), [exhibit.hotspots, size]);

  // choosing a hotspot (in the list or on the model) turns the camera towards it
  useEffect(() => {
    const p = active === null ? null : spots[active];
    if (!p) {
      goal.current = null;
      return;
    }
    const dir = p.clone().normalize();
    if (dir.lengthSq() < 0.01) dir.set(0, 0.3, 1).normalize();
    goal.current = { position: p.clone().add(dir.multiplyScalar(2.1)), target: p.clone().multiplyScalar(0.6) };
  }, [active, spots]);

  useFrame((state, dt) => {
    const g = goal.current;
    if (!g || !controls) return;
    state.invalidate(); // on demand (reduced motion): keep drawing until the camera arrives
    const k = reduced ? 1 : 1 - Math.exp(-dt * 3);
    camera.position.lerp(g.position, k);
    controls.target.lerp(g.target, k);
    controls.update();
    if (camera.position.distanceTo(g.position) < 0.01) goal.current = null;
  });

  return (
    <>
      <group position={offset} scale={scale}>
        <primitive object={object} />
      </group>
      {spots.map((p, i) => (
        <Billboard key={i} position={p}>
          <mesh
            onClick={(e) => {
              e.stopPropagation();
              onHotspot(i);
            }}
            onPointerOver={() => (document.body.style.cursor = "pointer")}
            onPointerOut={() => (document.body.style.cursor = "")}
          >
            <circleGeometry args={[0.062, 32]} />
            <meshBasicMaterial color={i === active ? "#fbbf24" : accent} toneMapped={false} depthTest={false} transparent opacity={0.95} />
          </mesh>
          <Text font={FONTS.mono} fontSize={0.07} position={[0, 0, 0.01]} color="#04060c" anchorX="center" anchorY="middle" renderOrder={2} material-depthTest={false}>
            {String(i + 1)}
          </Text>
        </Billboard>
      ))}
      <ContactShadows position={[0, -size.y / 2 - 0.02, 0]} opacity={0.55} scale={5} blur={2.4} far={2.5} />
      <Settle />
    </>
  );
}

/** On demand, draws the first frames after loading: the studio light and the contact shadow settle in. */
function Settle() {
  const frames = useRef(0);
  useFrame((state) => {
    if (frames.current++ < 30) state.invalidate();
  });
  return null;
}

export default function ModelInspector(props: ModelProps) {
  const reduced = useReducedMotion();
  const [ref, onScreen] = useOnScreen<HTMLDivElement>();
  // GreenSkill GS-3D-03: nothing to draw off screen; with reduced motion the model only moves when
  // the visitor turns it (OrbitControls asks for a frame on each change)
  const frameloop = !onScreen ? "never" : reduced ? "demand" : "always";
  return (
    <div ref={ref} className="absolute inset-0">
      <Canvas frameloop={frameloop} camera={{ position: [1.75, 0.85, 2.05], fov: 40 }} dpr={[1, 2]} gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }} aria-hidden="true">
        <color attach="background" args={["#0a0f1a"]} />
        <Suspense fallback={null}>
          <Environment files="/hdr/studio.hdr" background={false} environmentIntensity={0.9} />
          {props.exhibit.model3d && <Model {...props} url={props.exhibit.model3d} />}
        </Suspense>
        <OrbitControls
          makeDefault
          enablePan={false}
          minDistance={1.4}
          maxDistance={6}
          autoRotate={!reduced && props.active === null}
          autoRotateSpeed={0.7}
          onStart={() => props.active !== null && props.onHotspot(-1)}
        />
      </Canvas>
    </div>
  );
}
