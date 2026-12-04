# Le Musée du Futur (Nuit de l'Info 2026)

A 3D museum of 2006–2046 (national subject), with the défis built into it: MNÉMO's casino and roulette (défi CGI) and the GreenSkill eco-design skill (défi Salvia).

- Live: https://nuit-info-2026-mnemo.vercel.app · Repo: GIT-PUSH-n-PRAY/nuit-de-linfo-2026
- Stack: Vite + React 19 + TypeScript, react-router, three.js via react-three-fiber + drei + postprocessing, Tailwind 4. API: one Vercel function (`server/vercel.ts`, bundled to `api/mnemo.js`).

## Commands (npm)
- `npm run dev` · `npm run build` (tsc + vite build + `build:api`) · `npm run preview` (port 4173)
- `npm test` (Vitest: `app` project = `src/**/*.test.tsx` in jsdom, `server` project = `tests/**` in node) · `npm run lint` · `npm run typecheck`
- `npm run e2e` (Playwright on `vite preview`, desktop + Pixel 7) · `npm run verify` = lint + test + build + e2e
- `node scripts/greenskill-measure.mjs <label> [baseURL]`: requests, KB, idle CPU, FPS, draw calls per page
- `python .claude/skills/greenskill-analyser/scripts/scan.py <path>`: eco-design scan (stdlib only)

## Layout
- `src/routes/`, `src/router.tsx`: pages (lazy). `src/components/three/museum/`: the walkable museum (`GalleryScene.tsx` is the one canvas; `quality.ts`, `gpu.ts`, `preload.ts`, `src/three/culling.ts` are its performance layer).
- `src/features/mnemo/`: the casino/roulette. `src/three/renderer.ts`: settings shared by every canvas.
- `public/`: models (meshopt GLB), textures (WebP), HDR, audio. `scripts/`: media generation (local only, needs API keys).
- `.claude/skills/greenskill-analyser/`: the défi Salvia skill. `examples/`: its demo code (C# needs the .NET 8 SDK).

## Rules
- **Git:** commit and push finished work to `main` yourself: `git fetch`, merge `origin/main` (teammates push often), run the tests, commit, `git push origin HEAD:main`. Commits are authored by the repo owner's git identity.
- **Deploy:** `npx -y vercel@latest deploy --prod --yes` (the global CLI is too old). Vercel blocks a deploy whose HEAD commit author is not on the Vercel account, so deploy from your own commit. Env vars: `GROQ_API_KEY`, `MNEMO_SECRET` (Production + Preview); nothing else is read at runtime.
- **3D performance:** no allocation, scene traversal or sort inside `useFrame`; dispose what you create imperatively; quality drops only adaptively (`PerformanceMonitor` ladder in `GalleryScene.tsx`), full quality on capable devices; production renderers skip shader-log checks (`frugalRenderer`).
- **Accessibility:** `prefers-reduced-motion` and the museum's own 2D view are respected everywhere; keep WCAG AA and the axe e2e tests green.
- **Copy:** user-facing text is French.
