# PERF.md: museum frame rate, measured

How: `npm run build`, `npx vite preview --port 4173`, then `npm run perf -- high` (add `--uncapped`
for real throughput, `--repeat 3` for official rows, `low` / `phone` for the iGPU and phone
profiles). `scripts/perf-run.mjs` drives a headed Chromium on the chosen GPU and walks a fixed
visit: rotunda standing still, rotunda turning, walking into a wing, in front of an exhibit, back.
Per phase: average fps, p95 frame time, worst frame (frames > 50 ms), draw calls and triangles of
one whole frame, shader programs. Targets: 60 fps, p95 ≤ 18 ms, no frame > 50 ms after loading,
≤ 400 draw calls in a wing, ≤ 300 in the rotunda.

## 2026-12-04 · GTX 1650 Ti Max-Q, 1920×1080, 144 Hz panel (vsync on)

| Phase | Before fps / p95 / draws | After fps / p95 / draws |
| --- | --- | --- |
| Rotunda, still | 24 / 48.7 ms / 1936 | **57 / 20.9 ms / 898** |
| Rotunda, turning | 20 / 69.4 ms / 2249 | **28 / 34.6 ms / 939** |
| Walking into a wing | 1 / 2771 ms / 1717 | **44 / 27.8 ms / 424** |
| In front of an exhibit | 60 / 34.7 ms / 275 | **88 / 14.1 ms / 194** |
| Back to the rotunda | 49 / 41.5 ms / 1468 | **63 / 27.8 ms / 1147** |

Loading: a black canvas for 2–3 s that filled in piece by piece → a "Le musée se prépare… %"
screen, the rotunda shown complete at ~5 s.

