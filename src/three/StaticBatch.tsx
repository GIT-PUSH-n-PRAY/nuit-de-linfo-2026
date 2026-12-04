// <StaticBatch>: draws the static meshes under it in as few draw calls as their materials allow
// (see batching.ts). Content arrives late here (Suspense, Prepared groups revealed once compiled,
// models): the batch is made once the subtree has stopped changing, and made again if it changes.
import { useEffect, useImperativeHandle, useRef, type ReactNode, type Ref } from "react";
import { useFrame } from "@react-three/fiber";
import type * as THREE from "three";
import { batchStatic, shownMeshes, type Batch } from "./batching";

/** seconds between two looks at the subtree (never every frame: the walk is a traversal) */
const CHECK_EVERY = 0.25;
/** how long the subtree must stay the same before it is (re)batched */
const SETTLE = 1;

export function StaticBatch({ children, name, ref }: { children: ReactNode; name?: string; ref?: Ref<THREE.Group | null> }) {
  const root = useRef<THREE.Group>(null);
  // the root group itself (the culler shows and hides it; a hidden batch waits)
  useImperativeHandle(ref, () => root.current as THREE.Group, []);
  const s = useRef({ batch: null as Batch | null, since: 0, count: -1, stableFor: 0, batchedCount: -1 });
  useEffect(
    () => () => {
      s.current.batch?.();
      s.current.batch = null;
    },
    [],
  );
  useFrame((_, delta) => {
    const st = s.current;
    st.since += delta;
    if (st.since < CHECK_EVERY) return;
    const dt = st.since;
    st.since = 0;
    const g = root.current;
    if (!g) return;
    // A group the culler hides is batched too, as if shown: its merged meshes then exist while the
    // museum loads and the warm-up compiles them, instead of being made (and compiled) on first sight.
    const hidden = !g.visible;
    g.visible = true;
    try {
      settle(g, dt);
    } finally {
      if (hidden) g.visible = false;
    }
  });
  function settle(g: THREE.Group, dt: number) {
    const st = s.current;
    st.batch?.check();
    const n = shownMeshes(g);
    if (n !== st.count) {
      st.count = n;
      st.stableFor = 0;
      return;
    }
    st.stableFor += dt;
    if (st.stableFor < SETTLE || n === st.batchedCount) return;
    st.batch?.();
    st.batch = batchStatic(g);
    st.batchedCount = shownMeshes(g);
    st.count = st.batchedCount;
  }
  return (
    <group ref={root} name={name}>
      {children}
    </group>
  );
}
