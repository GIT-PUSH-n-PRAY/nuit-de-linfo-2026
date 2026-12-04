# JavaScript / TypeScript patterns (GS-JS, GS-3D)

References: RGESN 2024 ("Frontend", "Contenus", "Algorithmie" families), Green IT "115 bonnes pratiques" (limit requests, cache, lazy-load, avoid useless JS work, free resources), react-three-fiber "Scaling performance" docs, the three.js manual (disposal and performance).

**auto** = the scanner flags it. **manual** = check it yourself in the hot paths you open.

---

## Part 1: general JS

### GS-JS-01: `await fetch` inside a loop (auto)
**Why it wastes:** sequential round trips: N requests, N times the latency.
Bad: `for (const id of ids) out.push(await (await fetch(`/api/x/${id}`)).json());`
Good: a batch endpoint (`/api/x?ids=1,2,3`). If the API can't batch, use `await Promise.all(ids.map(...))` with a concurrency limit, which cuts latency but not request count. Cache responses that don't change.
**False-positive traps:** pagination that follows a cursor (sequential by nature). A retry loop.

### GS-JS-02: DOM query or layout read inside a loop (auto)
**Why it wastes:** `querySelector` walks the DOM every time. Reading `offsetHeight`/`getBoundingClientRect` after a write forces a synchronous reflow (layout thrashing).
Good: query once outside the loop. Do all the reads first, then all the writes, or batch the writes in one `requestAnimationFrame`.

### GS-JS-03: `setInterval` polling or a timer that drives re-renders (auto)
**Why it wastes:** it wakes the CPU and the network even when nothing changed and the tab is hidden.
Good: events, SSE/WebSocket, or a longer interval that pauses on `document.hidden` (`visibilitychange`). For animations use `requestAnimationFrame`, which the browser pauses in hidden tabs.
**False-positive traps:** a one-off countdown. An interval of 5 s or more doing a cheap check.

### GS-JS-04: `scroll`/`resize`/`pointermove`/`wheel` listener without `passive` or a throttle (auto)
**Why it wastes:** it fires up to hundreds of times a second. A non-passive `wheel`/`touchmove` listener also blocks scrolling.
Good: `{ passive: true }` when the handler doesn't call `preventDefault()`, a throttle with `requestAnimationFrame`, or `IntersectionObserver`/`ResizeObserver` instead of scroll math.
**False-positive traps:** a handler that must call `preventDefault()` (it must then stay non-passive, but throttle the work).

### GS-JS-05: whole-library import (auto)
**Why it wastes:** bundle bytes downloaded, parsed and compiled on every visit.
Bad: `import _ from "lodash"`, `import moment from "moment"`.
Good: named imports from ES-module builds (`lodash-es`), native APIs (`Intl`, `structuredClone`).
**Note:** `import * as THREE from "three"` tree-shakes fine with Vite and Rollup in modern three.js versions. The real issue is loading three.js on a page that doesn't show 3D (see GS-JS-09).

### GS-JS-06: string concatenation in a loop (auto)
Modern engines use ropes, so it is cheap for small strings. For large outputs (CSV, HTML) push to an array and `join` it. Low priority.

### GS-JS-07: images without lazy loading or dimensions (auto)
**Why it wastes:** off-screen images download at load time. Without `width`/`height` the layout shifts (CLS) and gets recomputed.
Good: `loading="lazy" decoding="async" width height`, modern formats (AVIF/WebP), `srcset`/`sizes`.
**False-positive traps:** the hero image above the fold, which should be `eager` with `fetchpriority="high"`.

### GS-JS-08: JSON parse/stringify for deep copy in hot code (auto)
Use `structuredClone`, or better, avoid the copy.

### GS-JS-11: awaited call per item inside a loop (auto)
**Why it wastes:** `for (const id of ids) { await api.load(id) }` makes one round trip per item, one after the other: N times the latency, N requests for the server. The scanner flags an `await` whose arguments use the loop variable (`fetch`/`axios` already have GS-JS-01). ESLint's `no-await-in-loop` is the same idea.

Bad:
```js
for (const id of ids) totals.push(await getBalance(id));     // 500 ids = 500 requests, in series
```
Good: one batch request; if the API can't batch, at least run them concurrently with a limit.
```js
const totals = await getBalances(ids);                       // 1 request
// or: await Promise.all(ids.map((id) => getBalance(id)))    // N requests, but in parallel
```
**False-positive traps:** steps that must run in order (a migration, a measurement that must not overlap another, a rate limit). Local work that only looks async (image conversion, timers). Write `// greenskill-ok GS-JS-11: reason` once checked.

### GS-JS-09: a heavy library loaded on every route (manual)
three.js, chart libraries and editors imported from the root layout or the entry chunk. Use `React.lazy(() => import(...))`, a route-level split, and `manualChunks` so the vendor chunk caches separately. Defer non-essential decoration until idle (`requestIdleCallback`).

