# 🏛️ Le Musée du Futur, 2006–2046

**Nuit de l'Info 2026, 20ᵉ édition.**

🌐 **Application en ligne :** [www.gitpushnpray.eu](https://www.gitpushnpray.eu/) (le musée en 3D) · [Le portail](https://www.gitpushnpray.eu/portail) · [La Frise](https://www.gitpushnpray.eu/frise) · [Data Detective (BGH)](https://www.gitpushnpray.eu/data-detective) · [Casino MNÉMO (CGI)](https://www.gitpushnpray.eu/casino)

☕ **Sur le même domaine, à part du musée :** [Litha Coffee Playground](https://www.gitpushnpray.eu/coffee-playground/), le chargeur espresso Litha ([dépôt](https://github.com/GIT-PUSH-n-PRAY/LITHA-ESPRESSO-CHARTRES)), servi depuis son propre projet Vercel.

> J'ai tapé n'importe quoi dans le prompt d'une obscure IA, et je me suis retrouvée en 2046.
> Je suis revenue avec quinze souvenirs. Ils commencent déjà à s'effacer.

<p align="center">
  <a href="docs/media/brag.mp4"><img src="docs/media/brag.gif" alt="Bande-annonce de 32 secondes : le portail, le parvis, la rotonde, les cinq salles, une œuvre, la frise, la constellation, Nova le robot guide, la Table du Temps de MNÉMO, l'espresso Litha et Data Detective" width="720"></a>
  <br><sub>▶ <a href="docs/media/brag.mp4">Voir la bande-annonce en vidéo (32 s, avec musique)</a></sub>
</p>

A museum of humanity's achievements from 2006 to 2046, "ouvert à toutes et tous", staged as a **cosmic observatory**: a full-screen 3D universe behind a floating glass HUD. Visitors cross a portal, pick one of five planets, ChronoJump through time to a room, and walk a real museum: a domed **rotunda** opens onto **five theme wings**, each with its own architecture (sage plaster and oak for Climat, celadon tiles for Santé, a navy star-map room for Espace, terracotta brick for Société, a copper workshop for Inventions). Every wing starts with its **archives** (2006–2026) and continues, through a 2026 arch, into its **souvenirs du futur** (2027–2046) in a different, prospective finish. Exhibits they haven't seen yet are **faded memories** (static, chromatic glitch); opening one restores it, and the memory gauge in the HUD fills up. Every 3D view has an HTML equivalent, and the **Vue 2D** button switches the whole museum to a calm, light editorial layout.

## Features

| | |
| --- | --- |
| 5 thematic rooms, 20 exhibits (no upper limit) | 12 authentic (2007–2022), 8 "souvenirs du futur" (2029–2043), and 15 period objects (CC0) on plinths. `src/subject.test.ts` checks that the museum keeps answering the 2026 brief however it grows |
| Fading memories | Unvisited exhibits lose their colour (sharp, with a short glitch now and then); progress kept in `localStorage`; celebration once every exhibit is restored |
| Cosmos | One persistent WebGL scene (simplex-noise nebula tinted per room, stars, portal, planets) behind every page; lazy-loaded, paused when hidden |
| ChronoJump | 900 ms jump through time: amber streaks running backwards and "2026 ◄" towards the archives, forward streaks in the room's colour and "2026 ►" towards the future, a monospace year counter, a dolly-in on arrival; plain view transition with reduced motion |
| Museum `/` (entrance page at `/portail`), `/salle/:roomId` | The visit starts outside, on a night-time forecourt facing the museum's portico (banners "Archives 2006–2026" and "Prospective 2027–2046"), then a welcome hall with its desk, a map of the museum and the five rooms (End key: back outside). Then the rotunda + 5 wings, one design system per theme × era (`src/design/themes.ts`): PBR finishes (ambientCG CC0), ceilings (laylight, beams, star map, light lines), metals, fonts. Each exhibit in its own recessed bay: the picture under its own spotlight, a large wall label beside it, its CC-BY/CC0 model in a vitrine. First-person navigation: arrows/WASD to walk and turn, Q/E sidestep, 1–5 to change room, click the floor to walk there, drag to look, wheel to step, on-screen pad. Click an exhibit to walk up to it, click again to **inspect**: the glass lifts, turn all around the object and zoom, numbered hotspots; pictures pan and zoom. Shortcut sheet behind "?" |
| Inspect from the keyboard | Enter inspects, ← → ↑ ↓ turn the object, + − zoom, Échap goes back; every action also has a button |
| Exhibit inspector | Modèle 3D (orbit, zoom, studio HDRI, numbered hotspots with an accessible list), 360° orbit from Dreamina frames, or Relief holographique (128×128 displaced mesh with a pointer rim light); the flat image with its alt text always stays underneath |
| Timeline `/frise` | A corridor where depth is time (3 m a year): the archives up to the 2026 gateway, the future after it, every year inlaid in the floor; Chrono-Scrubber with every year, exhibit nodes lit once restored, decade jumps, wheel/drag/arrows; "Vue 2D accessible" list |
| Guided tours | Express tour and an audio-first accessible tour (large text, no motion) |
| Search | Fuse.js over titles, inventors, tags and summaries, accent-insensitive |
| Audio guide | Pre-recorded mp3 per exhibit (Gemini TTS), Web Speech fallback |
| Temporary exhibition | Visitors leave their own memory of the future (stored locally) |
| Accessibility | WCAG 2.1 AA target, 0 axe violations on all 13 routes; a high-contrast "Vue 2D accessible" button over every 3D page; Vue 2D, text size, easy reading, high contrast and reduced-motion settings |
| Performance | Each page's code loads on demand and is prefetched in idle time. The 3D museum fetches its code chunks and assets in parallel, in priority order (light, walls and pictures first, then the models), with 3D fonts preloaded. New objects appear once their shaders are compiled off the main thread (`compileAsync`) and their textures uploaded a couple per frame (`Prepared`, `Warmup`). From the rotunda, only the wings whose doorway is in view, and the bays seen through it, are drawn (`src/three/culling.ts`). Resolution drops only while a device can't keep up (`PerformanceMonitor`). Static assets are cached by Vercel's CDN and the browser (`vercel.json`). `/?probe` exposes the renderer on `window.__museum` for measuring |
| Motion | Warp, parallax, decoding title, card tilt; all disabled with reduced motion (OS setting or the museum's own) |

## Run it

```bash
npm install
npm run dev          # http://localhost:5173
npm test             # all tests (vitest)
npm run coverage     # tests + coverage report in coverage/index.html
npm run lint
npm run typecheck
npm run build
```

## Code graph (Graphify)

The project code graph is generated in `graphify-out/`. To rebuild it locally, install the pinned Graphify CLI and run:

```bash
uv tool install graphifyy==0.9.126
graphify extract . --code-only
graphify cluster-only . --no-label
```

The extraction is local and does not use an API key. Open `graphify-out/graph.html` to explore the graph, or query it with `graphify query "your question"`. The graph JSON, HTML view, and report are committed; Graphify's cache and local analysis files are ignored.

The `Update Graphify` GitHub Actions workflow rebuilds these files and pushes any changes to `main` on each push.

## Add or edit content

One JSON file per exhibit in `src/data/exhibits/<id>.json` (the file name must match `id`). The schema is in `src/lib/types.ts`; `npm test` checks every file (story 80–150 words, at least 3 exhibits per room, tours point to real exhibits…), and `src/subject.test.ts` checks the brief is still met.

## Generate media

Put `google_api_key=...` (or `GEMINI_API_KEY=...`) in `.env` (never committed, only read by the Node scripts, never shipped to the browser).

```bash
npm run gen:images -- <id>   # Gemini image → raw/<id>.png
npm run media                # raw/ → public/media/*.webp (+ mp4/poster for videos), needs ffmpeg
                             # raw/orbit/<id>.mp4 → 24 frames + "orbitFrames" in the exhibit JSON (360° turntable)
npm run gen:audio -- <id>    # Gemini TTS → public/audio/<id>.mp3, needs ffmpeg
npm run tts                  # fallback voice with edge-tts
npm run optimize-hall -- hall.glb   # Blender export → public/models/hall.glb (< 8 MB)
npm run optimize-model -- in.glb public/models/exhibits/<id>.glb 2   # meshopt + WebP 1024 px, checks a 2 MB budget
```

A hero model is linked with `"model3d": "/models/exhibits/<id>.glb"` in the exhibit JSON, and can carry `"hotspots"` (positions as fractions of the model's bounding box, −0.6…0.6). Every third-party asset (HDRIs, PBR textures, models) is CC0 and listed in `src/data/credits.json`, shown on `/a-propos`.

Orbit video: a Dreamina image-to-video of the exhibit with a slow 360° camera orbit, saved as `raw/orbit/<id>.mp4`.

Intro video: export it as `raw/intro.mp4`, run `npm run media`. Subtitles are already in `public/media/intro.vtt`.

## Partner challenges (défis)

Build them in `src/defis/` without touching core pages: `DefiNavSlot` (navigation), `DefiExhibitSlot` (every exhibit page) and `defiRoutes` (new pages). `useVisited()` gives access to the memory state.

### Défi CGI: MNÉMO, le Casino du Temps (`/casino`)

The "obscure AI" from the intro runs a roulette of time. The ball picks a year (2006–2046), and MNÉMO deals three memories of that year, one of them invented by the AI. Unmask the fake to win memory chips. Every real card revealed at the table **restores that faded memory in the museum** (the HUD gauge fills), and links to its exhibit page. Each exhibit page has a "Défier MNÉMO" link.

- Code: `src/features/mnemo/`, mounted through `src/defis/` (lazy route, so it is not in the museum's first download). The API is in `server/`, bundled to `api/mnemo.js` by `npm run build:api`.
- Deck: `data/exhibits.json`. After adding or editing a museum exhibit, run `python scripts/sync-museum.py`.
- Vercel env vars: `GROQ_API_KEY` (free key at console.groq.com) and `MNEMO_SECRET` (32+ random characters). Without them, MNÉMO plays from its offline deck.
- Tests: `npm test` (unit), `npm run e2e` (Playwright, desktop + Pixel 7, axe), `npm run verify` (everything).

### Défi Salvia Développement: GreenSkill (`/defi-greenskill`)

A Claude skill that finds and fixes code that wastes CPU, memory, I/O or network, then measures the gain. It triggers on its own ("réduis la consommation de ce code", "rends cette page plus légère", "optimise les FPS") or with `/greenskill-analyser [path]`.

- Skill: [`.claude/skills/greenskill-analyser/`](.claude/skills/greenskill-analyser/) (its [README](.claude/skills/greenskill-analyser/README.md) is in French, for the jury). Install: copy the folder into `.claude/skills/` (or download `/greenskill-analyser.zip` from the site). The scanner needs Python 3 only.
- Rules: C#, JS/TS, three.js/react-three-fiber, Python, PHP, SQL, web assets. Reviewed false positives are marked `// greenskill-ok GS-XX-NN: reason` in the code.
- Audit of this museum and of four open-source projects (nopCommerce, eShopOnWeb, jellyfin-web, react-three-next), with measured gains and the token cost of each audit: [`GREENSKILL_REPORT.md`](GREENSKILL_REPORT.md). nopCommerce export bench: `dotnet run -c Release --project examples/opensource/NopExportBench`.
- Demo code (property management, before/after, same output): [`examples/`](examples/). Benches: `node examples/js/bench-balances.mjs`, `python examples/python/bench_quittances.py`, `dotnet run -c Release --project examples/csharp/LoyerCalculator`.
- After changing the skill: `python scripts/greenskill-zip.py` (the test `tests/greenskill-scan.test.ts` checks the zip is current).

### Défi BGH Experts & Conseils: Data Detective (`/data-detective`)

Audits the **« Dans la même veine »** recommendation ranking displayed on every exhibit page (flagship case: [`/expo/crispr-2012#data-detective`](https://www.gitpushnpray.eu/expo/crispr-2012#data-detective)). Visitors inspect the exact scoring rule and raw JSON fields, replay duplicate / missing / inconsistent / AI-generated anomalies, compare initial vs. corrected rankings side-by-side, consult the **Groq tool-calling Agent Inspecteur BGH** (`/api/bgh-agent`), and record an auditable decision (*accept correction* or *flag to verify*) with a persistent motif and downloadable audit memo. See [`BGH_DATA_DETECTIVE.md`](BGH_DATA_DETECTIVE.md).

## Stack

Vite, React 19, TypeScript, React Router (data mode, view transitions), Tailwind CSS 4, zod, Fuse.js, React Three Fiber + drei + custom GLSL shaders, vitest. Fonts: Fraunces (archives), Space Grotesk (the future), IBM Plex Mono (dates and labels), Atkinson Hyperlegible Next (body text). 3D assets: Sketchfab (CC-BY), Poly Haven and ambientCG (CC0), credited on /a-propos. Deployed on Vercel (`vercel.json` rewrites deep links).

## License

Code: MIT ([LICENSE](LICENSE)). Third-party 3D assets keep their own licences (Sketchfab CC-BY, Poly Haven and ambientCG CC0), credited on /a-propos.
