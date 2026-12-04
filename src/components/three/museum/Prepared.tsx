// Shows its children once they are ready to draw. three.js compiles a material the first time it is
// drawn and uploads a texture the first time it is seen, both on the main thread: a room or a model
// arriving while the visitor walks froze the page for a few hundred milliseconds. Here new objects
// are compiled with compileAsync (in parallel, off the main thread with KHR_parallel_shader_compile),
// their textures uploaded a couple per frame, and they appear a moment later, ready.
import { Suspense, useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import { useThree } from "@react-three/fiber";
import type * as THREE from "three";
import { texturesOf, upload } from "./gpu";
import { flagShadows, markCompiled } from "./quality";
import { addPending, removePending } from "./pending";
import { flagDetail } from "./detail";

/**
 * The longest a boundary stays hidden waiting for its compile: three's compileAsync waits for every
 * material it saw, and one replaced meanwhile (a text whose glyphs arrived late) is never ready.
 */
const COMPILE_WAIT_MS = 5000;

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
    const compiled = Promise.race([gl.compileAsync(g, camera, scene).catch(() => {}), new Promise<void>((r) => setTimeout(r, COMPILE_WAIT_MS))]);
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

/** Rendered while a critical boundary loads: counted, so the loading screen waits for it. */
function Pending() {
  useEffect(() => {
    addPending();
    return removePending;
  }, []);
  return null;
}

/**
 * A Suspense boundary whose content appears once ready to draw (see Prepared). `critical`: part of
 * the first view (the rotunda), which the loading screen waits for, so it never opens on a
 * half-built room.
 */
export function Ready({ children, critical: isCritical = false }: { children: ReactNode; critical?: boolean }) {
  return (
    <Suspense fallback={isCritical ? <Pending /> : null}>
      <Prepared>{children}</Prepared>
    </Suspense>
  );
}
