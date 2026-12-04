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