### GS-JS-10: React re-render waste (manual)
State updated every frame or every timer tick in a high component re-renders the whole subtree. Keep animation state in refs and mutate the DOM or three.js objects directly. Use `useMemo` for expensive derivations and `memo` for lists.

---

## Part 2: three.js / react-three-fiber (FPS, GPU)

Budget for a smooth 60 FPS: about 100 draw calls or fewer (`gl.info.render.calls`), no allocations inside the frame loop, and the loop idle when nothing moves.

### GS-3D-01: allocation inside `useFrame` / the render loop (auto)
**Why it wastes:** `new THREE.Vector3/Color/Matrix4/Quaternion/Euler`, array spreads, `.map`, `.filter` or object literals every frame create garbage. That means 60 allocations per second per call, then GC pauses that drop frames.
Bad:
```ts
useFrame(() => { mesh.current.position.lerp(new THREE.Vector3(x, y, z), 0.1); });
```
Good:
```ts
const target = useMemo(() => new THREE.Vector3(), []);
useFrame(() => { mesh.current.position.lerp(target.set(x, y, z), 0.1); });
```
**False-positive traps:** code inside an `if` that runs once (on a state change), not every frame.

### GS-3D-02: scene traversal or sorting every frame (auto)
**Why it wastes:** `scene.traverse`, `getObjectByName` or `.sort()` over many objects is O(n) to O(n log n) on every frame.
Good: do it once on mount or when the children change, cache the result in a ref, and recompute only when the input changed (for example, the camera moved more than a threshold).

### GS-3D-03: a render loop that never idles (auto)
**Why it wastes:** `frameloop="always"` (the default) redraws 60 to 120 times a second even when the scene is still. That burns GPU, CPU and battery for identical frames.
Good: `frameloop="demand"` plus `invalidate()` when something changes, for scenes that are mostly static. Or pause when the canvas is off-screen or the tab is hidden: `frameloop={visible ? "always" : "never"}` with `IntersectionObserver` and `visibilitychange`. Stop idle animations (a turntable, a decorative spin) after a few seconds without interaction.
**False-positive traps:** a scene that animates constantly by design (a game). Then make sure it still pauses when hidden.

### GS-3D-04: no adaptive quality (auto)
**Why it wastes:** a fixed high DPR, postprocessing and shadows on a weak GPU. The device runs hot at 20 FPS.
Good: drei `<PerformanceMonitor onDecline={...} onIncline={...}>` to step quality down (DPR 1.5 → 1, postprocessing off, shadows off, multisampling off), `<AdaptiveDpr pixelated />`, and a capped `dpr={[1, 1.5]}`. A DPR of 2 on a phone means 4 times the pixels to shade.
**False-positive traps:** a tiny canvas (an icon or a thumbnail).

### GS-3D-05: GPU resources never disposed (auto, partial)
**Why it wastes:** geometries, materials, textures and render targets created imperatively (`new THREE.*` in `useMemo`, loaders, `CanvasTexture`) stay in GPU memory after unmount. react-three-fiber disposes only what it created through JSX, and never primitives.
Good: `useEffect(() => () => { geo.dispose(); mat.dispose(); tex.dispose(); }, [geo, mat, tex])`.
**False-positive traps:** shared or cached resources (from `useGLTF`, a module-level cache) must NOT be disposed per component.

### GS-3D-06: geometry or material created in render without memo (manual)
`new THREE.BoxGeometry()` in the component body re-creates the GPU buffer on every React render. Use `useMemo` or JSX (`<boxGeometry />`).

### GS-3D-07: many identical meshes (manual)
N copies of the same geometry and material mean N draw calls. Use `InstancedMesh` / drei `<Instances>`, or merge static geometry (`BufferGeometryUtils.mergeGeometries`), or `BatchedMesh`.

### GS-3D-08: expensive lights and shadows (manual)
Every shadow-casting light renders the scene again into its shadow map. Limit to 1 to 3 shadow casters, use 1024² maps or smaller, set `shadow.autoUpdate = false` for static scenes (`needsUpdate = true` when something moves), and prefer baked lighting or an environment map.

### GS-3D-09: transmission / double-render materials (manual)
`MeshPhysicalMaterial.transmission > 0` renders the scene a second time. So do reflections and refraction. Use plain transparency where it looks the same.

### GS-3D-10: hidden objects still updating (manual)
`visible={false}` skips the draw, but its `useFrame` callbacks still run every frame. Early-return when hidden or when the value has settled (a finished lerp).

### GS-3D-11: heavy postprocessing (manual)
Ambient occlusion, bloom and multisampling multiply the fill-rate cost. Disable them on low-end devices (PerformanceMonitor), run AO at half resolution, and use `multisampling={0}` when SMAA/FXAA or AO already smooths edges.

### GS-3D-12: segment counts and texture sizes (manual)
Sphere or torus segments of 64 to 128 for small objects, 4K textures for objects that cover 200 px on screen. Lower the segments. Resize textures and compress them (KTX2/Basis, or WebP for download size). See GS-AS.
