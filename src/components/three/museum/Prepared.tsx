// Shows its children once they are ready to draw. three.js compiles a material the first time it is
// drawn and uploads a texture the first time it is seen, both on the main thread: a room or a model
// arriving while the visitor walks froze the page for a few hundred milliseconds. Here new objects
// are compiled with compileAsync (in parallel, off the main thread with KHR_parallel_shader_compile),
// their textures uploaded a couple per frame, and they appear a moment later, ready.
import { Suspense, useLayoutEffect, useRef, type ReactNode } from "react";
import { useThree } from "@react-three/fiber";
import type * as THREE from "three";
import { texturesOf, upload } from "./gpu";
import { flagShadows, markCompiled } from "./quality";
import { flagDetail } from "./detail";

export function Prepared({ children }: { children: ReactNode }) {
  const ref = useRef<THREE.Group>(null);
  const { gl, camera, scene } = useThree();
  useLayoutEffect(() => {
    const g = ref.current;
    if (!g) return;
    let alive = true;
    g.traverse((o) => {
      flagShadows(o);
      flagDetail(o);
    });
    // compile() runs synchronously inside compileAsync while the group is visible; then the group
    // stays hidden until its programs are linked and its textures uploaded
    g.visible = true;
    const compiled = gl.compileAsync(g, camera, scene).catch(() => {});
    markCompiled(g);
    g.visible = false;
    void compiled
      .then(() => Promise.all([...texturesOf(g)].map((t) => upload(gl, t))))
      .finally(() => {
        if (alive) g.visible = true;
      });
    return () => {
      alive = false;
      g.visible = true;
    };
  }, [gl, camera, scene]);
  return <group ref={ref}>{children}</group>;
}

/** A Suspense boundary whose content appears once ready to draw (see Prepared). */
export function Ready({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={null}>
      <Prepared>{children}</Prepared>
    </Suspense>
  );
}
