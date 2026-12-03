// A hero exhibit's .glb model (reconstructed from multi-view frames), turnable on its pedestal.
import { Suspense, useEffect } from "react";
import { Canvas } from "@react-three/fiber";
import { Bounds, Center, Environment, Lightformer, OrbitControls, useGLTF } from "@react-three/drei";
import { useReducedMotion } from "../../hooks/useReducedMotion";

function Model({ url, onReady }: { url: string; onReady: () => void }) {
  const { scene } = useGLTF(url);
  useEffect(onReady, [onReady]);
  return (
    <Bounds fit clip observe margin={1.15}>
      <Center>
        <primitive object={scene} />
      </Center>
    </Bounds>
  );
}

export default function ModelViewer({ url, label, onReady }: { url: string; label: string; onReady: () => void }) {
  const reduced = useReducedMotion();
  return (
    <div className="absolute inset-0" role="img" aria-label={`Modèle en trois dimensions : ${label}`}>
      <Canvas camera={{ position: [0, 0.6, 3], fov: 40 }} dpr={[1, 2]}>
        <color attach="background" args={["#04060c"]} />
        {/* lights built in code: no environment file downloaded from a CDN */}
        <Environment resolution={128}>
          <Lightformer form="ring" intensity={3} color="#7dd3fc" position={[-3, 2, 2]} scale={3} />
          <Lightformer form="rect" intensity={2} color="#fde68a" position={[3, 3, -2]} scale={[4, 2, 1]} />
          <Lightformer form="rect" intensity={1} color="#ffffff" position={[0, -2, 3]} scale={[6, 1, 1]} />
        </Environment>
        <Suspense fallback={null}>
          <Model url={url} onReady={onReady} />
        </Suspense>
        <OrbitControls makeDefault enablePan={false} autoRotate={!reduced} autoRotateSpeed={0.8} />
      </Canvas>
    </div>
  );
}