### What changed
1. **Mirror floor** (`src/three/GatedReflector.tsx`, `sharedReflection.ts`): drei's reflector drew
   the whole scene again every frame from anywhere in the museum. Now drawn only when the floor is on
   screen, once per plane (the /frise corridor's segments share one), without texts and see-through
   overlays (layer `DETAIL_LAYER`, invisible under the blur anyway).
2. **React re-renders**: hovering an exhibit or crossing a room re-rendered the whole 3D tree
   (~290 texts re-synced). The gallery element is memoized, each bay subscribes to its own state
   (`useNavSelect`), the Navigator reads the store in its frame loop.
3. **Draw calls** (`src/three/StaticBatch.tsx`, `batching.ts`, from the portfolio): 898 materials for
   1314 meshes; static meshes with the same material settings are merged once their room has stopped
   changing (wings, bays, rotunda), self-correcting when something moves. Quantized (meshopt)
   positions are copied as floats, or merged models were squashed.
4. **Details** (`museum/detail.ts`): texts too small to read (< ~4 px) are not drawn, overlays faded
   to nothing are not drawn, double-sided glass drawn in one pass (its back-face shader compiled on
   first sight: a freeze).
5. **Late shader compiles**: Warmup now compiles any material whose program is missing or stale.
6. **Black screen at load**: `MuseumLoading` over the canvas until the rotunda is ready (`onLoad`).

### Still open (next pass)
- Freezes of 0.7–1 s while turning and walking: ~23 programs still compile during the visit, from
  exhibit and decor models that load as the visitor approaches. Preload/compile them during loading.
- Rotunda while turning: 28 fps. Next levers: SpotPool shadow maps only when lights move, the oculus
  and table spotlights folded into the pool (2 lights fewer per pixel), instancing the rotunda drum.
- GPU tier detection and the full quality ladder from the portfolio (`detect-gpu`, `?tier=`), the
  `?perf` stats overlay, `frameloop="demand"` on the inspector canvases.

## 2026-12-04 · Exhibit page inspector (GreenSkill GS-3D-03), same machine

`/expo/webb-2022`, 1440×900 at DPR 2, WebGL draw calls counted in the page and main-thread CPU
(`Performance.getMetrics` TaskDuration), 10 s after 12 s of loading, median of 3 runs.

| Scenario | Before draws/s · CPU | After draws/s · CPU |
| --- | --- | --- |
| Model on screen | 1438 · 67 ms/s | 1440 · 68 ms/s |
| Scrolled down to the story | 1440 · 72 ms/s | **180 · 42 ms/s** (the cosmos behind) |
| Reduced motion | 1237 · 47 ms/s | **0 · 0 ms/s** |

The inspector canvases stop drawing off screen (`useOnScreen` → `frameloop="never"`), and the 3D
model draws on demand under reduced motion (OrbitControls asks for a frame on each change).

## 2026-12-04 · Roulette table: readable years and the result plaque (cloud, SwiftShader)

`/casino?probe&tier=high`, 1920×1080, one whole frame at the table, after a spin and after a second
spin. Software GPU: draw calls and programs only, no frame times (run `npm run perf -- high` on the
dGPU before merging).

| At the table | Before calls · programs | After calls · programs |
| --- | --- | --- |
| Ball landed | 224 · 91 | **200 · 91** |
| Second spin landed | 224 · 99 | **200 · 99** |

The wheel grows from 0.85 m to 1.15 m (the table's top), its years from 21 to 34 units, and the
camera sits closer: from the chair the years are ~20 px tall instead of ~8. The result plaque adds 4
draws (frame, plate, two texts, all shared materials) and is mounted hidden from the start, so the
warm-up compiles it; the closer framing culls more of the rotunda than it adds. Programs grow the
same way before and after (91 → 99 on the second spin): not from this change.

## 2026-12-04 · Museum entrance (forecourt, welcome hall), same machine

`npm run perf -- high`, entrance build against `main` (f9d6425) served side by side, runs alternated.
The visit now starts outside, so three fixes came with it, each one a stall `main` also had:

- **Upload queue**: `upload()` queued a texture again each time the warm-up settled; the repeats took
  the frame's two slots and rooms stayed hidden (`Prepared`) for up to a minute. Each texture is now
  queued once (`gpu.ts`).
- **Mirror variants**: the mirror floors render into a linear target, whose shader variants compiled
  on first sight. The warm-up now compiles each part for that target too.
- **Culled batches**: `StaticBatch` now batches a group the culler hides, so its merged meshes exist
  (and are compiled) while loading.

| phase | main fps · worst · programs | entrance fps · worst · programs |
| --- | --- | --- |
| rotunde (immobile) | 52 · 83 ms · 120 | 58 · 150 ms · 173 |
| rotunde (tourne) | 24 · 1150 ms · 132 | 57 · 50 ms · 173 |
| aile (marche) | 33 · 1250 ms · 142 | 59 · 33 ms · 173 |
| œuvre (devant) | 52 · 83 ms · 145 | 59 · 50 ms · 173 |
| retour rotunde | 33 · 67 ms · 145 | 59 · 50 ms · 173 |

Programs no longer grow during the visit (172 → 173; main 122 → 145): every variant is compiled
while loading. Draw calls in the rotunda are unchanged (898 at rest); walking back towards the
entrance draws the hall through its doorway (1232, main 964).

## 2026-12-04 · Guided tour with Nova, the guide robot (cloud container, SwiftShader)

Measured in a cloud container with no GPU (Chromium on SwiftShader, 1280×800, `?tier=high`), so the
frame rates are not representative (1–2 fps for every build); draw calls and shader programs are.
Counted by hiding the object for one frame on the same page (`gl.info` over a whole frame).

| What | Draw calls | Shader programs |
| --- | --- | --- |
| Kiosk, seen from its viewpoint (batched stand and screen, 5 texts, button) | +11 | +0 (shared materials) |
| Kiosk from the spawn point (texts beyond reading range are not drawn) | +6 | +0 |
| Nova walking in the rotunda (3 skinned meshes, its reflection in the mirror floor) | +3 | +2, compiled under "Nova arrive…" |
| Nova at an exhibit in a wing | +6 | +0 |
| A visitor who never starts the tour | 0 (Nova, its 133 KB model and the commentary are not downloaded) | 0 |

- Nova is RobotExpressive (CC0): 18 meshes merged at load into 3 skinned meshes (one per material),
  4 animations kept, meshopt: 464 KB → 133 KB. It appears through a compile-and-upload step like
  `Prepared`, so no shader compiles in front of the visitor; it casts no shadow (no skinned depth shader).
- Programs still grow while the tour walks into a wing (169 → 179): the wings' own exhibit models,
  the open item above ("~23 programs still compile during the visit"), the same as a visitor walking.
- To redo on the dGPU laptop: `npm run perf -- high` before and after; the tour can be driven from the
  console with `window.__guide` (`?probe`).
## 2026-12-04 · Litha coffee counter in the rotunda (cloud, SwiftShader)

`/?probe&tier=high`, 1600×900, draws of one whole frame counted at the WebGL level (composer passes
included) and `gl.info.programs`. Software GPU: draw calls and programs only, no frame times (run
`npm run perf -- high` on the dGPU before merging). The quality ladder moves under SwiftShader, so the
counts vary by ~±40 between runs at the same pose.

| Pose | Before calls · programs | After calls · programs |
| --- | --- | --- |
| Spawn | 127 · 89 | 144 · 92 |
| Turned towards the counter (108°) | 129 · 92 | 176 · 96 |
| At the machine, screen open | n/a | 173 · 97 |
| Brewing / served | n/a | 261 · 102 / 256 · 102 |

The counter replaces one brass vase. Its body is procedural and under `<StaticBatch>`; only the
needle, the stream and the drink move, read from the CoffeeLink in `useFrame` (no React re-render
while a coffee is made, no allocation). It appears through `Ready` (compiled first); its one texture
(the gauge's dial, 256 px) is uploaded at mount, so it does not wait behind the museum's upload queue.
Programs still grow while ordering drinks (102 → 110 after the five), as they do at the roulette.
Media: four clips (webm + mp4, ~1 MB in all) loaded only when a drink is ordered.
