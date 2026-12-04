# Le Musée du Futur (Nuit de l'Info 2026)

A 3D museum of 2006–2046 (national subject), with the défis built into it: MNÉMO's casino and roulette (défi CGI) and the GreenSkill eco-design skill (défi Salvia).

- Live: https://www.gitpushnpray.eu (also https://musee-du-futur.vercel.app) · Repo: GIT-PUSH-n-PRAY/nuit-de-linfo-2026
- `/coffee-playground/` is a separate app (Litha, repo LITHA-ESPRESSO-CHARTRES, Vercel project `litha-espresso-chartres`), proxied by a rewrite in `vercel.json`; never link it from the museum.
- Stack: Vite + React 19 + TypeScript, react-router, three.js via react-three-fiber + drei + postprocessing, Tailwind 4. API: one Vercel function (`server/vercel.ts`, bundled to `api/mnemo.js`).

## Commands (npm)
- `npm run dev` · `npm run build` (tsc + vite build + `build:api`) · `npm run preview` (port 4173)
- `npm test` (Vitest: `app` project = `src/**/*.test.tsx` in jsdom, `server` project = `tests/**` in node) · `npm run lint` · `npm run typecheck`
- `npm run e2e` (Playwright on `vite preview`, desktop + Pixel 7) · `npm run verify` = lint + test + build + e2e
- `node scripts/greenskill-measure.mjs <label> [baseURL]`: requests, KB, idle CPU, FPS, draw calls per page
- `python .claude/skills/greenskill-analyser/scripts/scan.py <path>`: eco-design scan (stdlib only)

## Layout
- `src/routes/`, `src/router.tsx`: pages (lazy). `src/components/three/museum/`: the walkable museum (`GalleryScene.tsx` is the one canvas; `Entrance.tsx` the forecourt and welcome hall where the visit starts; `quality.ts`, `gpu.ts`, `preload.ts`, `src/three/culling.ts` are its performance layer).
- `src/features/guide/`: the guided tour (kiosk in the rotunda, Nova the robot leads the camera, voice + FR/EN subtitles). Voice clips: `scripts/guide-voice.py` (Kokoro, local).
- `src/features/mnemo/`: the casino/roulette. `src/three/renderer.ts`: settings shared by every canvas.
- `public/`: models (meshopt GLB), textures (WebP), HDR, audio. `scripts/`: media generation (local only, needs API keys).
- `.claude/skills/greenskill-analyser/`: the défi Salvia skill. `examples/`: its demo code (C# needs the .NET 8 SDK).

## Rules
- **Git:** commit and push finished work to `main` yourself: `git fetch`, merge `origin/main` (teammates push often), run the tests, commit, `git push origin HEAD:main`. Commits are authored by the repo owner's git identity.
- **Deploy:** `npx -y vercel@latest deploy --prod --yes` (the global CLI is too old). Vercel blocks a deploy whose HEAD commit author is not on the Vercel account, so deploy from your own commit. Env vars: `GROQ_API_KEY`, `MNEMO_SECRET` (Production + Preview); nothing else is read at runtime.
- **3D performance:** no allocation, scene traversal or sort inside `useFrame`; dispose what you create imperatively; quality drops only adaptively (`PerformanceMonitor` ladder in `GalleryScene.tsx`), full quality on capable devices; production renderers skip shader-log checks (`frugalRenderer`).
- **Accessibility:** `prefers-reduced-motion` and the museum's own 2D view are respected everywhere; keep WCAG AA and the axe e2e tests green.
- **Copy:** user-facing text is French.

## Performance and quality rules (apply to every change)
- **Measure, don't guess.** Any change to a 3D page: `npm run build`, `npx vite preview --port 4173`, `npm run perf -- high` before and after (`--uncapped` for throughput, `low` for the iGPU). Add the row to `docs/PERF.md`. Keep a change only if it gains, or if it adds quality at no measurable cost.
- **Budgets:** 60 fps and p95 ≤ 18 ms on the dGPU at full quality; no frame > 50 ms after loading (no shader compile, upload or React re-render of the scene in front of the visitor); ≤ 400 draw calls in a wing, ≤ 300 in the rotunda; shader programs must not grow while walking (perf-run prints them).
- **Never a black or half-built screen:** show the loading screen until the view is complete; new objects appear through `Prepared`/`Ready` (compiled and uploaded first).
- **Draw calls:** static geometry goes under `<StaticBatch>` or an `InstancedMesh`; share materials (`useFinish`), don't create one per JSX mesh; no new mesh per frame.
- **Re-renders:** the 3D tree never re-renders on hover, zone change or HUD state; subscribe with `useNavSelect(nav, selector)` to one value, read `nav.get()` inside `useFrame`, memoize what goes into `<Canvas>`.
- **Expensive passes are gated:** reflections (`GatedReflector`), shadows and post-processing render only when they can be seen; texts and see-through overlays stay on `DETAIL_LAYER`.
- **Shaders:** no material whose defines change after its room is prepared; double-sided transparent materials use `forceSinglePass`; check `gl.info.programs` stays flat during a visit.
- **Quality:** full quality on capable devices; lower it only adaptively. After any visual change, screenshot the rotunda, a wing and an exhibit before/after (`.perf-tmp/` is git-ignored for probes) and check nothing is missing or squashed.
- **Verify before pushing:** `npm run lint && npm run typecheck && npm test && npm run build && npm run e2e`, and a perf run.
